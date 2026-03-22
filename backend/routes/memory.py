"""
E.V.E AI Assistant - Memory System (RAG - Long Term Memory)
Mémoire longue terme avec recherche vectorielle
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone
import logging
import os
import hashlib

from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/memory", tags=["memory"])

# MongoDB connection
mongo_url = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get('DB_NAME', 'eve_database')]


class Memory(BaseModel):
    """A memory entry"""
    id: Optional[str] = None
    user_id: str = "default"
    category: str  # preference, fact, conversation, task, etc.
    content: str
    keywords: List[str] = []
    importance: int = 5  # 1-10
    created_at: Optional[datetime] = None
    last_accessed: Optional[datetime] = None
    access_count: int = 0


class MemoryCreate(BaseModel):
    """Create a new memory"""
    category: str
    content: str
    keywords: List[str] = []
    importance: int = 5


class UserProfile(BaseModel):
    """User profile built from memories"""
    user_id: str
    name: Optional[str] = None
    preferences: Dict[str, Any] = {}
    facts: List[str] = []
    interests: List[str] = []
    last_updated: Optional[datetime] = None


# ============================================================
# Memory CRUD
# ============================================================

@router.post("/store")
async def store_memory(memory: MemoryCreate, user_id: str = "default"):
    """Store a new memory"""
    memory_id = hashlib.md5(
        f"{user_id}{memory.content}{datetime.now().isoformat()}".encode()
    ).hexdigest()[:16]
    
    doc = {
        "id": memory_id,
        "user_id": user_id,
        "category": memory.category,
        "content": memory.content,
        "keywords": memory.keywords,
        "importance": memory.importance,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "last_accessed": datetime.now(timezone.utc).isoformat(),
        "access_count": 0
    }
    
    await db.memories.insert_one(doc)
    
    return {"success": True, "memory_id": memory_id}


@router.get("/recall")
async def recall_memories(
    query: str,
    user_id: str = "default",
    category: Optional[str] = None,
    limit: int = 10
):
    """
    Recall relevant memories based on query
    Uses keyword matching and text search
    """
    # Build search filter
    search_filter = {"user_id": user_id}
    
    if category:
        search_filter["category"] = category
    
    # Search by keywords in query
    query_words = query.lower().split()
    
    # Find memories with matching keywords or content
    memories = await db.memories.find(
        {
            **search_filter,
            "$or": [
                {"keywords": {"$in": query_words}},
                {"content": {"$regex": "|".join(query_words), "$options": "i"}}
            ]
        },
        {"_id": 0}
    ).sort([("importance", -1), ("access_count", -1)]).limit(limit).to_list(limit)
    
    # Update access count for retrieved memories
    for mem in memories:
        await db.memories.update_one(
            {"id": mem["id"]},
            {
                "$inc": {"access_count": 1},
                "$set": {"last_accessed": datetime.now(timezone.utc).isoformat()}
            }
        )
    
    return {"memories": memories, "count": len(memories)}


@router.get("/all")
async def get_all_memories(user_id: str = "default", limit: int = 100):
    """Get all memories for a user"""
    memories = await db.memories.find(
        {"user_id": user_id},
        {"_id": 0}
    ).sort("created_at", -1).limit(limit).to_list(limit)
    
    return {"memories": memories, "count": len(memories)}


@router.delete("/{memory_id}")
async def delete_memory(memory_id: str):
    """Delete a memory"""
    result = await db.memories.delete_one({"id": memory_id})
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Memory not found")
    
    return {"success": True}


# ============================================================
# User Profile
# ============================================================

@router.get("/profile/{user_id}")
async def get_user_profile(user_id: str = "default"):
    """Get or create user profile from memories"""
    
    # Get existing profile
    profile = await db.user_profiles.find_one(
        {"user_id": user_id},
        {"_id": 0}
    )
    
    if not profile:
        profile = {
            "user_id": user_id,
            "name": None,
            "preferences": {},
            "facts": [],
            "interests": [],
            "last_updated": datetime.now(timezone.utc).isoformat()
        }
        await db.user_profiles.insert_one(profile)
    
    return profile


@router.patch("/profile/{user_id}")
async def update_user_profile(user_id: str, updates: Dict[str, Any]):
    """Update user profile"""
    updates["last_updated"] = datetime.now(timezone.utc).isoformat()
    
    await db.user_profiles.update_one(
        {"user_id": user_id},
        {"$set": updates},
        upsert=True
    )
    
    return {"success": True}


# ============================================================
# Auto-Learning from Conversations
# ============================================================

@router.post("/learn")
async def learn_from_conversation(
    user_id: str,
    message: str,
    response: str
):
    """
    Automatically extract and store learnings from a conversation
    Called after each chat interaction
    """
    learnings = []
    
    # Detect preferences
    preference_keywords = ["j'aime", "je préfère", "j'adore", "je déteste", "je n'aime pas", "mon favori"]
    for keyword in preference_keywords:
        if keyword in message.lower():
            await store_memory(
                MemoryCreate(
                    category="preference",
                    content=message,
                    keywords=message.lower().split(),
                    importance=7
                ),
                user_id
            )
            learnings.append(f"Preference learned: {message[:50]}...")
            break
    
    # Detect facts about user
    fact_keywords = ["je suis", "j'ai", "je travaille", "j'habite", "mon nom"]
    for keyword in fact_keywords:
        if keyword in message.lower():
            await store_memory(
                MemoryCreate(
                    category="fact",
                    content=message,
                    keywords=message.lower().split(),
                    importance=8
                ),
                user_id
            )
            learnings.append(f"Fact learned: {message[:50]}...")
            break
    
    # Detect interests/topics
    if "?" not in message and len(message.split()) > 5:
        # Long statements might indicate interests
        await store_memory(
            MemoryCreate(
                category="interest",
                content=message,
                keywords=message.lower().split()[:10],
                importance=5
            ),
            user_id
        )
    
    return {"learnings": learnings}


# ============================================================
# Context Builder for Chat
# ============================================================

@router.get("/context/{user_id}")
async def build_context(user_id: str, current_message: str):
    """
    Build context from memories for chat
    Returns relevant memories to include in LLM prompt
    """
    # Get user profile
    profile = await get_user_profile(user_id)
    
    # Recall relevant memories
    memories_result = await recall_memories(
        query=current_message,
        user_id=user_id,
        limit=5
    )
    
    # Build context string
    context_parts = []
    
    if profile.get("name"):
        context_parts.append(f"L'utilisateur s'appelle {profile['name']}.")
    
    if profile.get("preferences"):
        prefs = ", ".join([f"{k}: {v}" for k, v in profile["preferences"].items()])
        context_parts.append(f"Préférences: {prefs}")
    
    if memories_result["memories"]:
        context_parts.append("Souvenirs pertinents:")
        for mem in memories_result["memories"][:3]:
            context_parts.append(f"- [{mem['category']}] {mem['content'][:100]}")
    
    return {
        "context": "\n".join(context_parts),
        "profile": profile,
        "memories_used": len(memories_result["memories"])
    }
