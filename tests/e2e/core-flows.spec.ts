/**
 * E.V.E Core Flows - HUD Interface, Sessions, and Navigation
 */
import { test, expect } from '@playwright/test';
import { waitForAppReady, removeEmergentBadge } from '../fixtures/helpers';

test.describe('E.V.E HUD Interface', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await waitForAppReady(page);
    await removeEmergentBadge(page);
  });

  test('should render main HUD layout with all panels', async ({ page }) => {
    // Check main root element
    await expect(page.getByTestId('eve-root')).toBeVisible();
    
    // Check top bar
    await expect(page.getByTestId('eve-top-bar')).toBeVisible();
    await expect(page.getByTestId('status-bar')).toBeVisible();
    
    // Check mode bar
    await expect(page.getByTestId('eve-mode-bar')).toBeVisible();
    
    // Check center area with avatar
    await expect(page.getByTestId('eve-center')).toBeVisible();
    await expect(page.getByTestId('holographic-avatar')).toBeVisible();
    
    // Check bottom HUD
    await expect(page.getByTestId('eve-bottom-hud')).toBeVisible();
  });

  test('should display E.V.E branding in status bar', async ({ page }) => {
    const statusBar = page.getByTestId('status-bar');
    await expect(statusBar).toBeVisible();
    
    // Check for E.V.E title using role
    await expect(page.getByRole('heading', { name: 'E.V.E' })).toBeVisible();
    await expect(statusBar.getByText('ENHANCED VIRTUAL ENTITY')).toBeVisible();
  });

  test('should display system status indicators', async ({ page }) => {
    // Check for status indicators in the status bar using specific locators
    const statusBar = page.getByTestId('status-bar');
    await expect(statusBar.getByText('NEURAL')).toBeVisible();
    await expect(statusBar.getByText('ACTIVE')).toBeVisible();
    await expect(statusBar.getByText('NETWORK')).toBeVisible();
    await expect(statusBar.getByText('ONLINE')).toBeVisible();
  });

  test('should display left tools panel with system tools', async ({ page }) => {
    const toolsPanel = page.getByTestId('tools-panel');
    await expect(toolsPanel).toBeVisible();
    
    // Check for tools panel header
    await expect(page.getByText('OUTILS SYSTÈME')).toBeVisible();
    
    // Check for some tool items using specific testids
    await expect(page.getByTestId('tool-item-1')).toBeVisible();
    await expect(page.getByTestId('tool-item-2')).toBeVisible();
    await expect(page.getByTestId('tool-item-7')).toBeVisible();
  });

  test('should display right panel with sessions and chat', async ({ page }) => {
    const rightPanel = page.getByTestId('eve-right-panel');
    await expect(rightPanel).toBeVisible();
    
    // Check for session panel
    await expect(page.getByTestId('session-panel')).toBeVisible();
    await expect(page.getByText('SESSIONS')).toBeVisible();
    
    // Check for chat panel
    await expect(page.getByTestId('chat-panel')).toBeVisible();
    await expect(page.getByText('TERMINAL E.V.E')).toBeVisible();
  });

  test('should toggle left panel visibility', async ({ page }) => {
    const leftPanel = page.getByTestId('eve-left-panel');
    const toggleBtn = page.getByTestId('toggle-left-panel');
    
    // Panel should be visible initially
    await expect(leftPanel).toBeVisible();
    
    // Click toggle to hide
    await toggleBtn.click();
    await expect(leftPanel).not.toBeVisible();
    
    // Click toggle to show again
    await toggleBtn.click();
    await expect(leftPanel).toBeVisible();
  });

  test('should toggle right panel visibility', async ({ page }) => {
    const rightPanel = page.getByTestId('eve-right-panel');
    const toggleBtn = page.getByTestId('toggle-right-panel');
    
    // Panel should be visible initially
    await expect(rightPanel).toBeVisible();
    
    // Click toggle to hide
    await toggleBtn.click();
    await expect(rightPanel).not.toBeVisible();
    
    // Click toggle to show again
    await toggleBtn.click();
    await expect(rightPanel).toBeVisible();
  });

  test('should display 3D holographic avatar canvas', async ({ page }) => {
    const avatar = page.getByTestId('holographic-avatar');
    await expect(avatar).toBeVisible();
    
    // Check that canvas is rendered inside
    const canvas = avatar.locator('canvas');
    await expect(canvas).toBeVisible();
  });

  test('should display bottom HUD with system info', async ({ page }) => {
    const bottomHud = page.getByTestId('eve-bottom-hud');
    await expect(bottomHud).toBeVisible();
    
    // Check for system status text
    await expect(page.getByText('SYS.ONLINE')).toBeVisible();
    await expect(page.getByText(/WEBGL 2\.0/)).toBeVisible();
  });
});
