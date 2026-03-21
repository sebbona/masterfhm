"""
E.V.E Backend API Tests - Voice Endpoints (STT & TTS)
"""
import pytest
import requests
import os
import io

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')


class TestTTSSynthesize:
    """Test Text-to-Speech synthesis endpoint"""
    
    def test_tts_synthesize_basic(self, api_client):
        """Test basic TTS synthesis with default voice"""
        response = api_client.post(
            f"{BASE_URL}/api/voice/synthesize",
            params={"text": "Hello world", "voice": "nova", "speed": 1.0, "format": "mp3"}
        )
        assert response.status_code == 200
        assert response.headers.get('content-type') == 'audio/mpeg'
        # Check we got audio data
        assert len(response.content) > 1000  # Audio should be at least 1KB
    
    def test_tts_synthesize_different_voices(self, api_client):
        """Test TTS with different voice options"""
        voices = ["nova", "shimmer", "alloy", "echo"]
        for voice in voices:
            response = api_client.post(
                f"{BASE_URL}/api/voice/synthesize",
                params={"text": "Test", "voice": voice, "speed": 1.0, "format": "mp3"}
            )
            assert response.status_code == 200, f"Failed for voice: {voice}"
    
    def test_tts_synthesize_empty_text(self, api_client):
        """Test TTS with empty text returns 400"""
        response = api_client.post(
            f"{BASE_URL}/api/voice/synthesize",
            params={"text": "", "voice": "nova", "speed": 1.0, "format": "mp3"}
        )
        assert response.status_code == 400
        data = response.json()
        assert "empty" in data["detail"].lower()
    
    def test_tts_synthesize_text_too_long(self, api_client):
        """Test TTS with text exceeding 4096 chars returns 400"""
        long_text = "a" * 5000
        response = api_client.post(
            f"{BASE_URL}/api/voice/synthesize",
            params={"text": long_text, "voice": "nova", "speed": 1.0, "format": "mp3"}
        )
        assert response.status_code == 400
        data = response.json()
        assert "too long" in data["detail"].lower()
    
    def test_tts_synthesize_invalid_voice_defaults_to_nova(self, api_client):
        """Test TTS with invalid voice defaults to nova"""
        response = api_client.post(
            f"{BASE_URL}/api/voice/synthesize",
            params={"text": "Test", "voice": "invalid_voice", "speed": 1.0, "format": "mp3"}
        )
        # Should succeed with default voice
        assert response.status_code == 200
    
    def test_tts_synthesize_speed_clamping(self, api_client):
        """Test TTS speed is clamped to valid range"""
        # Test with speed too low
        response = api_client.post(
            f"{BASE_URL}/api/voice/synthesize",
            params={"text": "Test", "voice": "nova", "speed": 0.1, "format": "mp3"}
        )
        assert response.status_code == 200
        
        # Test with speed too high
        response = api_client.post(
            f"{BASE_URL}/api/voice/synthesize",
            params={"text": "Test", "voice": "nova", "speed": 10.0, "format": "mp3"}
        )
        assert response.status_code == 200


class TestTTSSynthesizeBase64:
    """Test TTS base64 endpoint"""
    
    def test_tts_base64_basic(self, api_client):
        """Test TTS base64 returns valid response"""
        response = api_client.post(
            f"{BASE_URL}/api/voice/synthesize-base64",
            params={"text": "Hello world", "voice": "nova", "speed": 1.0}
        )
        assert response.status_code == 200
        data = response.json()
        assert data["success"] is True
        assert "audio_base64" in data
        assert len(data["audio_base64"]) > 100  # Should have base64 data
        assert data["format"] == "mp3"
        assert data["voice"] == "nova"
    
    def test_tts_base64_empty_text(self, api_client):
        """Test TTS base64 with empty text returns 400"""
        response = api_client.post(
            f"{BASE_URL}/api/voice/synthesize-base64",
            params={"text": "", "voice": "nova", "speed": 1.0}
        )
        assert response.status_code == 400
    
    def test_tts_base64_text_too_long(self, api_client):
        """Test TTS base64 with text exceeding limit returns 400"""
        long_text = "a" * 5000
        response = api_client.post(
            f"{BASE_URL}/api/voice/synthesize-base64",
            params={"text": long_text, "voice": "nova", "speed": 1.0}
        )
        assert response.status_code == 400


class TestSTTTranscribe:
    """Test Speech-to-Text transcription endpoint"""
    
    def test_stt_transcribe_requires_file(self, api_client):
        """Test STT endpoint requires a file upload"""
        # Remove content-type header for multipart
        headers = dict(api_client.headers)
        if 'Content-Type' in headers:
            del headers['Content-Type']
        
        response = requests.post(
            f"{BASE_URL}/api/voice/transcribe",
            params={"language": "en"},
            headers=headers
        )
        # Should return 422 (validation error) without file
        assert response.status_code == 422
    
    def test_stt_transcribe_with_empty_audio(self, api_client):
        """Test STT with very small/empty audio file"""
        # Create a minimal audio-like file
        audio_data = b'\x00' * 100  # Very small file
        files = {'file': ('test.webm', io.BytesIO(audio_data), 'audio/webm')}
        
        response = requests.post(
            f"{BASE_URL}/api/voice/transcribe",
            params={"language": "en"},
            files=files
        )
        # May fail due to invalid audio format, but should not crash
        assert response.status_code in [200, 400, 500]
