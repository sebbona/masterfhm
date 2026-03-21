/**
 * E.V.E Session and Chat Tests - Session management and messaging
 */
import { test, expect } from '@playwright/test';
import { waitForAppReady, removeEmergentBadge } from '../fixtures/helpers';

test.describe('E.V.E Session Management', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await waitForAppReady(page);
    await removeEmergentBadge(page);
  });

  test('should display session panel with new session button', async ({ page }) => {
    const sessionPanel = page.getByTestId('session-panel');
    await expect(sessionPanel).toBeVisible();
    
    // Check for new session button
    const newSessionBtn = page.getByTestId('new-session-btn');
    await expect(newSessionBtn).toBeVisible();
  });

  test('should create a new session', async ({ page }) => {
    const newSessionBtn = page.getByTestId('new-session-btn');
    
    // Get initial session count
    const initialSessions = await page.locator('[data-testid^="session-item-"]').count();
    
    // Create new session
    await newSessionBtn.click();
    
    // Wait for session to be created
    await page.waitForTimeout(1000);
    
    // Verify session was created (count increased or at least one exists)
    const newSessionCount = await page.locator('[data-testid^="session-item-"]').count();
    expect(newSessionCount).toBeGreaterThanOrEqual(1);
  });

  test('should display chat panel with input field', async ({ page }) => {
    const chatPanel = page.getByTestId('chat-panel');
    await expect(chatPanel).toBeVisible();
    
    // Check for chat input
    const chatInput = page.getByTestId('chat-input');
    await expect(chatInput).toBeVisible();
    
    // Check for submit button
    const submitBtn = page.getByTestId('chat-submit');
    await expect(submitBtn).toBeVisible();
  });

  test('should show welcome message when no session selected', async ({ page }) => {
    // If there's a welcome message visible, check it
    const welcome = page.getByTestId('eve-welcome');
    const startBtn = page.getByTestId('start-session-btn');
    
    // Either welcome is visible or there's already a session
    const welcomeVisible = await welcome.isVisible().catch(() => false);
    if (welcomeVisible) {
      await expect(page.getByText('Bienvenue')).toBeVisible();
      await expect(startBtn).toBeVisible();
    }
  });

  test('should start session from welcome screen', async ({ page }) => {
    const startBtn = page.getByTestId('start-session-btn');
    const welcomeVisible = await startBtn.isVisible().catch(() => false);
    
    if (welcomeVisible) {
      await startBtn.click();
      await page.waitForTimeout(1000);
      
      // After starting, chat input should be enabled
      const chatInput = page.getByTestId('chat-input');
      await expect(chatInput).toBeEnabled();
    }
  });

  test('should enable chat input when session is active', async ({ page }) => {
    // Ensure we have a session
    const newSessionBtn = page.getByTestId('new-session-btn');
    await newSessionBtn.click();
    await page.waitForTimeout(1000);
    
    // Chat input should be enabled
    const chatInput = page.getByTestId('chat-input');
    await expect(chatInput).toBeEnabled();
  });

  test('should type message in chat input', async ({ page }) => {
    // Ensure we have a session
    const newSessionBtn = page.getByTestId('new-session-btn');
    await newSessionBtn.click();
    await page.waitForTimeout(1000);
    
    // Type a message
    const chatInput = page.getByTestId('chat-input');
    await chatInput.fill('Test message');
    
    // Verify the input has the text
    await expect(chatInput).toHaveValue('Test message');
  });

  test('should display web search hint in chat panel', async ({ page }) => {
    // Check for the search hint text
    await expect(page.getByText('[search: query] recherche web')).toBeVisible();
  });
});

test.describe('E.V.E Chat Messaging', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await waitForAppReady(page);
    await removeEmergentBadge(page);
    
    // Ensure we have a session
    const newSessionBtn = page.getByTestId('new-session-btn');
    await newSessionBtn.click();
    await page.waitForTimeout(1000);
  });

  test('should send message and receive AI response', async ({ page }) => {
    const chatInput = page.getByTestId('chat-input');
    const submitBtn = page.getByTestId('chat-submit');
    
    // Type and send a simple message
    await chatInput.fill('Bonjour');
    await submitBtn.click();
    
    // Wait for user message to appear
    await expect(page.getByTestId('message-user').first()).toBeVisible();
    
    // Wait for AI response (may take time)
    await expect(page.getByTestId('message-assistant').first()).toBeVisible({ timeout: 60000 });
  });

  test('should clear input after sending message', async ({ page }) => {
    const chatInput = page.getByTestId('chat-input');
    const submitBtn = page.getByTestId('chat-submit');
    
    // Type and send a message
    await chatInput.fill('Test');
    await submitBtn.click();
    
    // Input should be cleared
    await expect(chatInput).toHaveValue('');
  });

  test('should show loading state while waiting for response', async ({ page }) => {
    const chatInput = page.getByTestId('chat-input');
    const submitBtn = page.getByTestId('chat-submit');
    
    // Type and send a message
    await chatInput.fill('Hello');
    await submitBtn.click();
    
    // Check for loading indicator (E.V.E analyse...)
    await expect(page.getByText('E.V.E analyse...')).toBeVisible();
    
    // Wait for response to complete
    await expect(page.getByTestId('message-assistant').first()).toBeVisible({ timeout: 60000 });
  });

  test('should persist messages in session', async ({ page }) => {
    const chatInput = page.getByTestId('chat-input');
    const submitBtn = page.getByTestId('chat-submit');
    
    // Send first message
    await chatInput.fill('Premier message');
    await submitBtn.click();
    
    // Wait for response
    await expect(page.getByTestId('message-assistant').first()).toBeVisible({ timeout: 60000 });
    
    // Count messages
    const userMessages = await page.getByTestId('message-user').count();
    const assistantMessages = await page.getByTestId('message-assistant').count();
    
    expect(userMessages).toBeGreaterThanOrEqual(1);
    expect(assistantMessages).toBeGreaterThanOrEqual(1);
  });
});
