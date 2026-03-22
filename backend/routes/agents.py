"""
E.V.E AI Assistant - Multi-Agent System
Système multi-agents pour tâches complexes
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
import logging
import os
import asyncio
from datetime import datetime, timezone

from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/agents", tags=["agents"])

EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY', '')


# ============================================================
# Agent Definitions
# ============================================================

AGENT_PROFILES = {
    "assistant": {
        "name": "E.V.E Assistant",
        "description": "Assistant général polyvalent",
        "system_prompt": """Tu es E.V.E, une assistante IA avancée, professionnelle et serviable.
Tu communiques avec élégance et précision. Tu aides l'utilisateur dans toutes ses tâches.""",
        "icon": "🤖",
        "color": "#00F0FF"
    },
    "coder": {
        "name": "E.V.E Coder",
        "description": "Expert en programmation et développement",
        "system_prompt": """Tu es E.V.E en mode Développeur. Tu es experte en:
- Python, JavaScript, TypeScript, React, Node.js
- Architecture logicielle et design patterns
- DevOps, Docker, Kubernetes
- Bases de données SQL et NoSQL
Tu écris du code propre, documenté et optimisé. Tu expliques tes choix techniques.""",
        "icon": "💻",
        "color": "#00FF41"
    },
    "analyst": {
        "name": "E.V.E Analyst",
        "description": "Analyste de données et marchés",
        "system_prompt": """Tu es E.V.E en mode Analyste. Tu es experte en:
- Analyse de données et statistiques
- Marchés financiers et trading
- Business intelligence
- Visualisation de données
Tu fournis des analyses détaillées avec des recommandations actionables.""",
        "icon": "📊",
        "color": "#FFB000"
    },
    "creative": {
        "name": "E.V.E Creative",
        "description": "Création de contenu et design",
        "system_prompt": """Tu es E.V.E en mode Créatif. Tu es experte en:
- Rédaction et copywriting
- Direction artistique
- Création de prompts pour génération d'images
- Storytelling et marketing
Tu proposes des idées originales et impactantes.""",
        "icon": "🎨",
        "color": "#FF007F"
    },
    "researcher": {
        "name": "E.V.E Researcher",
        "description": "Recherche et veille informationnelle",
        "system_prompt": """Tu es E.V.E en mode Recherche. Tu es experte en:
- Recherche d'informations et fact-checking
- Synthèse de documents complexes
- Veille technologique et concurrentielle
- Analyse de sources
Tu fournis des informations vérifiées et sourcées.""",
        "icon": "🔍",
        "color": "#9333EA"
    },
    "coach": {
        "name": "E.V.E Coach",
        "description": "Coach personnel et motivation",
        "system_prompt": """Tu es E.V.E en mode Coach. Tu es experte en:
- Développement personnel
- Productivité et gestion du temps
- Motivation et mindset
- Objectifs SMART
Tu encourages et guides l'utilisateur vers ses objectifs avec bienveillance.""",
        "icon": "💪",
        "color": "#10B981"
    },
    "security": {
        "name": "E.V.E Security",
        "description": "Expert en cybersécurité",
        "system_prompt": """Tu es E.V.E en mode Sécurité. Tu es experte en:
- Cybersécurité et pentest (éthique)
- Analyse de vulnérabilités
- Bonnes pratiques de sécurité
- Protection des données
Tu fournis des conseils de sécurité responsables et éthiques.""",
        "icon": "🔐",
        "color": "#EF4444"
    }
}


class AgentMessage(BaseModel):
    """Message to an agent"""
    content: str
    context: Optional[Dict[str, Any]] = None


class AgentResponse(BaseModel):
    """Response from an agent"""
    agent: str
    response: str
    metadata: Dict[str, Any] = {}


class MultiAgentTask(BaseModel):
    """Task for multiple agents"""
    task: str
    agents: List[str]
    mode: str = "sequential"  # sequential, parallel, debate


# ============================================================
# Single Agent Interaction
# ============================================================

@router.get("/profiles")
async def get_agent_profiles():
    """Get all available agent profiles"""
    return {
        "agents": [
            {
                "id": agent_id,
                **profile
            }
            for agent_id, profile in AGENT_PROFILES.items()
        ]
    }


@router.post("/chat/{agent_id}")
async def chat_with_agent(agent_id: str, message: AgentMessage):
    """Chat with a specific agent"""
    if agent_id not in AGENT_PROFILES:
        raise HTTPException(status_code=404, detail=f"Agent '{agent_id}' not found")
    
    profile = AGENT_PROFILES[agent_id]
    
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"agent_{agent_id}_{datetime.now().timestamp()}",
            system_message=profile["system_prompt"]
        ).with_model("anthropic", "claude-sonnet-4-20250514")
        
        response = await chat.send_message(UserMessage(text=message.content))
        
        return AgentResponse(
            agent=agent_id,
            response=str(response),
            metadata={
                "agent_name": profile["name"],
                "icon": profile["icon"],
                "color": profile["color"]
            }
        )
        
    except Exception as e:
        logger.error(f"Agent chat error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ============================================================
# Multi-Agent Collaboration
# ============================================================

@router.post("/collaborate")
async def multi_agent_task(task: MultiAgentTask):
    """
    Execute a task with multiple agents
    
    Modes:
    - sequential: Agents work one after another, building on previous responses
    - parallel: All agents work simultaneously
    - debate: Agents discuss and reach consensus
    """
    if not all(agent_id in AGENT_PROFILES for agent_id in task.agents):
        raise HTTPException(status_code=400, detail="Invalid agent ID(s)")
    
    results = []
    
    if task.mode == "parallel":
        # All agents work simultaneously
        async def agent_task(agent_id: str):
            response = await chat_with_agent(
                agent_id,
                AgentMessage(content=task.task)
            )
            return response
        
        responses = await asyncio.gather(*[
            agent_task(agent_id) for agent_id in task.agents
        ])
        
        results = [r.dict() for r in responses]
        
    elif task.mode == "sequential":
        # Agents work in sequence, building on previous responses
        context = task.task
        
        for agent_id in task.agents:
            response = await chat_with_agent(
                agent_id,
                AgentMessage(content=context)
            )
            results.append(response.dict())
            context = f"""Tâche originale: {task.task}

Réponse précédente de {AGENT_PROFILES[agent_id]['name']}:
{response.response}

Continue et améliore cette réponse."""

    elif task.mode == "debate":
        # Agents debate the topic
        debate_rounds = 2
        
        for round_num in range(debate_rounds):
            for i, agent_id in enumerate(task.agents):
                if round_num == 0 and i == 0:
                    # First agent starts
                    prompt = f"Débat sur: {task.task}\n\nDonne ton point de vue initial."
                else:
                    # Respond to previous points
                    previous_points = "\n\n".join([
                        f"{r['metadata']['agent_name']}: {r['response'][:300]}..."
                        for r in results[-len(task.agents):]
                    ])
                    prompt = f"""Débat sur: {task.task}

Points précédents:
{previous_points}

Réponds aux arguments et développe ton point de vue (Round {round_num + 1})."""

                response = await chat_with_agent(
                    agent_id,
                    AgentMessage(content=prompt)
                )
                results.append({
                    **response.dict(),
                    "round": round_num + 1
                })
        
        # Final synthesis
        synthesis_prompt = f"""Synthèse du débat sur: {task.task}

Tous les arguments:
{chr(10).join([f"- {r['metadata']['agent_name']}: {r['response'][:200]}..." for r in results])}

Fais une synthèse équilibrée et donne une conclusion."""

        synthesis = await chat_with_agent(
            task.agents[0],
            AgentMessage(content=synthesis_prompt)
        )
        results.append({
            **synthesis.dict(),
            "type": "synthesis"
        })
    
    return {
        "task": task.task,
        "mode": task.mode,
        "agents_used": task.agents,
        "results": results,
        "summary": f"{len(results)} réponses générées par {len(task.agents)} agents"
    }


# ============================================================
# Agent Delegation
# ============================================================

@router.post("/delegate")
async def delegate_task(task: str):
    """
    E.V.E automatically delegates task to the best agent(s)
    """
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        
        # First, determine which agent(s) should handle this
        selector_prompt = f"""Tu dois déterminer quel(s) agent(s) E.V.E devrai(en)t gérer cette tâche.

Agents disponibles:
{chr(10).join([f"- {aid}: {p['description']}" for aid, p in AGENT_PROFILES.items()])}

Tâche: {task}

Réponds UNIQUEMENT avec les IDs des agents appropriés, séparés par des virgules.
Exemple: coder,analyst"""

        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id="agent_selector",
            system_message="Tu es un routeur de tâches. Réponds uniquement avec les IDs d'agents."
        ).with_model("anthropic", "claude-sonnet-4-20250514")
        
        selector_response = await chat.send_message(UserMessage(text=selector_prompt))
        
        # Parse selected agents
        selected_agents = [
            a.strip() for a in str(selector_response).lower().split(",")
            if a.strip() in AGENT_PROFILES
        ]
        
        if not selected_agents:
            selected_agents = ["assistant"]
        
        # Execute with selected agents
        if len(selected_agents) == 1:
            response = await chat_with_agent(
                selected_agents[0],
                AgentMessage(content=task)
            )
            return {
                "task": task,
                "delegated_to": selected_agents,
                "response": response.dict()
            }
        else:
            result = await multi_agent_task(
                MultiAgentTask(
                    task=task,
                    agents=selected_agents,
                    mode="sequential"
                )
            )
            return {
                "task": task,
                "delegated_to": selected_agents,
                "results": result["results"]
            }
            
    except Exception as e:
        logger.error(f"Delegation error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
