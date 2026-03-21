/**
 * E.V.E Golden Path Test - End-to-end user journey
 */
import { test, expect } from '@playwright/test';
import { waitForAppReady, removeEmergentBadge } from '../fixtures/helpers';

test.describe('E.V.E Golden Path Journey', () => {
  test('complete user journey: load app, create session, switch modes, send message, receive response', async ({ page }) => {
    // Step 1: Load the app
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await waitForAppReady(page);
    await removeEmergentBadge(page);
    
    // Verify HUD loads correctly
    await expect(page.getByTestId('eve-root')).toBeVisible();
    await expect(page.getByTestId('holographic-avatar')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'E.V.E' })).toBeVisible();
    
    // Step 2: Create a new session
    const newSessionBtn = page.getByTestId('new-session-btn');
    await newSessionBtn.click();
    await page.waitForTimeout(1000);
    
    // Verify session was created
    const sessionItems = page.locator('[data-testid^="session-item-"]');
    await expect(sessionItems.first()).toBeVisible();
    
    // Step 3: Switch to Trading mode
    await page.getByTestId('mode-switch-trading').click();
    await expect(page.getByText('TRADING', { exact: true }).first()).toBeVisible();
    
    // Step 4: Switch to Dev mode
    await page.getByTestId('mode-switch-dev').click();
    await expect(page.getByText('DEV', { exact: true }).first()).toBeVisible();
    
    // Step 5: Switch back to General mode
    await page.getByTestId('mode-switch-general').click();
    await expect(page.getByText('GENERAL', { exact: true }).first()).toBeVisible();
    
    // Step 6: Send a message
    const chatInput = page.getByTestId('chat-input');
    const submitBtn = page.getByTestId('chat-submit');
    
    await chatInput.fill('Bonjour E.V.E, comment vas-tu?');
    await submitBtn.click();
    
    // Verify user message appears
    await expect(page.getByTestId('message-user').first()).toBeVisible();
    
    // Step 7: Wait for AI response
    await expect(page.getByTestId('message-assistant').first()).toBeVisible({ timeout: 60000 });
    
    // Step 8: Verify chat input is cleared and ready for next message
    await expect(chatInput).toHaveValue('');
    await expect(chatInput).toBeEnabled();
    
    // Step 9: Toggle panels
    await page.getByTestId('toggle-left-panel').click();
    await expect(page.getByTestId('eve-left-panel')).not.toBeVisible();
    
    await page.getByTestId('toggle-left-panel').click();
    await expect(page.getByTestId('eve-left-panel')).toBeVisible();
    
    // Step 10: Verify avatar is still rendering
    const avatar = page.getByTestId('holographic-avatar');
    await expect(avatar).toBeVisible();
    const canvas = avatar.locator('canvas');
    await expect(canvas).toBeVisible();
  });

  test('web search functionality via [search: query] syntax', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await waitForAppReady(page);
    await removeEmergentBadge(page);
    
    // Create session
    await page.getByTestId('new-session-btn').click();
    await page.waitForTimeout(1000);
    
    // Send a web search query
    const chatInput = page.getByTestId('chat-input');
    const submitBtn = page.getByTestId('chat-submit');
    
    await chatInput.fill('[search: Python programming]');
    await submitBtn.click();
    
    // Wait for response
    await expect(page.getByTestId('message-assistant').first()).toBeVisible({ timeout: 90000 });
    
    // The response should contain search results (WEB indicator may appear)
    const assistantMessage = page.getByTestId('message-assistant').first();
    await expect(assistantMessage).toBeVisible();
  });
});
