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

---

## 2. Architecture

### Stack Technique
- **Frontend**: React 18 + Three.js (raw) + Framer Motion + TailwindCSS
- **Backend**: FastAPI + Motor (async MongoDB)
- **Database**: MongoDB
- **LLM**: Claude Sonnet 4 via emergentintegrations
- **Search**: DuckDuckGo Search API

### Structure des fichiers clés
```
/app
├── backend/
│   ├── server.py           # FastAPI main server
│   ├── routes/chat.py      # Chat API routes
│   ├── models.py           # Pydantic models
│   ├── tools.py            # Web search & mode prompts
│   └── .env                # Environment variables
├── frontend/
│   ├── src/
│   │   ├── App.js          # Main HUD interface
│   │   ├── App.css         # HUD styles
│   │   ├── components/
│   │   │   ├── HolographicAvatar.js  # 3D avatar (raw Three.js)
│   │   │   ├── ChatPanel.js          # Chat interface
│   │   │   ├── ModeSwitch.js         # Mode selector
│   │   │   ├── ToolsPanel.js         # Tools list
│   │   │   ├── SessionPanel.js       # Session management
│   │   │   └── StatusBar.js          # Top status bar
│   │   ├── services/
│   │   │   └── api.js      # API client
│   │   └── hooks/
│   │       └── useAudioAnalyzer.js   # Audio reactivity
```

---

## 3. Implemented Features (March 2026)

### Phase 1 - Core Avatar (DONE)
- [x] HolographicAvatar component: GLSL simplex noise, wireframe icosahedron, fresnel glow
- [x] Floating particles and triangle fragments
- [x] Audio reactivity via Web Audio API

### Phase 2 - E.V.E HUD Interface (DONE)
- [x] Full HUD layout with glassmorphism panels
- [x] Left panel: 20 system tools with status indicators
- [x] Right panel: Sessions + Chat terminal
- [x] Top status bar with time, network status, mode indicator
- [x] Bottom HUD with system info
- [x] Collapsible panels with toggle buttons
- [x] Mobile responsive overlay

### Phase 3 - Chat & AI (DONE)
- [x] Session management (create, list, select, delete)
- [x] Message persistence in MongoDB
- [x] Claude Sonnet LLM integration via Emergent Universal Key
- [x] Web search tool via DuckDuckGo
- [x] Mode-specific system prompts

### Phase 4 - Mode System (DONE)
- [x] 6 operation modes: General, Trading, Chill, Expert, Dev, Hacker
- [x] Color-coded themes (cyan, green, pink, orange, lime, red)
- [x] Dynamic avatar color change
- [x] Mode-specific AI personalities

---

## 4. Testing Results

**Iteration 3 - March 20, 2026**
- Backend: 13/13 tests passed (100%)
- Frontend: 31/31 tests passed (100%)
- Total: 44/44 tests passed

---

## 5. Prioritized Backlog

### P1 - Voice Capabilities
- [ ] Speech-to-Text (OpenAI Whisper)
- [ ] Text-to-Speech (feminine voice)
- [ ] Voice activation commands

### P1 - Vision Integration
- [ ] Webcam capture via WebRTC
- [ ] Image analysis via LLM vision model
- [ ] Real-time "seeing" capability

### P2 - Financial Tools
- [ ] Alpha Vantage / Yahoo Finance integration
- [ ] Real-time market data display
- [ ] Trading mode analytics

### P2 - Code Execution
- [ ] Secure Python sandbox
- [ ] Code generation and execution
- [ ] Dev mode code assistance

### P3 - Advanced Integrations
- [ ] Spotify/music player (web API)
- [ ] Web Bluetooth (browser-limited)
- [ ] Advanced scheduling/reminders

---

## 6. API Endpoints

### Sessions
- `POST /api/chat/sessions` - Create session
- `GET /api/chat/sessions` - List sessions
- `GET /api/chat/sessions/{id}` - Get session
- `DELETE /api/chat/sessions/{id}` - Delete session
- `PATCH /api/chat/sessions/{id}/mode` - Update mode

### Messages
- `GET /api/chat/sessions/{id}/messages` - Get messages
- `POST /api/chat/send` - Send message & get AI response

---

## 7. Database Schema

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

## 8. Known Limitations

1. **Three.js Babel Conflict**: HolographicAvatar uses raw Three.js (not R3F) because `@emergentbase/visual-edits` babel plugin injects `x-line-number` props that crash WebGL elements.

2. **OS-Level Control**: Features like "PC control", "Bluetooth to any machine" require a native installed application, not possible via web browser sandbox.

3. **LLM Models**: Using Emergent Universal Key with Claude Sonnet. For Groq/Mistral/Ollama, user needs to provide their own API keys.
