"""
E.V.E AI Assistant - Chat Routes
"""
from fastapi import APIRouter, HTTPException
from typing import List, Optional
from datetime import datetime, timezone
import logging
import os
import re

from models import (
    ChatMessage, ChatMessageCreate, ChatResponse,
    Session, SessionCreate, ConversationHistory
)
from tools import web_search, format_search_results, get_system_prompt

from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# LLM Key
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY', '')

router = APIRouter(prefix="/chat", tags=["chat"])


# ============================================================
# Session Management
# ============================================================

@router.post("/sessions", response_model=Session)
async def create_session(data: SessionCreate):
    """Create a new chat session"""
    session = Session(
        name=data.name or "Nouvelle conversation",
        mode=data.mode
    )
    
    doc = session.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['updated_at'] = doc['updated_at'].isoformat()
    
    await db.sessions.insert_one(doc)
    return session


@router.get("/sessions", response_model=List[Session])
async def get_sessions():
    """Get all sessions"""
    sessions = await db.sessions.find({}, {"_id": 0}).sort("updated_at", -1).to_list(100)
    
    for s in sessions:
        if isinstance(s.get('created_at'), str):
            s['created_at'] = datetime.fromisoformat(s['created_at'])
        if isinstance(s.get('updated_at'), str):
            s['updated_at'] = datetime.fromisoformat(s['updated_at'])
    
    return sessions


@router.get("/sessions/{session_id}", response_model=Session)
async def get_session(session_id: str):
    """Get a specific session"""
    session = await db.sessions.find_one({"id": session_id}, {"_id": 0})
    if not session:
        raise HTTPException(status_code=404, detail="Session non trouvée")
    
    if isinstance(session.get('created_at'), str):
        session['created_at'] = datetime.fromisoformat(session['created_at'])
    if isinstance(session.get('updated_at'), str):
        session['updated_at'] = datetime.fromisoformat(session['updated_at'])
    
    return session


@router.delete("/sessions/{session_id}")
async def delete_session(session_id: str):
    """Delete a session and its messages"""
    await db.sessions.delete_one({"id": session_id})
    await db.messages.delete_many({"session_id": session_id})
    return {"status": "deleted"}


# ============================================================
# Messages
# ============================================================

@router.get("/sessions/{session_id}/messages", response_model=List[ChatMessage])
async def get_messages(session_id: str, limit: int = 50):
    """Get messages for a session"""
    messages = await db.messages.find(
        {"session_id": session_id},
        {"_id": 0}
    ).sort("timestamp", 1).to_list(limit)
    
    for m in messages:
        if isinstance(m.get('timestamp'), str):
            m['timestamp'] = datetime.fromisoformat(m['timestamp'])
    
    return messages


async def save_message(message: ChatMessage):
    """Save a message to the database"""
    doc = message.model_dump()
    doc['timestamp'] = doc['timestamp'].isoformat()
    await db.messages.insert_one(doc)


async def get_conversation_context(session_id: str, limit: int = 20) -> List[dict]:
    """Get conversation context for LLM"""
    messages = await db.messages.find(
        {"session_id": session_id},
        {"_id": 0}
    ).sort("timestamp", -1).to_list(limit)
    
    # Reverse to get chronological order
    messages.reverse()
    
    context = []
    for m in messages:
        context.append({
            "role": m['role'],
            "content": m['content']
        })
    
    return context


# ============================================================
# Chat Endpoint
# ============================================================

@router.post("/send", response_model=ChatResponse)
async def send_message(data: ChatMessageCreate):
    """Send a message and get AI response"""
    tools_used = []
    
    # Check if we need web search (detect search intent in message)
    search_keywords = ["recherche", "cherche", "trouve", "google", "web", "internet", 
                       "actualité", "news", "dernières", "récent", "today", "search"]
    needs_search = any(kw in data.content.lower() for kw in search_keywords)
    
    # Also check for explicit search command
    search_match = re.search(r'\[search:\s*(.+?)\]', data.content, re.IGNORECASE)
    
    # Save user message
    user_message = ChatMessage(
        session_id=data.session_id,
        role="user",
        content=data.content
    )
    await save_message(user_message)
    
    # Build context for LLM
    system_prompt = get_system_prompt(data.mode)
    conversation_context = await get_conversation_context(data.session_id, limit=15)
    
    # Perform web search if needed
    search_context = ""
    if search_match:
        search_query = search_match.group(1)
        results = await web_search(search_query)
        search_context = format_search_results(results)
        tools_used.append("web_search")
    elif needs_search:
        # Extract search query from message
        results = await web_search(data.content)
        if results:
            search_context = format_search_results(results)
            tools_used.append("web_search")
    
    # Add search results to context if available
    if search_context:
        system_prompt += f"\n\nInformations récentes de recherche web:\n{search_context}"
    
    try:
        # Use LLM for response
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"eve_{data.session_id}",
            system_message=system_prompt
        ).with_model("anthropic", "claude-sonnet-4-20250514")
        
        # Add conversation history
        for msg in conversation_context[:-1]:  # Exclude current message
            if msg['role'] == 'user':
                await chat.send_message(UserMessage(text=msg['content']))
        
        # Send current message
        llm_response = await chat.send_message(UserMessage(text=data.content))
        response_text = str(llm_response)
        
    except Exception as e:
        logger.error(f"LLM Error: {e}")
        response_text = f"Désolée, j'ai rencontré une erreur technique. Erreur: {str(e)}"
    
    # Save assistant message
    assistant_message = ChatMessage(
        session_id=data.session_id,
        role="assistant",
        content=response_text,
        metadata={"tools_used": tools_used, "mode": data.mode}
    )
    await save_message(assistant_message)
    
    # Update session
    await db.sessions.update_one(
        {"id": data.session_id},
        {
            "$set": {"updated_at": datetime.now(timezone.utc).isoformat()},
            "$inc": {"message_count": 2}
        }
    )
    
    return ChatResponse(
        message=assistant_message,
        tools_used=tools_used
    )


# ============================================================
# Mode Switch
# ============================================================

@router.patch("/sessions/{session_id}/mode")
async def update_session_mode(session_id: str, mode: str):
    """Update session mode"""
    valid_modes = ["General", "Trading", "Chill", "Expert", "Dev", "Hacker"]
    if mode not in valid_modes:
        raise HTTPException(status_code=400, detail=f"Mode invalide. Modes valides: {valid_modes}")
    
    await db.sessions.update_one(
        {"id": session_id},
        {"$set": {"mode": mode, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    return {"status": "updated", "mode": mode}
