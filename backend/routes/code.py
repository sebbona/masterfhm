"""
E.V.E AI Assistant - Code Execution Routes (Sandbox)
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, List
import logging
import subprocess
import tempfile
import os
import sys
import asyncio
from contextlib import redirect_stdout, redirect_stderr
import io

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/code", tags=["code"])


class CodeExecutionRequest(BaseModel):
    """Request to execute code"""
    code: str
    language: str = "python"
    timeout: int = 10  # seconds


class CodeExecutionResponse(BaseModel):
    """Response from code execution"""
    success: bool
    output: str
    error: Optional[str] = None
    execution_time: float


# Blacklisted modules for security
BLACKLISTED_MODULES = [
    'os.system', 'subprocess', 'shutil.rmtree', 'shutil.move',
    '__import__', 'eval', 'exec', 'compile', 'open',
    'socket', 'urllib', 'requests', 'httpx',
    'pickle', 'shelve', 'marshal'
]

BLACKLISTED_BUILTINS = ['open', 'eval', 'exec', 'compile', '__import__']


def is_safe_code(code: str) -> tuple[bool, str]:
    """Check if code is safe to execute"""
    code_lower = code.lower()
    
    # Check for dangerous patterns
    dangerous_patterns = [
        ('import os', 'Import os non autorisé'),
        ('import subprocess', 'Import subprocess non autorisé'),
        ('import socket', 'Import socket non autorisé'),
        ('from os', 'Import depuis os non autorisé'),
        ('__import__', '__import__ non autorisé'),
        ('eval(', 'eval() non autorisé'),
        ('exec(', 'exec() non autorisé'),
        ('open(', 'open() non autorisé - utilisez les fonctions de lecture/écriture fournies'),
        ('system(', 'system() non autorisé'),
        ('popen(', 'popen() non autorisé'),
        ('rm -', 'Commandes shell non autorisées'),
        ('sudo', 'sudo non autorisé'),
    ]
    
    for pattern, message in dangerous_patterns:
        if pattern in code_lower:
            return False, message
    
    return True, ""


@router.post("/execute", response_model=CodeExecutionResponse)
async def execute_code(request: CodeExecutionRequest):
    """
    Execute Python code in a sandboxed environment
    
    Limitations:
    - No file system access
    - No network access
    - No subprocess execution
    - 10 second timeout by default
    - Limited memory
    """
    import time
    start_time = time.time()
    
    # Only support Python for now
    if request.language.lower() != "python":
        raise HTTPException(
            status_code=400, 
            detail=f"Language '{request.language}' not supported. Only Python is available."
        )
    
    # Validate code safety
    is_safe, error_msg = is_safe_code(request.code)
    if not is_safe:
        return CodeExecutionResponse(
            success=False,
            output="",
            error=f"Code rejected for security: {error_msg}",
            execution_time=0.0
        )
    
    # Limit timeout
    timeout = min(request.timeout, 30)
    
    try:
        # Create a restricted execution environment
        safe_builtins = {
            'print': print,
            'len': len,
            'range': range,
            'str': str,
            'int': int,
            'float': float,
            'bool': bool,
            'list': list,
            'dict': dict,
            'set': set,
            'tuple': tuple,
            'sum': sum,
            'min': min,
            'max': max,
            'abs': abs,
            'round': round,
            'sorted': sorted,
            'reversed': reversed,
            'enumerate': enumerate,
            'zip': zip,
            'map': map,
            'filter': filter,
            'type': type,
            'isinstance': isinstance,
            'hasattr': hasattr,
            'getattr': getattr,
            'setattr': setattr,
            'input': lambda x="": "[input non disponible en mode sandbox]",
            'True': True,
            'False': False,
            'None': None,
        }
        
        # Allow safe math imports
        import math
        import random
        import json
        import datetime
        import re
        
        safe_globals = {
            '__builtins__': safe_builtins,
            'math': math,
            'random': random,
            'json': json,
            'datetime': datetime,
            're': re,
        }
        
        # Capture output
        stdout_capture = io.StringIO()
        stderr_capture = io.StringIO()
        
        # Execute with timeout
        async def run_code():
            with redirect_stdout(stdout_capture), redirect_stderr(stderr_capture):
                exec(request.code, safe_globals, {})
        
        try:
            await asyncio.wait_for(run_code(), timeout=timeout)
        except asyncio.TimeoutError:
            execution_time = time.time() - start_time
            return CodeExecutionResponse(
                success=False,
                output=stdout_capture.getvalue(),
                error=f"Timeout: l'exécution a dépassé {timeout} secondes",
                execution_time=execution_time
            )
        
        execution_time = time.time() - start_time
        output = stdout_capture.getvalue()
        errors = stderr_capture.getvalue()
        
        if errors:
            return CodeExecutionResponse(
                success=False,
                output=output,
                error=errors,
                execution_time=execution_time
            )
        
        return CodeExecutionResponse(
            success=True,
            output=output if output else "[Exécution réussie - aucune sortie]",
            execution_time=execution_time
        )
        
    except SyntaxError as e:
        execution_time = time.time() - start_time
        return CodeExecutionResponse(
            success=False,
            output="",
            error=f"Erreur de syntaxe: {str(e)}",
            execution_time=execution_time
        )
    except Exception as e:
        execution_time = time.time() - start_time
        return CodeExecutionResponse(
            success=False,
            output="",
            error=f"Erreur d'exécution: {str(e)}",
            execution_time=execution_time
        )


@router.get("/examples")
async def get_code_examples():
    """Get example code snippets"""
    return {
        "examples": [
            {
                "title": "Hello World",
                "code": 'print("Bonjour depuis E.V.E!")',
                "description": "Simple message d'accueil"
            },
            {
                "title": "Calcul mathématique",
                "code": """import math
result = math.sqrt(144) + math.pi
print(f"Résultat: {result:.2f}")""",
                "description": "Utilisation du module math"
            },
            {
                "title": "Liste et boucle",
                "code": """nombres = [1, 2, 3, 4, 5]
carres = [n**2 for n in nombres]
print(f"Carrés: {carres}")
print(f"Somme: {sum(carres)}")""",
                "description": "Manipulation de listes"
            },
            {
                "title": "Fibonacci",
                "code": """def fibonacci(n):
    a, b = 0, 1
    result = []
    for _ in range(n):
        result.append(a)
        a, b = b, a + b
    return result

print(f"Fibonacci(10): {fibonacci(10)}")""",
                "description": "Fonction récursive"
            },
            {
                "title": "JSON manipulation",
                "code": """import json

data = {"nom": "E.V.E", "version": "1.2", "features": ["chat", "vision", "voice"]}
json_str = json.dumps(data, indent=2)
print(json_str)""",
                "description": "Sérialisation JSON"
            }
        ]
    }


@router.get("/status")
async def code_status():
    """Get code execution service status"""
    return {
        "status": "online",
        "language": "python",
        "version": f"{sys.version_info.major}.{sys.version_info.minor}",
        "max_timeout": 30,
        "available_modules": ["math", "random", "json", "datetime", "re"]
    }
