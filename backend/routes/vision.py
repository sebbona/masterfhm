"""
E.V.E AI Assistant - Vision Routes (Camera/Image Analysis)
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
import logging
import os
import base64

from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)

EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY', '')

router = APIRouter(prefix="/vision", tags=["vision"])


class ImageAnalysisRequest(BaseModel):
    """Request for image analysis"""
    image_base64: str
    prompt: Optional[str] = "Décris ce que tu vois dans cette image en détail."
    mode: str = "General"


class ImageAnalysisResponse(BaseModel):
    """Response from image analysis"""
    success: bool
    description: str
    error: Optional[str] = None


# Mode-specific vision prompts
VISION_PROMPTS = {
    "General": "Tu es E.V.E, une IA avec vision. Décris ce que tu vois de manière claire et utile.",
    "Trading": "Tu es E.V.E en mode Trading. Analyse les graphiques, données financières ou informations de marché visibles.",
    "Chill": "Tu es E.V.E en mode Chill. Décris ce que tu vois de manière détendue et amicale.",
    "Expert": "Tu es E.V.E en mode Expert. Fournis une analyse technique détaillée de l'image.",
    "Dev": "Tu es E.V.E en mode Dev. Analyse le code, l'architecture ou les diagrammes techniques visibles.",
    "Hacker": "Tu es E.V.E en mode Hacker. Analyse les informations de sécurité, interfaces ou systèmes visibles."
}


@router.post("/analyze", response_model=ImageAnalysisResponse)
async def analyze_image(request: ImageAnalysisRequest):
    """
    Analyze an image using GPT-4o Vision
    """
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent
        
        # Validate base64
        try:
            # Check if it's valid base64
            if ',' in request.image_base64:
                # Remove data URL prefix if present
                image_data = request.image_base64.split(',')[1]
            else:
                image_data = request.image_base64
            
            # Validate by attempting to decode
            decoded = base64.b64decode(image_data)
            if len(decoded) < 100:
                raise ValueError("Image too small")
        except Exception as e:
            raise HTTPException(status_code=400, detail=f"Invalid base64 image: {str(e)}")
        
        # Get mode-specific system prompt
        system_prompt = VISION_PROMPTS.get(request.mode, VISION_PROMPTS["General"])
        
        # Initialize vision chat
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"eve_vision_{os.urandom(4).hex()}",
            system_message=system_prompt
        ).with_model("openai", "gpt-4o")
        
        # Create image content
        image_content = ImageContent(image_base64=image_data)
        
        # Create message with image
        user_message = UserMessage(
            text=request.prompt,
            file_contents=[image_content]
        )
        
        # Get analysis
        response = await chat.send_message(user_message)
        description = str(response)
        
        logger.info(f"Vision analysis successful: {len(description)} chars")
        
        return ImageAnalysisResponse(
            success=True,
            description=description
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Vision analysis error: {e}")
        return ImageAnalysisResponse(
            success=False,
            description="",
            error=str(e)
        )


@router.get("/status")
async def vision_status():
    """Check if vision service is available"""
    return {
        "status": "online",
        "model": "gpt-4o",
        "capabilities": ["image_analysis", "webcam_capture"]
    }
