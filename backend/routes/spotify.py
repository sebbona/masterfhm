"""
E.V.E AI Assistant - Spotify Integration
Contrôle de musique via Spotify Web API
"""
from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import RedirectResponse
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
import logging
import os
import httpx
import base64
from urllib.parse import urlencode

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/spotify", tags=["spotify"])

# Spotify API credentials (user needs to provide these)
SPOTIFY_CLIENT_ID = os.environ.get('SPOTIFY_CLIENT_ID', '')
SPOTIFY_CLIENT_SECRET = os.environ.get('SPOTIFY_CLIENT_SECRET', '')
SPOTIFY_REDIRECT_URI = os.environ.get('SPOTIFY_REDIRECT_URI', 'http://localhost:8001/api/spotify/callback')

# Token storage (in production, use proper session/database)
_token_storage: Dict[str, Any] = {}


# ============================================================
# Authentication
# ============================================================

@router.get("/auth")
async def spotify_auth():
    """
    Initiate Spotify OAuth flow
    User needs to visit this URL to authorize the app
    """
    if not SPOTIFY_CLIENT_ID:
        raise HTTPException(
            status_code=500, 
            detail="Spotify non configuré. Ajoutez SPOTIFY_CLIENT_ID et SPOTIFY_CLIENT_SECRET dans .env"
        )
    
    scopes = [
        "user-read-playback-state",
        "user-modify-playback-state",
        "user-read-currently-playing",
        "playlist-read-private",
        "playlist-read-collaborative",
        "user-library-read",
        "user-top-read",
        "user-read-recently-played"
    ]
    
    params = {
        "client_id": SPOTIFY_CLIENT_ID,
        "response_type": "code",
        "redirect_uri": SPOTIFY_REDIRECT_URI,
        "scope": " ".join(scopes),
        "show_dialog": "true"
    }
    
    auth_url = f"https://accounts.spotify.com/authorize?{urlencode(params)}"
    
    return {
        "auth_url": auth_url,
        "message": "Visitez cette URL pour autoriser E.V.E à contrôler Spotify"
    }


@router.get("/callback")
async def spotify_callback(code: str):
    """Handle Spotify OAuth callback"""
    if not SPOTIFY_CLIENT_ID or not SPOTIFY_CLIENT_SECRET:
        raise HTTPException(status_code=500, detail="Spotify non configuré")
    
    # Exchange code for tokens
    auth_header = base64.b64encode(
        f"{SPOTIFY_CLIENT_ID}:{SPOTIFY_CLIENT_SECRET}".encode()
    ).decode()
    
    async with httpx.AsyncClient() as client:
        response = await client.post(
            "https://accounts.spotify.com/api/token",
            headers={
                "Authorization": f"Basic {auth_header}",
                "Content-Type": "application/x-www-form-urlencoded"
            },
            data={
                "grant_type": "authorization_code",
                "code": code,
                "redirect_uri": SPOTIFY_REDIRECT_URI
            }
        )
        
        if response.status_code != 200:
            raise HTTPException(status_code=400, detail="Failed to get Spotify token")
        
        tokens = response.json()
        _token_storage["access_token"] = tokens["access_token"]
        _token_storage["refresh_token"] = tokens.get("refresh_token")
        _token_storage["expires_in"] = tokens.get("expires_in")
    
    return {"success": True, "message": "Spotify connecté avec succès!"}


@router.get("/status")
async def spotify_status():
    """Check Spotify connection status"""
    return {
        "configured": bool(SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET),
        "connected": bool(_token_storage.get("access_token")),
        "message": "Configuré et connecté" if _token_storage.get("access_token") else 
                   "Configuré mais non connecté" if SPOTIFY_CLIENT_ID else
                   "Non configuré - ajoutez les clés Spotify dans .env"
    }


async def _spotify_request(endpoint: str, method: str = "GET", data: dict = None):
    """Make authenticated Spotify API request"""
    if not _token_storage.get("access_token"):
        raise HTTPException(status_code=401, detail="Non connecté à Spotify. Utilisez /api/spotify/auth")
    
    async with httpx.AsyncClient() as client:
        headers = {"Authorization": f"Bearer {_token_storage['access_token']}"}
        
        if method == "GET":
            response = await client.get(
                f"https://api.spotify.com/v1/{endpoint}",
                headers=headers
            )
        elif method == "PUT":
            response = await client.put(
                f"https://api.spotify.com/v1/{endpoint}",
                headers=headers,
                json=data
            )
        elif method == "POST":
            response = await client.post(
                f"https://api.spotify.com/v1/{endpoint}",
                headers=headers,
                json=data
            )
        
        if response.status_code == 401:
            raise HTTPException(status_code=401, detail="Token Spotify expiré. Reconnectez-vous.")
        
        if response.status_code == 204:
            return {"success": True}
        
        return response.json() if response.content else {"success": True}


# ============================================================
# Playback Control
# ============================================================

@router.get("/now-playing")
async def get_now_playing():
    """Get currently playing track"""
    try:
        data = await _spotify_request("me/player/currently-playing")
        
        if not data or not data.get("item"):
            return {"playing": False, "message": "Rien en lecture"}
        
        track = data["item"]
        return {
            "playing": data.get("is_playing", False),
            "track": {
                "name": track["name"],
                "artists": [a["name"] for a in track["artists"]],
                "album": track["album"]["name"],
                "album_art": track["album"]["images"][0]["url"] if track["album"]["images"] else None,
                "duration_ms": track["duration_ms"],
                "progress_ms": data.get("progress_ms", 0)
            },
            "device": data.get("device", {}).get("name")
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Now playing error: {e}")
        return {"playing": False, "error": str(e)}


@router.post("/play")
async def play():
    """Resume playback"""
    return await _spotify_request("me/player/play", method="PUT")


@router.post("/pause")
async def pause():
    """Pause playback"""
    return await _spotify_request("me/player/pause", method="PUT")


@router.post("/next")
async def next_track():
    """Skip to next track"""
    return await _spotify_request("me/player/next", method="POST")


@router.post("/previous")
async def previous_track():
    """Go to previous track"""
    return await _spotify_request("me/player/previous", method="POST")


@router.post("/volume/{level}")
async def set_volume(level: int):
    """Set volume (0-100)"""
    level = max(0, min(100, level))
    return await _spotify_request(f"me/player/volume?volume_percent={level}", method="PUT")


@router.post("/shuffle/{state}")
async def set_shuffle(state: bool):
    """Toggle shuffle"""
    return await _spotify_request(f"me/player/shuffle?state={str(state).lower()}", method="PUT")


# ============================================================
# Search & Playlists
# ============================================================

@router.get("/search")
async def search(q: str, type: str = "track", limit: int = 10):
    """Search Spotify"""
    data = await _spotify_request(f"search?q={q}&type={type}&limit={limit}")
    
    results = []
    if type == "track" and data.get("tracks"):
        for track in data["tracks"]["items"]:
            results.append({
                "type": "track",
                "name": track["name"],
                "artists": [a["name"] for a in track["artists"]],
                "album": track["album"]["name"],
                "uri": track["uri"],
                "preview_url": track.get("preview_url")
            })
    elif type == "playlist" and data.get("playlists"):
        for playlist in data["playlists"]["items"]:
            results.append({
                "type": "playlist",
                "name": playlist["name"],
                "owner": playlist["owner"]["display_name"],
                "tracks": playlist["tracks"]["total"],
                "uri": playlist["uri"]
            })
    
    return {"query": q, "type": type, "results": results}


@router.get("/playlists")
async def get_playlists(limit: int = 20):
    """Get user's playlists"""
    data = await _spotify_request(f"me/playlists?limit={limit}")
    
    return {
        "playlists": [
            {
                "name": p["name"],
                "id": p["id"],
                "tracks": p["tracks"]["total"],
                "uri": p["uri"],
                "image": p["images"][0]["url"] if p.get("images") else None
            }
            for p in data.get("items", [])
        ]
    }


@router.post("/play/track/{uri}")
async def play_track(uri: str):
    """Play a specific track"""
    return await _spotify_request("me/player/play", method="PUT", data={"uris": [uri]})


@router.post("/play/playlist/{uri}")
async def play_playlist(uri: str):
    """Play a playlist"""
    return await _spotify_request("me/player/play", method="PUT", data={"context_uri": uri})


# ============================================================
# Recommendations
# ============================================================

@router.get("/recommendations")
async def get_recommendations(mood: str = "chill"):
    """Get music recommendations based on mood"""
    
    mood_params = {
        "chill": {"target_energy": 0.3, "target_valence": 0.5, "seed_genres": "chill,ambient"},
        "focus": {"target_energy": 0.4, "target_instrumentalness": 0.8, "seed_genres": "study,focus"},
        "workout": {"target_energy": 0.9, "target_tempo": 140, "seed_genres": "workout,electronic"},
        "party": {"target_energy": 0.8, "target_danceability": 0.8, "seed_genres": "party,dance"},
        "sad": {"target_valence": 0.2, "target_energy": 0.3, "seed_genres": "sad,acoustic"},
        "happy": {"target_valence": 0.9, "target_energy": 0.7, "seed_genres": "happy,pop"},
        "coding": {"target_energy": 0.5, "target_instrumentalness": 0.7, "seed_genres": "electronic,ambient"}
    }
    
    params = mood_params.get(mood, mood_params["chill"])
    
    query_params = "&".join([f"{k}={v}" for k, v in params.items()])
    data = await _spotify_request(f"recommendations?{query_params}&limit=20")
    
    return {
        "mood": mood,
        "tracks": [
            {
                "name": t["name"],
                "artists": [a["name"] for a in t["artists"]],
                "uri": t["uri"],
                "preview_url": t.get("preview_url")
            }
            for t in data.get("tracks", [])
        ]
    }
