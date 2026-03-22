"""
E.V.E AI Assistant - Hacker Tools (Security & Analysis)
Outils de cybersécurité éthiques
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
import logging
import hashlib
import secrets
import string
import re
import base64
import json
from urllib.parse import urlparse

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/hacker", tags=["hacker"])


# ============================================================
# Password Tools
# ============================================================

class PasswordGenerateRequest(BaseModel):
    length: int = 16
    uppercase: bool = True
    lowercase: bool = True
    digits: bool = True
    special: bool = True
    exclude_ambiguous: bool = False  # Exclude 0, O, l, 1, etc.


class PasswordAnalyzeRequest(BaseModel):
    password: str


@router.post("/password/generate")
async def generate_password(request: PasswordGenerateRequest):
    """Generate a secure random password"""
    chars = ""
    
    if request.lowercase:
        chars += string.ascii_lowercase
    if request.uppercase:
        chars += string.ascii_uppercase
    if request.digits:
        chars += string.digits
    if request.special:
        chars += "!@#$%^&*()_+-=[]{}|;:,.<>?"
    
    if request.exclude_ambiguous:
        ambiguous = "0O1lI"
        chars = "".join(c for c in chars if c not in ambiguous)
    
    if not chars:
        chars = string.ascii_letters + string.digits
    
    password = "".join(secrets.choice(chars) for _ in range(request.length))
    
    # Calculate entropy
    entropy = len(password) * (len(set(chars)).bit_length())
    
    return {
        "password": password,
        "length": len(password),
        "entropy_bits": entropy,
        "strength": "Fort" if entropy > 60 else "Moyen" if entropy > 40 else "Faible"
    }


@router.post("/password/analyze")
async def analyze_password(request: PasswordAnalyzeRequest):
    """Analyze password strength"""
    password = request.password
    
    checks = {
        "length": len(password) >= 12,
        "uppercase": bool(re.search(r"[A-Z]", password)),
        "lowercase": bool(re.search(r"[a-z]", password)),
        "digits": bool(re.search(r"\d", password)),
        "special": bool(re.search(r"[!@#$%^&*()_+\-=\[\]{}|;:,.<>?]", password)),
        "no_common": password.lower() not in ["password", "123456", "qwerty", "admin", "letmein"],
        "no_sequences": not any(seq in password.lower() for seq in ["abc", "123", "qwe", "aaa", "111"])
    }
    
    score = sum(checks.values())
    
    if score >= 6:
        strength = "Excellent"
        color = "green"
    elif score >= 4:
        strength = "Bon"
        color = "yellow"
    elif score >= 2:
        strength = "Faible"
        color = "orange"
    else:
        strength = "Très faible"
        color = "red"
    
    # Time to crack estimate (rough)
    charset_size = 0
    if checks["lowercase"]: charset_size += 26
    if checks["uppercase"]: charset_size += 26
    if checks["digits"]: charset_size += 10
    if checks["special"]: charset_size += 32
    
    combinations = charset_size ** len(password)
    # Assuming 10 billion attempts per second
    seconds_to_crack = combinations / 10_000_000_000
    
    if seconds_to_crack < 1:
        crack_time = "Instantané"
    elif seconds_to_crack < 60:
        crack_time = f"{int(seconds_to_crack)} secondes"
    elif seconds_to_crack < 3600:
        crack_time = f"{int(seconds_to_crack/60)} minutes"
    elif seconds_to_crack < 86400:
        crack_time = f"{int(seconds_to_crack/3600)} heures"
    elif seconds_to_crack < 31536000:
        crack_time = f"{int(seconds_to_crack/86400)} jours"
    elif seconds_to_crack < 31536000 * 100:
        crack_time = f"{int(seconds_to_crack/31536000)} années"
    else:
        crack_time = "Des siècles"
    
    return {
        "strength": strength,
        "color": color,
        "score": f"{score}/7",
        "checks": checks,
        "crack_time_estimate": crack_time,
        "recommendations": [
            "Ajoutez des majuscules" if not checks["uppercase"] else None,
            "Ajoutez des minuscules" if not checks["lowercase"] else None,
            "Ajoutez des chiffres" if not checks["digits"] else None,
            "Ajoutez des caractères spéciaux" if not checks["special"] else None,
            "Utilisez au moins 12 caractères" if not checks["length"] else None,
            "Évitez les mots communs" if not checks["no_common"] else None,
            "Évitez les séquences" if not checks["no_sequences"] else None,
        ]
    }


# ============================================================
# Hash Tools
# ============================================================

class HashRequest(BaseModel):
    text: str
    algorithm: str = "sha256"  # md5, sha1, sha256, sha512


@router.post("/hash/generate")
async def generate_hash(request: HashRequest):
    """Generate hash of text"""
    algorithms = {
        "md5": hashlib.md5,
        "sha1": hashlib.sha1,
        "sha256": hashlib.sha256,
        "sha512": hashlib.sha512
    }
    
    if request.algorithm not in algorithms:
        raise HTTPException(status_code=400, detail=f"Algorithm not supported. Use: {list(algorithms.keys())}")
    
    hash_func = algorithms[request.algorithm]
    hash_result = hash_func(request.text.encode()).hexdigest()
    
    return {
        "original": request.text,
        "algorithm": request.algorithm,
        "hash": hash_result,
        "length": len(hash_result)
    }


@router.post("/hash/compare")
async def compare_hash(text: str, hash_to_compare: str):
    """Compare text against multiple hash algorithms"""
    results = {}
    
    for algo in ["md5", "sha1", "sha256", "sha512"]:
        hash_func = getattr(hashlib, algo)
        generated = hash_func(text.encode()).hexdigest()
        results[algo] = {
            "generated": generated,
            "matches": generated.lower() == hash_to_compare.lower()
        }
    
    match_found = any(r["matches"] for r in results.values())
    
    return {
        "text": text,
        "target_hash": hash_to_compare,
        "results": results,
        "match_found": match_found,
        "matched_algorithm": next((algo for algo, r in results.items() if r["matches"]), None)
    }


# ============================================================
# Encoding Tools
# ============================================================

@router.post("/encode/base64")
async def encode_base64(text: str):
    """Encode text to Base64"""
    encoded = base64.b64encode(text.encode()).decode()
    return {"original": text, "encoded": encoded, "encoding": "base64"}


@router.post("/decode/base64")
async def decode_base64(encoded: str):
    """Decode Base64 to text"""
    try:
        decoded = base64.b64decode(encoded).decode()
        return {"encoded": encoded, "decoded": decoded, "encoding": "base64"}
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid Base64: {str(e)}")


@router.post("/encode/url")
async def encode_url(text: str):
    """URL encode text"""
    from urllib.parse import quote
    encoded = quote(text)
    return {"original": text, "encoded": encoded, "encoding": "url"}


@router.post("/decode/url")
async def decode_url(encoded: str):
    """URL decode text"""
    from urllib.parse import unquote
    decoded = unquote(encoded)
    return {"encoded": encoded, "decoded": decoded, "encoding": "url"}


# ============================================================
# URL Analysis
# ============================================================

@router.post("/analyze/url")
async def analyze_url(url: str):
    """Analyze a URL for security"""
    try:
        parsed = urlparse(url)
        
        # Security checks
        checks = {
            "has_https": parsed.scheme == "https",
            "valid_domain": bool(parsed.netloc),
            "no_ip_address": not re.match(r"^\d+\.\d+\.\d+\.\d+", parsed.netloc),
            "no_suspicious_tld": not any(parsed.netloc.endswith(tld) for tld in [".tk", ".ml", ".ga", ".cf"]),
            "no_punycode": "xn--" not in parsed.netloc.lower(),
            "reasonable_length": len(url) < 500,
            "no_suspicious_keywords": not any(kw in url.lower() for kw in ["login", "signin", "password", "verify", "update", "confirm"])
        }
        
        risk_score = 7 - sum(checks.values())
        
        if risk_score <= 1:
            risk_level = "Faible"
            color = "green"
        elif risk_score <= 3:
            risk_level = "Moyen"
            color = "yellow"
        else:
            risk_level = "Élevé"
            color = "red"
        
        return {
            "url": url,
            "parsed": {
                "scheme": parsed.scheme,
                "domain": parsed.netloc,
                "path": parsed.path,
                "query": parsed.query,
                "fragment": parsed.fragment
            },
            "security_checks": checks,
            "risk_level": risk_level,
            "risk_score": f"{risk_score}/7",
            "color": color,
            "warnings": [
                "Pas de HTTPS - connexion non sécurisée" if not checks["has_https"] else None,
                "Domaine suspect (adresse IP)" if not checks["no_ip_address"] else None,
                "TLD potentiellement suspect" if not checks["no_suspicious_tld"] else None,
                "Possible tentative de phishing (punycode)" if not checks["no_punycode"] else None,
                "URL anormalement longue" if not checks["reasonable_length"] else None,
                "Contient des mots-clés suspects" if not checks["no_suspicious_keywords"] else None,
            ]
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid URL: {str(e)}")


# ============================================================
# Network Tools
# ============================================================

@router.get("/ip/info")
async def get_ip_info(ip: Optional[str] = None):
    """Get information about an IP address"""
    import httpx
    
    try:
        url = f"http://ip-api.com/json/{ip}" if ip else "http://ip-api.com/json/"
        
        async with httpx.AsyncClient() as client:
            response = await client.get(url, timeout=10.0)
            data = response.json()
        
        if data.get("status") == "fail":
            raise HTTPException(status_code=400, detail=data.get("message", "IP lookup failed"))
        
        return {
            "ip": data.get("query"),
            "country": data.get("country"),
            "country_code": data.get("countryCode"),
            "region": data.get("regionName"),
            "city": data.get("city"),
            "zip": data.get("zip"),
            "lat": data.get("lat"),
            "lon": data.get("lon"),
            "timezone": data.get("timezone"),
            "isp": data.get("isp"),
            "org": data.get("org"),
            "as": data.get("as")
        }
    except httpx.RequestError as e:
        raise HTTPException(status_code=500, detail=f"Network error: {str(e)}")


# ============================================================
# JWT Analysis
# ============================================================

@router.post("/analyze/jwt")
async def analyze_jwt(token: str):
    """Analyze a JWT token (without verification)"""
    try:
        parts = token.split(".")
        
        if len(parts) != 3:
            raise HTTPException(status_code=400, detail="Invalid JWT format (should have 3 parts)")
        
        header = json.loads(base64.urlsafe_b64decode(parts[0] + "=="))
        payload = json.loads(base64.urlsafe_b64decode(parts[1] + "=="))
        
        # Check expiration
        import time
        exp = payload.get("exp")
        iat = payload.get("iat")
        
        is_expired = exp and exp < time.time() if exp else None
        
        return {
            "header": header,
            "payload": payload,
            "signature": parts[2][:20] + "...",
            "algorithm": header.get("alg"),
            "type": header.get("typ"),
            "issued_at": iat,
            "expires_at": exp,
            "is_expired": is_expired,
            "warnings": [
                "Token expiré!" if is_expired else None,
                "Algorithme 'none' détecté - non sécurisé!" if header.get("alg") == "none" else None,
                "Algorithme HS256 - assurez-vous que le secret est fort" if header.get("alg") == "HS256" else None,
            ]
        }
    except json.JSONDecodeError:
        raise HTTPException(status_code=400, detail="Invalid JWT: could not decode")
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"JWT analysis error: {str(e)}")
