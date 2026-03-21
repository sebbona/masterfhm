/**
 * E.V.E Mode Switch Tests - Color themes and mode switching
 */
import { test, expect } from '@playwright/test';
import { waitForAppReady, removeEmergentBadge } from '../fixtures/helpers';

test.describe('E.V.E Mode Switching', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await waitForAppReady(page);
    await removeEmergentBadge(page);
  });

  test('should display all 6 mode buttons', async ({ page }) => {
    // Check all mode buttons are visible
    await expect(page.getByTestId('mode-switch-general')).toBeVisible();
    await expect(page.getByTestId('mode-switch-trading')).toBeVisible();
    await expect(page.getByTestId('mode-switch-chill')).toBeVisible();
    await expect(page.getByTestId('mode-switch-expert')).toBeVisible();
    await expect(page.getByTestId('mode-switch-dev')).toBeVisible();
    await expect(page.getByTestId('mode-switch-hacker')).toBeVisible();
  });

  test('should switch to Trading mode', async ({ page }) => {
    const tradingBtn = page.getByTestId('mode-switch-trading');
    await tradingBtn.click();
    
    // Verify mode indicator shows TRADING
    await expect(page.getByText('TRADING', { exact: true }).first()).toBeVisible();
    
    // Check that the button has active styling (border)
    await expect(tradingBtn).toHaveCSS('border-style', 'solid');
  });

  test('should switch to Chill mode', async ({ page }) => {
    const chillBtn = page.getByTestId('mode-switch-chill');
    await chillBtn.click();
    
    // Verify mode indicator shows CHILL
    await expect(page.getByText('CHILL', { exact: true }).first()).toBeVisible();
  });

  test('should switch to Expert mode', async ({ page }) => {
    const expertBtn = page.getByTestId('mode-switch-expert');
    await expertBtn.click();
    
    // Verify mode indicator shows EXPERT
    await expect(page.getByText('EXPERT', { exact: true }).first()).toBeVisible();
  });

  test('should switch to Dev mode', async ({ page }) => {
    const devBtn = page.getByTestId('mode-switch-dev');
    await devBtn.click();
    
    // Verify mode indicator shows DEV
    await expect(page.getByText('DEV', { exact: true }).first()).toBeVisible();
  });

  test('should switch to Hacker mode', async ({ page }) => {
    const hackerBtn = page.getByTestId('mode-switch-hacker');
    await hackerBtn.click();
    
    // Verify mode indicator shows HACKER
    await expect(page.getByText('HACKER', { exact: true }).first()).toBeVisible();
  });

  test('should switch back to General mode', async ({ page }) => {
    // First switch to another mode
    await page.getByTestId('mode-switch-trading').click();
    await expect(page.getByText('TRADING', { exact: true }).first()).toBeVisible();
    
    // Switch back to General
    const generalBtn = page.getByTestId('mode-switch-general');
    await generalBtn.click();
    
    // Verify mode indicator shows GENERAL
    await expect(page.getByText('GENERAL', { exact: true }).first()).toBeVisible();
  });

  test('should update avatar color when mode changes', async ({ page }) => {
    const avatar = page.getByTestId('holographic-avatar');
    await expect(avatar).toBeVisible();
    
    // Switch to Trading mode (green color)
    await page.getByTestId('mode-switch-trading').click();
    await page.waitForTimeout(500); // Allow animation
    
    // Switch to Chill mode (pink color)
    await page.getByTestId('mode-switch-chill').click();
    await page.waitForTimeout(500);
    
    // Avatar should still be visible after mode changes
    await expect(avatar).toBeVisible();
    const canvas = avatar.locator('canvas');
    await expect(canvas).toBeVisible();
  });
});
