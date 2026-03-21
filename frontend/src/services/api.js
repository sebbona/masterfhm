/**
 * E.V.E HUD Interface - API Service
 */

const API_URL = process.env.REACT_APP_BACKEND_URL;

// ============================================================
// Session Management
// ============================================================

export async function createSession(name = "Nouvelle conversation", mode = "General") {
  const res = await fetch(`${API_URL}/api/chat/sessions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, mode })
  });
  if (!res.ok) throw new Error("Failed to create session");
  return res.json();
}

export async function getSessions() {
  const res = await fetch(`${API_URL}/api/chat/sessions`);
  if (!res.ok) throw new Error("Failed to fetch sessions");
  return res.json();
}

export async function getSession(sessionId) {
  const res = await fetch(`${API_URL}/api/chat/sessions/${sessionId}`);
  if (!res.ok) throw new Error("Failed to fetch session");
  return res.json();
}

export async function deleteSession(sessionId) {
  const res = await fetch(`${API_URL}/api/chat/sessions/${sessionId}`, {
    method: "DELETE"
  });
  if (!res.ok) throw new Error("Failed to delete session");
  return res.json();
}

// ============================================================
// Messages
// ============================================================

export async function getMessages(sessionId, limit = 50) {
  const res = await fetch(`${API_URL}/api/chat/sessions/${sessionId}/messages?limit=${limit}`);
  if (!res.ok) throw new Error("Failed to fetch messages");
  return res.json();
}

export async function sendMessage(sessionId, content, mode = "General") {
  const res = await fetch(`${API_URL}/api/chat/send`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ session_id: sessionId, content, mode })
  });
  if (!res.ok) throw new Error("Failed to send message");
  return res.json();
}

// ============================================================
// Mode
// ============================================================

export async function updateSessionMode(sessionId, mode) {
  const res = await fetch(`${API_URL}/api/chat/sessions/${sessionId}/mode?mode=${mode}`, {
    method: "PATCH"
  });
  if (!res.ok) throw new Error("Failed to update mode");
  return res.json();
}

// ============================================================
// Vision
// ============================================================

export async function analyzeImage(imageBase64, prompt, mode = "General") {
  const res = await fetch(`${API_URL}/api/vision/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ image_base64: imageBase64, prompt, mode })
  });
  if (!res.ok) throw new Error("Failed to analyze image");
  return res.json();
}

// ============================================================
// Finance
// ============================================================

export async function getCryptoQuote(symbol) {
  const res = await fetch(`${API_URL}/api/finance/crypto/${symbol}`);
  if (!res.ok) throw new Error("Failed to fetch crypto quote");
  return res.json();
}

export async function getTopCryptos(limit = 10) {
  const res = await fetch(`${API_URL}/api/finance/crypto/top/${limit}`);
  if (!res.ok) throw new Error("Failed to fetch top cryptos");
  return res.json();
}

export async function getTrendingCryptos() {
  const res = await fetch(`${API_URL}/api/finance/trending`);
  if (!res.ok) throw new Error("Failed to fetch trending");
  return res.json();
}

export async function getGlobalMarket() {
  const res = await fetch(`${API_URL}/api/finance/global`);
  if (!res.ok) throw new Error("Failed to fetch global market");
  return res.json();
}

// ============================================================
// Code Execution
// ============================================================

export async function executeCode(code, language = "python", timeout = 10) {
  const res = await fetch(`${API_URL}/api/code/execute`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code, language, timeout })
  });
  if (!res.ok) throw new Error("Failed to execute code");
  return res.json();
}

export async function getCodeExamples() {
  const res = await fetch(`${API_URL}/api/code/examples`);
  if (!res.ok) throw new Error("Failed to fetch examples");
  return res.json();
}
