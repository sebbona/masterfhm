"""
E.V.E AI Assistant - Pydantic Models
"""
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone
import uuid


# ============================================================
# Chat Models
# ============================================================

class ChatMessage(BaseModel):
    """Individual chat message"""
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    session_id: str
    role: str  # "user" | "assistant" | "system"
    content: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    metadata: Optional[Dict[str, Any]] = None


class ChatMessageCreate(BaseModel):
    """Request to send a chat message"""
    session_id: str
    content: str
    mode: str = "General"  # Trading, Chill, Expert, General, Dev, Hacker


class ChatResponse(BaseModel):
    """Response from chat endpoint"""
    message: ChatMessage
    tools_used: List[str] = []


class ConversationHistory(BaseModel):
    """Full conversation history for a session"""
    session_id: str
    messages: List[ChatMessage]
    mode: str = "General"
    created_at: datetime
    updated_at: datetime


# ============================================================
# Session Models
# ============================================================

class Session(BaseModel):
    """Chat session"""
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str = "Nouvelle conversation"
    mode: str = "General"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    message_count: int = 0


class SessionCreate(BaseModel):
    """Create a new session"""
    name: Optional[str] = "Nouvelle conversation"
    mode: str = "General"


# ============================================================
# Tool Models
# ============================================================

class WebSearchResult(BaseModel):
    """Web search result"""
    title: str
    link: str
    snippet: str


class ToolResult(BaseModel):
    """Result from a tool execution"""
    tool_name: str
    success: bool
    result: Any
    error: Optional[str] = None
