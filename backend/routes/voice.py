"""
E.V.E AI Assistant - Voice Routes (STT & TTS)
"""
from fastapi import APIRouter, HTTPException, UploadFile, File
from fastapi.responses import Response
from typing import Optional
import logging
import os
import io

from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)

EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY', '')

router = APIRouter(prefix="/voice", tags=["voice"])


# ============================================================
# Speech-to-Text (STT) - Whisper
# ============================================================

@router.post("/transcribe")
async def transcribe_audio(
    file: UploadFile = File(...),
    language: Optional[str] = "fr"
):
    """
    Transcribe audio to text using OpenAI Whisper
    Supports: mp3, mp4, mpeg, mpga, m4a, wav, webm
    Max file size: 25MB
    """
    try:
        from emergentintegrations.llm.openai import OpenAISpeechToText
        
        # Read file content
        content = await file.read()
        
        # Check file size (25MB limit)
        if len(content) > 25 * 1024 * 1024:
            raise HTTPException(status_code=400, detail="File too large. Maximum 25MB allowed.")
        
        # Create file-like object
        audio_file = io.BytesIO(content)
        audio_file.name = file.filename or "audio.webm"
        
        # Initialize STT
        stt = OpenAISpeechToText(api_key=EMERGENT_LLM_KEY)
        
        # Transcribe
        response = await stt.transcribe(
            file=audio_file,
            model="whisper-1",
            language=language,
            response_format="json"
        )
        
        logger.info(f"Transcription successful: {len(response.text)} chars")
        
        return {
            "success": True,
            "text": response.text,
            "language": language
        }
        
    except Exception as e:
        logger.error(f"Transcription error: {e}")
        raise HTTPException(status_code=500, detail=f"Transcription failed: {str(e)}")


# ============================================================
# Text-to-Speech (TTS)
# ============================================================

@router.post("/synthesize")
async def synthesize_speech(
    text: str,
    voice: str = "nova",  # Feminine, energetic voice
    speed: float = 1.0,
    format: str = "mp3"
):
    """
    Convert text to speech using OpenAI TTS
    
    Voices available:
    - nova (default): Energetic, feminine
    - shimmer: Bright, cheerful, feminine
    - alloy: Neutral, balanced
    - echo: Smooth, calm
    - fable: Expressive, storytelling
    - onyx: Deep, authoritative
    - sage: Wise, measured
    - coral: Warm, friendly
    - ash: Clear, articulate
    """
    try:
        from emergentintegrations.llm.openai import OpenAITextToSpeech
        
        # Validate text length
        if len(text) > 4096:
            raise HTTPException(status_code=400, detail="Text too long. Maximum 4096 characters.")
        
        if len(text) == 0:
            raise HTTPException(status_code=400, detail="Text cannot be empty.")
        
        # Validate voice
        valid_voices = ["alloy", "ash", "coral", "echo", "fable", "nova", "onyx", "sage", "shimmer"]
        if voice not in valid_voices:
            voice = "nova"  # Default to feminine voice
        
        # Validate speed
        speed = max(0.25, min(4.0, speed))
        
        # Initialize TTS
        tts = OpenAITextToSpeech(api_key=EMERGENT_LLM_KEY)
        
        # Generate speech
        audio_bytes = await tts.generate_speech(
            text=text,
            model="tts-1",  # Fast model for real-time
            voice=voice,
            speed=speed,
            response_format=format
        )
        
        logger.info(f"TTS successful: {len(audio_bytes)} bytes, voice={voice}")
        
        # Return audio file
        media_types = {
            "mp3": "audio/mpeg",
            "opus": "audio/opus",
            "aac": "audio/aac",
            "flac": "audio/flac",
            "wav": "audio/wav",
            "pcm": "audio/pcm"
        }
        
        return Response(
            content=audio_bytes,
            media_type=media_types.get(format, "audio/mpeg"),
            headers={
                "Content-Disposition": f"attachment; filename=eve_response.{format}"
            }
        )
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"TTS error: {e}")
        raise HTTPException(status_code=500, detail=f"Speech synthesis failed: {str(e)}")


@router.post("/synthesize-base64")
async def synthesize_speech_base64(
    text: str,
    voice: str = "nova",
    speed: float = 1.0
):
    """
    Convert text to speech and return as base64 for easy embedding
    """
    try:
        from emergentintegrations.llm.openai import OpenAITextToSpeech
        
        if len(text) > 4096:
            raise HTTPException(status_code=400, detail="Text too long. Maximum 4096 characters.")
        
        if len(text) == 0:
            raise HTTPException(status_code=400, detail="Text cannot be empty.")
        
        valid_voices = ["alloy", "ash", "coral", "echo", "fable", "nova", "onyx", "sage", "shimmer"]
        if voice not in valid_voices:
            voice = "nova"
        
        speed = max(0.25, min(4.0, speed))
        
        tts = OpenAITextToSpeech(api_key=EMERGENT_LLM_KEY)
        
        audio_base64 = await tts.generate_speech_base64(
            text=text,
            model="tts-1",
            voice=voice,
            speed=speed,
            response_format="mp3"
        )
        
        return {
            "success": True,
            "audio_base64": audio_base64,
            "format": "mp3",
            "voice": voice
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"TTS base64 error: {e}")
        raise HTTPException(status_code=500, detail=f"Speech synthesis failed: {str(e)}")
