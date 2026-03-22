"""
E.V.E AI Assistant - Image Generation (DALL-E 3)
Génération d'images créatives
"""
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, List
import logging
import os
import base64

from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/creative", tags=["creative"])

EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY', '')


class ImageGenerationRequest(BaseModel):
    """Request for image generation"""
    prompt: str
    style: str = "vivid"  # vivid or natural
    size: str = "1024x1024"  # 1024x1024, 1792x1024, 1024x1792
    quality: str = "standard"  # standard or hd
    n: int = 1  # Number of images (1-4)


class ImageGenerationResponse(BaseModel):
    """Response from image generation"""
    success: bool
    images: List[str] = []  # URLs or base64
    revised_prompt: Optional[str] = None
    error: Optional[str] = None


class ImageEditRequest(BaseModel):
    """Request for image editing"""
    image_base64: str
    prompt: str
    mask_base64: Optional[str] = None


# ============================================================
# Image Generation
# ============================================================

@router.post("/generate-image", response_model=ImageGenerationResponse)
async def generate_image(request: ImageGenerationRequest):
    """
    Generate images using DALL-E 3
    
    Styles:
    - vivid: Hyper-real and dramatic
    - natural: More natural, less hyper-real
    
    Sizes:
    - 1024x1024 (square)
    - 1792x1024 (landscape)
    - 1024x1792 (portrait)
    """
    try:
        from emergentintegrations.llm.openai import OpenAIImageGeneration
        
        if not EMERGENT_LLM_KEY:
            raise HTTPException(status_code=500, detail="EMERGENT_LLM_KEY not configured")
        
        # Initialize image generator
        generator = OpenAIImageGeneration(api_key=EMERGENT_LLM_KEY)
        
        # Generate image
        result = await generator.generate(
            prompt=request.prompt,
            model="dall-e-3",
            size=request.size,
            quality=request.quality,
            style=request.style,
            n=1  # DALL-E 3 only supports n=1
        )
        
        logger.info(f"Image generated for prompt: {request.prompt[:50]}...")
        
        return ImageGenerationResponse(
            success=True,
            images=[result.url] if hasattr(result, 'url') else [result],
            revised_prompt=result.revised_prompt if hasattr(result, 'revised_prompt') else None
        )
        
    except Exception as e:
        logger.error(f"Image generation error: {e}")
        return ImageGenerationResponse(
            success=False,
            error=str(e)
        )


@router.post("/generate-image-base64")
async def generate_image_base64(request: ImageGenerationRequest):
    """
    Generate image and return as base64
    Useful for direct embedding in frontend
    """
    try:
        from emergentintegrations.llm.openai import OpenAIImageGeneration
        
        if not EMERGENT_LLM_KEY:
            raise HTTPException(status_code=500, detail="EMERGENT_LLM_KEY not configured")
        
        generator = OpenAIImageGeneration(api_key=EMERGENT_LLM_KEY)
        
        result = await generator.generate_base64(
            prompt=request.prompt,
            model="dall-e-3",
            size=request.size,
            quality=request.quality,
            style=request.style
        )
        
        return {
            "success": True,
            "image_base64": result,
            "format": "png"
        }
        
    except Exception as e:
        logger.error(f"Image generation base64 error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ============================================================
# Prompt Enhancement
# ============================================================

@router.post("/enhance-prompt")
async def enhance_prompt(prompt: str, style: str = "detailed"):
    """
    Enhance a simple prompt into a detailed DALL-E prompt
    """
    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage
        
        styles = {
            "detailed": "Transforme ce prompt en une description détaillée pour la génération d'image, avec des détails sur l'éclairage, la composition, et le style artistique.",
            "artistic": "Transforme ce prompt en style artistique (peinture, art digital), avec références à des mouvements artistiques.",
            "photorealistic": "Transforme ce prompt en description photo-réaliste, avec détails sur l'appareil photo, l'objectif, et les paramètres.",
            "anime": "Transforme ce prompt en style anime/manga japonais avec les caractéristiques visuelles appropriées.",
            "cyberpunk": "Transforme ce prompt en esthétique cyberpunk avec néons, technologie, et atmosphère futuriste."
        }
        
        system_prompt = f"""Tu es un expert en création de prompts pour DALL-E 3.
{styles.get(style, styles['detailed'])}
Réponds UNIQUEMENT avec le prompt amélioré, sans explication."""

        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id="prompt_enhancer",
            system_message=system_prompt
        ).with_model("anthropic", "claude-sonnet-4-20250514")
        
        response = await chat.send_message(UserMessage(text=prompt))
        
        return {
            "original": prompt,
            "enhanced": str(response),
            "style": style
        }
        
    except Exception as e:
        logger.error(f"Prompt enhancement error: {e}")
        return {
            "original": prompt,
            "enhanced": prompt,
            "error": str(e)
        }


# ============================================================
# Creative Templates
# ============================================================

@router.get("/templates")
async def get_creative_templates():
    """Get pre-built creative templates"""
    return {
        "templates": [
            {
                "name": "Logo Startup",
                "prompt": "Logo minimaliste moderne pour {nom}, style flat design, fond transparent",
                "variables": ["nom"],
                "style": "vivid"
            },
            {
                "name": "Avatar Gaming",
                "prompt": "Avatar de profil gaming, style {style}, couleurs néon, fond sombre",
                "variables": ["style"],
                "style": "vivid"
            },
            {
                "name": "Paysage Fantasy",
                "prompt": "Paysage fantastique avec {elements}, lumière magique, style digital art",
                "variables": ["elements"],
                "style": "vivid"
            },
            {
                "name": "Portrait Pro",
                "prompt": "Portrait professionnel corporate, {description}, fond neutre, éclairage studio",
                "variables": ["description"],
                "style": "natural"
            },
            {
                "name": "Produit E-commerce",
                "prompt": "Photo produit {produit}, fond blanc, éclairage professionnel, haute qualité",
                "variables": ["produit"],
                "style": "natural"
            },
            {
                "name": "Bannière Social",
                "prompt": "Bannière pour {plateforme} sur le thème {theme}, style moderne accrocheur",
                "variables": ["plateforme", "theme"],
                "style": "vivid"
            },
            {
                "name": "Illustration Tech",
                "prompt": "Illustration isométrique de {concept}, style tech moderne, couleurs vives",
                "variables": ["concept"],
                "style": "vivid"
            },
            {
                "name": "Meme Template",
                "prompt": "Image meme humoristique avec {sujet}, style internet culture",
                "variables": ["sujet"],
                "style": "vivid"
            }
        ]
    }
