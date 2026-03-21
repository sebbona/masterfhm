/**
 * E.V.E Voice Features - STT & TTS Testing
 */
import { test, expect } from '@playwright/test';
import { waitForAppReady, removeEmergentBadge } from '../fixtures/helpers';

test.describe('E.V.E Voice Features', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await waitForAppReady(page);
    await removeEmergentBadge(page);
  });

  test('should display STT tool as ONLINE in tools panel', async ({ page }) => {
    const toolsPanel = page.getByTestId('tools-panel');
    await expect(toolsPanel).toBeVisible();
    
    // Find STT tool item (id 9 based on ToolsPanel.js)
    const sttTool = page.getByTestId('tool-item-9');
    await expect(sttTool).toBeVisible();
    
    // Check STT shows as ONLINE
    await expect(sttTool.getByText('STT')).toBeVisible();
    await expect(sttTool.getByText('Whisper')).toBeVisible();
    await expect(sttTool.getByText('ONLINE')).toBeVisible();
  });

  test('should display TTS tool as ONLINE in tools panel', async ({ page }) => {
    const toolsPanel = page.getByTestId('tools-panel');
    await expect(toolsPanel).toBeVisible();
    
    // Find TTS tool item (id 10 based on ToolsPanel.js)
    const ttsTool = page.getByTestId('tool-item-10');
    await expect(ttsTool).toBeVisible();
    
    // Check TTS shows as ONLINE
    await expect(ttsTool.getByText('TTS')).toBeVisible();
    await expect(ttsTool.getByText('Nova Voice')).toBeVisible();
    await expect(ttsTool.getByText('ONLINE')).toBeVisible();
  });

  test('should display voice recording button in chat panel', async ({ page }) => {
    const chatPanel = page.getByTestId('chat-panel');
    await expect(chatPanel).toBeVisible();
    
    // Check for voice record button
    const voiceBtn = page.getByTestId('voice-record-btn');
    await expect(voiceBtn).toBeVisible();
  });

  test('voice recording button visibility and state', async ({ page }) => {
    // Voice button should be visible in chat panel
    const voiceBtn = page.getByTestId('voice-record-btn');
    await expect(voiceBtn).toBeVisible();
    
    // The button should exist and be functional
    // Note: The app may auto-select a session on load, so we just verify the button exists
    // and is properly styled with the microphone icon
    const micIcon = voiceBtn.locator('svg');
    await expect(micIcon).toBeVisible();
  });

  test('voice recording button should be enabled with active session', async ({ page }) => {
    // Create a new session first
    const newSessionBtn = page.getByTestId('new-session-btn');
    await expect(newSessionBtn).toBeVisible();
    await newSessionBtn.click();
    
    // Wait for session to be created
    await page.waitForLoadState('domcontentloaded');
    
    // Now voice button should be enabled
    const voiceBtn = page.getByTestId('voice-record-btn');
    await expect(voiceBtn).toBeVisible();
    await expect(voiceBtn).toBeEnabled();
  });

  test('should show speaker button on assistant messages', async ({ page }) => {
    // Create a new session
    const newSessionBtn = page.getByTestId('new-session-btn');
    await newSessionBtn.click();
    await page.waitForLoadState('domcontentloaded');
    
    // Send a message to get an assistant response
    const chatInput = page.getByTestId('chat-input');
    await expect(chatInput).toBeEnabled();
    await chatInput.fill('Bonjour');
    
    const submitBtn = page.getByTestId('chat-submit');
    await submitBtn.click();
    
    // Wait for assistant response - LLM calls can take up to 60 seconds
    const assistantMessage = page.getByTestId('message-assistant').first();
    await expect(assistantMessage).toBeVisible({ timeout: 60000 });
    
    // Hover over the message to reveal the speaker button
    await assistantMessage.hover();
    
    // Check for speaker button (data-testid="speak-msg-{idx}")
    const speakBtn = page.locator('[data-testid^="speak-msg-"]').first();
    await expect(speakBtn).toBeVisible();
  });

  test('chat input should show voice hint text', async ({ page }) => {
    const chatPanel = page.getByTestId('chat-panel');
    await expect(chatPanel).toBeVisible();
    
    // Check for voice hint in the quick commands area
    await expect(chatPanel.getByText(/Clic micro pour message vocal/)).toBeVisible();
  });

  test('should display VOICE ENABLED in status bar', async ({ page }) => {
    // Check for VOICE ENABLED indicator in the bottom HUD
    const bottomHud = page.getByTestId('eve-bottom-hud');
    await expect(bottomHud).toBeVisible();
    
    // Look for VOICE ENABLED text
    await expect(page.getByText('VOICE ENABLED')).toBeVisible();
  });
});

test.describe('Voice API Integration', () => {
  test('TTS API should return audio for valid text', async ({ request }) => {
    const response = await request.post('/api/voice/synthesize', {
      params: {
        text: 'Hello world',
        voice: 'nova',
        speed: '1.0',
        format: 'mp3'
      }
    });
    
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toBe('audio/mpeg');
    
    const body = await response.body();
    expect(body.length).toBeGreaterThan(1000);
  });

  test('TTS API should return 400 for empty text', async ({ request }) => {
    const response = await request.post('/api/voice/synthesize', {
      params: {
        text: '',
        voice: 'nova',
        speed: '1.0',
        format: 'mp3'
      }
    });
    
    expect(response.status()).toBe(400);
    const data = await response.json();
    expect(data.detail).toContain('empty');
  });

  test('TTS base64 API should return valid response', async ({ request }) => {
    const response = await request.post('/api/voice/synthesize-base64', {
      params: {
        text: 'Test message',
        voice: 'nova',
        speed: '1.0'
      }
    });
    
    expect(response.status()).toBe(200);
    const data = await response.json();
    expect(data.success).toBe(true);
    expect(data.audio_base64).toBeDefined();
    expect(data.format).toBe('mp3');
    expect(data.voice).toBe('nova');
  });
});
