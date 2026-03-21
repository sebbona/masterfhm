# E.V.E - Enhanced Virtual Entity
## Product Requirements Document

---

## 1. Problem Statement

Création d'E.V.E (Enhanced Virtual Entity), une IA assistante avancée avec:
- Avatar holographique 3D animé
- Interface HUD futuriste style command-center
- Chat conversationnel avec mémoire persistante
- Intégration LLM (Claude Sonnet via Emergent Universal Key)
- Recherche web intégrée (DuckDuckGo)
- 6 modes de fonctionnement avec thèmes colorés
- Commandes vocales (STT + TTS)
- Vision caméra (GPT-4o Vision)
- Données financières en temps réel
- Sandbox d'exécution de code Python

---

## 2. Architecture

### Stack Technique
- **Frontend**: React 18 + Three.js (raw) + Framer Motion + TailwindCSS
- **Backend**: FastAPI + Motor (async MongoDB)
- **Database**: MongoDB
- **LLM**: Claude Sonnet 4 via emergentintegrations
- **Vision**: GPT-4o Vision
- **Voice**: OpenAI Whisper (STT) + OpenAI TTS (voice: nova)
- **Search**: DuckDuckGo Search API
- **Finance**: CoinGecko API (free)

### Structure des fichiers clés
```
/app
├── backend/
│   ├── server.py                 # FastAPI main server
│   ├── routes/
│   │   ├── chat.py               # Chat API
│   │   ├── voice.py              # STT & TTS
│   │   ├── vision.py             # Image analysis
│   │   ├── finance.py            # Crypto data
│   │   └── code.py               # Python sandbox
│   ├── models.py                 # Pydantic models
│   ├── tools.py                  # Web search & prompts
│   └── .env                      # Environment variables
├── frontend/
│   ├── src/
│   │   ├── App.js                # Main HUD interface
│   │   ├── App.css               # HUD styles
│   │   ├── components/
│   │   │   ├── HolographicAvatar.js  # 3D avatar
│   │   │   ├── ChatPanel.js          # Chat + voice
│   │   │   ├── ModeSwitch.js         # Mode selector
│   │   │   ├── ToolsPanel.js         # Tools list
│   │   │   ├── SessionPanel.js       # Sessions
│   │   │   ├── StatusBar.js          # Top bar
│   │   │   ├── VisionPanel.js        # Webcam
│   │   │   ├── FinancePanel.js       # Crypto data
│   │   │   └── CodePanel.js          # Python editor
│   │   ├── services/
│   │   │   └── api.js                # API client
│   │   └── hooks/
│   │       ├── useAudioAnalyzer.js   # Audio reactivity
│   │       └── useVoice.js           # Voice recording
├── README_EVE.md                 # User guide
```

---

## 3. Implemented Features

### Phase 1 - Core Avatar (DONE)
- [x] HolographicAvatar: GLSL simplex noise, wireframe icosahedron
- [x] Floating particles and triangle fragments
- [x] Audio reactivity via Web Audio API

### Phase 2 - HUD Interface (DONE)
- [x] Full HUD layout with glassmorphism panels
- [x] Left panel with tabs: Outils, Vision, Marchés, Code
- [x] Right panel: Sessions + Chat terminal
- [x] Top status bar with system info
- [x] Mobile responsive overlay

### Phase 3 - Chat & AI (DONE)
- [x] Session management (CRUD)
- [x] Message persistence in MongoDB
- [x] Claude Sonnet LLM integration
- [x] Web search via DuckDuckGo
- [x] Mode-specific system prompts

### Phase 4 - Mode System (DONE)
- [x] 6 modes: General, Trading, Chill, Expert, Dev, Hacker
- [x] Color-coded themes
- [x] Dynamic avatar color change

### Phase 5 - Voice (DONE)
- [x] Speech-to-Text (OpenAI Whisper)
- [x] Text-to-Speech (OpenAI TTS, voice: nova)
- [x] Voice recording button in chat
- [x] Speaker buttons on messages

### Phase 6 - Vision (DONE)
- [x] Webcam capture via WebRTC
- [x] Image analysis via GPT-4o Vision
- [x] VisionPanel component with controls

### Phase 7 - Finance (DONE)
- [x] CoinGecko API integration
- [x] Top cryptos by market cap
- [x] Global market data
- [x] Auto-refresh with caching

### Phase 8 - Code Execution (DONE)
- [x] Python sandbox with security restrictions
- [x] Available modules: math, random, json, datetime, re
- [x] Timeout protection (max 30s)
- [x] Example code snippets

---

## 4. Testing Results

**All features manually tested and verified working:**
- Chat API: ✅
- Voice STT/TTS: ✅
- Vision analysis: ✅ (requires webcam)
- Finance data: ✅ (with rate limiting)
- Code execution: ✅

---

## 5. API Endpoints

### Chat
- `POST /api/chat/sessions` - Create session
- `GET /api/chat/sessions` - List sessions
- `DELETE /api/chat/sessions/{id}` - Delete session
- `PATCH /api/chat/sessions/{id}/mode` - Update mode
- `GET /api/chat/sessions/{id}/messages` - Get messages
- `POST /api/chat/send` - Send message & get AI response

### Voice
- `POST /api/voice/transcribe` - Speech-to-Text (Whisper)
- `POST /api/voice/synthesize` - Text-to-Speech (audio file)
- `POST /api/voice/synthesize-base64` - TTS base64 response

### Vision
- `POST /api/vision/analyze` - Analyze image (base64)
- `GET /api/vision/status` - Service status

### Finance
- `GET /api/finance/crypto/{symbol}` - Single crypto quote
- `GET /api/finance/crypto/top/{limit}` - Top cryptos
- `GET /api/finance/trending` - Trending cryptos
- `GET /api/finance/global` - Global market data

### Code
- `POST /api/code/execute` - Execute Python code
- `GET /api/code/examples` - Get example snippets
- `GET /api/code/status` - Service status

---

## 6. Database Schema

### Sessions Collection
```json
{
  "id": "uuid",
  "name": "string",
  "mode": "General|Trading|Chill|Expert|Dev|Hacker",
  "created_at": "datetime",
  "updated_at": "datetime",
  "message_count": "int"
}
```

### Messages Collection
```json
{
  "id": "uuid",
  "session_id": "uuid",
  "role": "user|assistant|system",
  "content": "string",
  "timestamp": "datetime",
  "metadata": { "tools_used": [], "mode": "string" }
}
```

---

## 7. Known Limitations

1. **Three.js Babel Conflict**: HolographicAvatar uses raw Three.js (not R3F) due to babel plugin conflicts.

2. **OS-Level Control**: Features like "PC control", "Bluetooth to any machine" require native apps, not web browser.

3. **API Rate Limits**: CoinGecko free tier has rate limits. Implemented caching to mitigate.

4. **Code Sandbox**: No file system or network access for security.

---

## 8. Completed Backlog

All planned features have been implemented:
- ✅ Core Avatar
- ✅ HUD Interface
- ✅ Chat with Memory
- ✅ Mode System (6 modes)
- ✅ Voice Commands (STT + TTS)
- ✅ Vision/Camera
- ✅ Finance Data
- ✅ Code Execution

---

**E.V.E v1.2.0** | March 2026 | Emergent Labs
