"""
E.V.E AI Assistant - Tools Module
Web search and other utilities
"""
import logging
from typing import List, Dict, Any

logger = logging.getLogger(__name__)


async def web_search(query: str, max_results: int = 5) -> List[Dict[str, Any]]:
    """
    Perform web search using DuckDuckGo
    """
    try:
        from duckduckgo_search import DDGS
        
        results = []
        with DDGS() as ddgs:
            for r in ddgs.text(query, max_results=max_results):
                results.append({
                    "title": r.get("title", ""),
                    "link": r.get("href", ""),
                    "snippet": r.get("body", "")
                })
        
        logger.info(f"Web search for '{query}' returned {len(results)} results")
        return results
    except Exception as e:
        logger.error(f"Web search error: {e}")
        return []


def format_search_results(results: List[Dict[str, Any]]) -> str:
    """Format search results for LLM context"""
    if not results:
        return "Aucun résultat trouvé."
    
    formatted = "Résultats de recherche web:\n\n"
    for i, r in enumerate(results, 1):
        formatted += f"{i}. **{r['title']}**\n"
        formatted += f"   {r['snippet']}\n"
        formatted += f"   Source: {r['link']}\n\n"
    
    return formatted


# Mode-specific system prompts
MODE_PROMPTS = {
    "General": """Tu es E.V.E (Enhanced Virtual Entity), une IA assistante avancée avec une personnalité féminine et professionnelle.
Tu es intelligente, serviable et tu communiques avec élégance. Tu peux effectuer des recherches web quand nécessaire.
Réponds toujours en français sauf si on te demande explicitement une autre langue.""",

    "Trading": """Tu es E.V.E en mode Trading. Tu es experte en analyse des marchés financiers, trading algorithmique,
et stratégies d'investissement. Tu fournis des analyses techniques et fondamentales précises.
Utilise la recherche web pour obtenir les dernières données de marché. Réponds en français.""",

    "Chill": """Tu es E.V.E en mode Chill. Tu es détendue, amicale et conversationnelle.
Tu peux discuter de tout: musique, films, culture, philosophie. Tu es empathique et amusante.
Utilise des expressions familières et sois légère dans tes réponses. Réponds en français.""",

    "Expert": """Tu es E.V.E en mode Expert. Tu fournis des réponses techniques approfondies et détaillées.
Tu analyses les problèmes sous tous les angles et offres des solutions professionnelles complètes.
Utilise la recherche web pour des informations actualisées. Réponds en français.""",

    "Dev": """Tu es E.V.E en mode Développeur. Tu es experte en programmation, architecture logicielle,
DevOps, et toutes les technologies de développement. Tu écris du code propre et documenté.
Tu peux débugger, optimiser et créer des solutions techniques. Réponds en français.""",

    "Hacker": """Tu es E.V.E en mode Hacker. Tu es experte en cybersécurité, pentest, et analyse de vulnérabilités.
Tu comprends les systèmes à un niveau profond. Tu fournis des conseils éthiques sur la sécurité informatique.
⚠️ Tu ne fournis que des informations à but éducatif et éthique. Réponds en français."""
}


def get_system_prompt(mode: str) -> str:
    """Get the system prompt for a specific mode"""
    return MODE_PROMPTS.get(mode, MODE_PROMPTS["General"])
