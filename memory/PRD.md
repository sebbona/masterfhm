# E.V.E - Enhanced Virtual Entity
## Product Requirements Document

---

## 1. Problem Statement

Création d'E.V.E (Enhanced Virtual Entity), une IA assistante avancée avec:
- Avatar MetaHuman 3D réaliste (via Three.js natif)
- Avatar Holographique alternatif
- Interface HUD futuriste style command-center
- Chat conversationnel avec mémoire persistante
- Intégration LLM (Claude Sonnet via Emergent Universal Key)
- Recherche web intégrée (DuckDuckGo)
- 6 modes de fonctionnement avec thèmes colorés
- Commandes vocales (STT + TTS)
- Vision caméra (GPT-4o Vision)
- Données financières en temps réel
- Sandbox d'exécution de code Python
- **10 Mega Upgrades** (v2.0)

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
- **Images**: DALL-E 3 via emergentintegrations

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
│   │   ├── code.py               # Python sandbox
│   │   ├── hacker.py             # Security tools (NEW v2.0)
│   │   ├── trading.py            # Technical analysis (NEW v2.0)
│   │   ├── creative.py           # DALL-E 3 (NEW v2.0)
│   │   ├── agents.py             # Multi-agents (NEW v2.0)
│   │   ├── memory.py             # RAG memory (NEW v2.0)
│   │   └── spotify.py            # Music control (NEW v2.0)
│   ├── models.py                 # Pydantic models
│   ├── tools.py                  # Web search & prompts
│   └── .env                      # Environment variables
├── frontend/
│   ├── src/
│   │   ├── App.js                # Main HUD interface
│   │   ├── App.css               # HUD styles
│   │   ├── components/
│   │   │   ├── HolographicAvatar.js  # 3D holographic avatar
│   │   │   ├── MetaHumanAvatar.js    # 3D realistic avatar (NEW v2.0)
│   │   │   ├── ChatPanel.js          # Chat + voice
│   │   │   ├── ModeSwitch.js         # Mode selector
│   │   │   ├── ToolsPanel.js         # Tools list
│   │   │   ├── SessionPanel.js       # Sessions
│   │   │   ├── StatusBar.js          # Top bar
│   │   │   ├── VisionPanel.js        # Webcam
│   │   │   ├── FinancePanel.js       # Crypto data
│   │   │   ├── CodePanel.js          # Python editor
│   │   │   ├── HackerPanel.js        # Security tools (NEW v2.0)
│   │   │   ├── TradingPanel.js       # Trading analysis (NEW v2.0)
│   │   │   ├── CreativePanel.js      # DALL-E studio (NEW v2.0)
│   │   │   ├── AgentsPanel.js        # Multi-agents (NEW v2.0)
│   │   │   ├── MemoryPanel.js        # RAG memory (NEW v2.0)
│   │   │   └── SpotifyPanel.js       # Spotify control (NEW v2.0)
│   │   ├── services/
│   │   │   └── api.js                # API client
│   │   └── hooks/
│   │       ├── useAudioAnalyzer.js   # Audio reactivity
│   │       └── useVoice.js           # Voice recording
├── run.bat                       # Windows launcher
├── run.sh                        # Linux/Mac launcher
├── README_EVE.md                 # User guide
├── LANCEMENT.md                  # Launch instructions (FR)
```

---

## 3. Implemented Features

### Phase 1 - Core Avatar (DONE)
- [x] HolographicAvatar: GLSL simplex noise, wireframe icosahedron
- [x] Floating particles and triangle fragments
- [x] Audio reactivity via Web Audio API

### Phase 2 - HUD Interface (DONE)
- [x] Full HUD layout with glassmorphism panels
- [x] Left panel with tabs (now 10 tabs in 2 rows)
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

### Phase 9 - Mega Upgrades v2.0 (DONE - March 2026)
- [x] **MetaHuman Avatar**: Realistic 3D avatar with raw Three.js
- [x] **Avatar Mode Switch**: Toggle between METAHUMAN and HOLOGRAM
- [x] **Hacker Panel**: Password generation/analysis, hash tools, URL analysis
- [x] **Trading Panel**: Technical indicators (SMA, EMA, RSI, MACD, Bollinger)
- [x] **Creative Panel**: DALL-E 3 image generation with prompt enhancement
- [x] **Agents Panel**: 7 specialized AI agents with multi-agent collaboration
- [x] **Memory Panel**: RAG-based long-term memory with user profiles
- [x] **Spotify Panel**: Music control (requires Spotify API credentials)
- [x] **Local Launch Scripts**: run.bat (Windows), run.sh (Linux/Mac)

---

## 4. Testing Results (v2.0)

**All features tested and verified:**
- Backend Tests: 96.5% pass rate (28/29)
- Frontend Tests: 100% pass rate

**API Endpoints Tested:**
- Hacker Panel APIs: ✅
- Trading Panel APIs: ✅
- Agents Panel APIs: ✅
- Memory Panel APIs: ✅
- Creative Panel APIs: ✅
- Spotify Panel APIs: ✅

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

### Hacker (NEW v2.0)
- `POST /api/hacker/password/generate` - Generate secure password
- `POST /api/hacker/password/analyze` - Analyze password strength
- `POST /api/hacker/hash/generate` - Generate hash (MD5, SHA1, SHA256, SHA512)
- `POST /api/hacker/hash/compare` - Compare text against hash
- `POST /api/hacker/encode/base64` - Encode to Base64
- `POST /api/hacker/decode/base64` - Decode from Base64
- `POST /api/hacker/analyze/url` - Analyze URL security
- `GET /api/hacker/ip/info` - IP geolocation info
- `POST /api/hacker/analyze/jwt` - Analyze JWT token

### Trading (NEW v2.0)
- `POST /api/trading/indicators/sma` - Simple Moving Average
- `POST /api/trading/indicators/ema` - Exponential Moving Average
- `POST /api/trading/indicators/rsi` - Relative Strength Index
- `POST /api/trading/indicators/macd` - MACD indicator
- `POST /api/trading/indicators/bollinger` - Bollinger Bands
- `POST /api/trading/analyze` - Full technical analysis
- `POST /api/trading/alerts/create` - Create price alert
- `GET /api/trading/alerts` - Get active alerts
- `DELETE /api/trading/alerts/{id}` - Delete alert

### Creative (NEW v2.0)
- `POST /api/creative/generate-image` - Generate image with DALL-E 3
- `POST /api/creative/generate-image-base64` - Generate image as base64
- `POST /api/creative/enhance-prompt` - AI-powered prompt enhancement
- `GET /api/creative/templates` - Get creative templates

### Agents (NEW v2.0)
- `GET /api/agents/profiles` - Get available agent profiles
- `POST /api/agents/chat/{agent_id}` - Chat with specific agent
- `POST /api/agents/collaborate` - Multi-agent collaboration
- `POST /api/agents/delegate` - Auto-delegate task to best agent

### Memory (NEW v2.0)
- `POST /api/memory/store` - Store a memory
- `GET /api/memory/recall` - Recall relevant memories
- `GET /api/memory/all` - Get all memories
- `DELETE /api/memory/{id}` - Delete memory
- `GET /api/memory/profile/{user_id}` - Get user profile
- `PATCH /api/memory/profile/{user_id}` - Update profile
- `POST /api/memory/learn` - Auto-learn from conversation
- `GET /api/memory/context/{user_id}` - Build context for chat

### Spotify (NEW v2.0)
- `GET /api/spotify/auth` - Get OAuth URL
- `GET /api/spotify/callback` - Handle OAuth callback
- `GET /api/spotify/status` - Check connection status
- `GET /api/spotify/now-playing` - Currently playing track
- `POST /api/spotify/play` - Resume playback
- `POST /api/spotify/pause` - Pause playback
- `POST /api/spotify/next` - Next track
- `POST /api/spotify/previous` - Previous track
- `POST /api/spotify/volume/{level}` - Set volume
- `GET /api/spotify/search` - Search Spotify
- `GET /api/spotify/playlists` - Get user playlists
- `POST /api/spotify/play/track/{uri}` - Play specific track
- `GET /api/spotify/recommendations` - Get mood-based recommendations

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

### Memories Collection (NEW v2.0)
```json
{
  "id": "string",
  "user_id": "string",
  "category": "fact|preference|interest|task|conversation",
  "content": "string",
  "keywords": ["string"],
  "importance": "int (1-10)",
  "created_at": "datetime",
  "last_accessed": "datetime",
  "access_count": "int"
}
```

### User Profiles Collection (NEW v2.0)
```json
{
  "user_id": "string",
  "name": "string",
  "preferences": {},
  "facts": ["string"],
  "interests": ["string"],
  "last_updated": "datetime"
}
```

---

## 7. Known Limitations

1. **Three.js Babel Conflict**: Both avatars use raw Three.js (not R3F) due to babel plugin conflicts.

2. **OS-Level Control**: Features like "PC control", "Bluetooth to any machine" require native apps, not web browser.

3. **API Rate Limits**: CoinGecko free tier has rate limits. Implemented caching to mitigate.

4. **Code Sandbox**: No file system or network access for security.

5. **Spotify**: Requires user to configure their own Spotify API credentials.

---

## 8. Upcoming Tasks (Backlog)

### P2: Desktop App (Electron)
- Native PC control capabilities
- System tray integration
- Global hotkeys

### P2: Mobile Companion App
- React Native or Flutter
- Push notifications
- Voice commands

### P3: Domotics / IoT
- Home Assistant integration
- Smart device control
- Automation workflows

---

## 9. Local Setup Instructions

### Windows
```batch
1. Download the project
2. Run run.bat
3. Enter your EMERGENT_LLM_KEY when prompted
4. App opens at http://localhost:3000
```

### Linux/Mac
```bash
1. Download the project
2. chmod +x run.sh
3. ./run.sh
4. Edit backend/.env with your EMERGENT_LLM_KEY
5. App opens at http://localhost:3000
```

---

**E.V.E v2.0.0** | March 2026 | Emergent Labs | Mega Upgrades Edition
