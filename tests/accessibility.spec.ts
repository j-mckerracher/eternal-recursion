import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import type { AxeResults } from 'axe-core';

const ROUTES = ['/'];

async function settle(page: Page): Promise<void> {
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await expect(page.locator('app-root')).toBeAttached();
  await expect(page.locator('main#main')).toBeVisible();
  await page.waitForTimeout(400);
}

async function revealAll(page: Page): Promise<void> {
  const height = await page.evaluate(() => document.body.scrollHeight);
  const step = Math.max(300, await page.evaluate(() => window.innerHeight * 0.8));
  for (let y = 0; y <= height; y += step) {
    await page.evaluate((yy) => window.scrollTo(0, yy), y);
    await page.waitForTimeout(60);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(200);
}

function formatViolations(violations: AxeResults['violations']): string {
  return violations
    .map((v) => {
      const nodes = v.nodes
        .map((n) => `  ${n.target.join(' ')}: ${(n.failureSummary ?? '').replace(/\n/g, ' ')}`)
        .join('\n');
      return `[${v.impact}] ${v.id}: ${v.help}\n${nodes}`;
    })
    .join('\n\n');
}

for (const route of ROUTES) {
  test(`axe-core finds no serious or critical violations on ${route}`, async ({ page }) => {
    await page.goto(route);
    await page.waitForLoadState('networkidle');
    await revealAll(page);

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22a', 'wcag22aa', 'best-practice'])
      .analyze();

    const blocking = results.violations.filter(
      (v) => v.impact === 'serious' || v.impact === 'critical'
    );
    expect(blocking, formatViolations(blocking)).toEqual([]);
  });
}

test('page uses landmarks, one h1, ordered headings and named sections', async ({ page }) => {
  await settle(page);

  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.locator('header')).toHaveCount(1);
  await expect(page.locator('nav[aria-label="Main"]')).toHaveCount(1);
  await expect(page.locator('main#main')).toHaveCount(1);
  await expect(page.locator('footer')).toHaveCount(1);

  const levels = await page
    .locator('h1, h2, h3, h4, h5, h6')
    .evaluateAll((els) => els.map((el) => Number(el.tagName[1])));
  expect(levels.length).toBeGreaterThan(0);
  expect(levels.filter((level) => level === 1)).toHaveLength(1);
  for (let i = 1; i < levels.length; i++) {
    expect(levels[i] - levels[i - 1], `heading levels: ${levels.join(', ')}`).toBeLessThanOrEqual(1);
  }

  const unnamedSections = await page.locator('section').evaluateAll((sections) =>
    sections
      .filter((el) => {
        const ids = (el.getAttribute('aria-labelledby') ?? '').split(/\s+/).filter(Boolean);
        const namedBy =
          el.getAttribute('aria-label') ||
          ids.map((id) => document.getElementById(id)?.textContent ?? '').join(' ').trim();
        return !namedBy;
      })
      .map((el) => el.id || el.className)
  );
  expect(unnamedSections).toEqual([]);

  const positiveTabindex = await page
    .locator('[tabindex]')
    .evaluateAll((els) => els.filter((el) => Number(el.getAttribute('tabindex')) > 0).length);
  expect(positiveTabindex).toBe(0);

  const imagesMissingAlt = await page.locator('img:not([alt])').count();
  expect(imagesMissingAlt).toBe(0);
});

test('skip link is the first focusable element, visible on focus, and moves focus to main', async ({ page }) => {
  await settle(page);

  await page.keyboard.press('Tab');
  const focused = page.locator(':focus');
  await expect(focused).toHaveText('Skip to main content');
  await expect(focused).toBeVisible();

  await page.keyboard.press('Enter');
  await expect(page.locator('main#main')).toBeFocused();
});

test('decorative canvas and svg icons are hidden from assistive technology', async ({ page }) => {
  await settle(page);

  const canvasProblems = await page.locator('canvas').evaluateAll((els) =>
    els
      .map((el) => ({
        hidden: el.getAttribute('aria-hidden') === 'true',
        role: el.getAttribute('role'),
        label: el.getAttribute('aria-label'),
        focusable: Number(el.getAttribute('tabindex') ?? -1) >= 0,
      }))
      .filter((c) => !(c.hidden && !c.focusable) && !(c.role === 'img' && c.label))
  );
  expect(canvasProblems).toEqual([]);

  const svgProblems = await page.locator('svg').evaluateAll((els) =>
    els
      .filter((el) => {
        const hidden = el.getAttribute('aria-hidden') === 'true';
        const label = el.getAttribute('aria-label') || el.querySelector('title')?.textContent;
        const roleImg = el.getAttribute('role') === 'img';
        return !hidden && !(label || roleImg);
      })
      .map((el) => el.outerHTML.slice(0, 120))
  );
  expect(svgProblems).toEqual([]);
});

test('links that open a new tab use rel=noopener and say so in their name', async ({ page }) => {
  await settle(page);

  const links = page.locator('a[target="_blank"]');
  const count = await links.count();
  expect(count).toBeGreaterThan(0);

  for (let i = 0; i < count; i++) {
    const link = links.nth(i);
    await expect(link).toHaveAttribute('rel', /noopener/);
    const name = await link.evaluate((el) =>
      (el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase()
    );
    expect(name, `link ${i} accessible name`).toContain('opens in new tab');
  }
});

test('hash navigation updates the title, moves focus and announces the change', async ({ page }) => {
  await settle(page);

  const live = page.locator('[aria-live="polite"]');
  await expect(live).toHaveText('');

  await page.locator('footer a[href="#about"]').click();
  await expect(page).toHaveTitle('About — Joshua McKerracher');
  await expect(page.locator('#about-heading')).toBeFocused();
  await expect(live).toHaveText('Navigated to About');
});

test('mobile menu exposes aria-expanded/controls, opens with Enter and Space, closes with Escape and restores focus', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) > 768, 'mobile navigation is only shown at narrow widths');
  await settle(page);

  const menuButton = page.locator('.hamburger');
  const firstLink = page.locator('#primary-nav a').first();
  await expect(menuButton).toHaveAttribute('aria-expanded', 'false');
  await expect(menuButton).toHaveAttribute('aria-controls', 'primary-nav');
  await expect(firstLink).toBeHidden();

  await menuButton.focus();
  await page.keyboard.press('Enter');
  await expect(menuButton).toHaveAttribute('aria-expanded', 'true');
  await expect(firstLink).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menuButton).toHaveAttribute('aria-expanded', 'false');
  await expect(menuButton).toBeFocused();

  await page.keyboard.press('Space');
  await expect(menuButton).toHaveAttribute('aria-expanded', 'true');
  await expect(firstLink).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menuButton).toHaveAttribute('aria-expanded', 'false');
  await expect(menuButton).toBeFocused();
});

test('mobile menu covers the viewport even when the page is scrolled', async ({ page }) => {
  test.skip((page.viewportSize()?.width ?? 0) > 768, 'mobile navigation is only shown at narrow widths');
  await settle(page);

  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(200);

  const menuButton = page.locator('.hamburger');
  await menuButton.focus();
  await page.keyboard.press('Enter');
  await expect(menuButton).toHaveAttribute('aria-expanded', 'true');

  const viewport = page.viewportSize();
  expect(viewport).not.toBeNull();
  await expect
    .poll(async () => {
      const box = await page.locator('#primary-nav').boundingBox();
      if (!box) return null;
      return {
        x: Math.round(box.x),
        y: Math.round(box.y),
        width: Math.round(box.width),
        height: Math.round(box.height),
      };
    })
    .toEqual({ x: 0, y: 0, width: viewport!.width, height: viewport!.height });
});

test('pause animations toggle stops motion and persists the choice', async ({ page }) => {
  await page.addInitScript(() => {
    const original = window.requestAnimationFrame.bind(window);
    (window as unknown as { __rafCount: number }).__rafCount = 0;
    window.requestAnimationFrame = (callback: FrameRequestCallback) =>
      original((time) => {
        (window as unknown as { __rafCount: number }).__rafCount++;
        callback(time);
      });
  });

  await settle(page);

  const toggle = page.getByRole('button', { name: 'Pause animations' });
  await expect(toggle).toBeVisible();
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');

  const countBeforePause = await page.evaluate(() => (window as unknown as { __rafCount: number }).__rafCount);
  await page.waitForTimeout(300);
  const countWhilePlaying = await page.evaluate(() => (window as unknown as { __rafCount: number }).__rafCount);
  expect(countWhilePlaying).toBeGreaterThan(countBeforePause);

  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('html')).toHaveClass(/animations-paused/);
  expect(await page.evaluate(() => localStorage.getItem('animations-paused'))).toBe('true');

  await page.waitForTimeout(200);
  const countPaused = await page.evaluate(() => (window as unknown as { __rafCount: number }).__rafCount);
  await page.waitForTimeout(400);
  const countAfterWait = await page.evaluate(() => (window as unknown as { __rafCount: number }).__rafCount);
  expect(countAfterWait).toBe(countPaused);

  await page.reload();
  await page.waitForLoadState('networkidle');
  await expect(page.getByRole('button', { name: 'Pause animations' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('html')).toHaveClass(/animations-paused/);
  expect(await page.locator('#about-heading').evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
});

test('prefers-reduced-motion starts paused with the static state visible', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await settle(page);

  await expect(page.locator('html')).toHaveClass(/animations-paused/);
  await expect(page.locator('.motion-toggle')).toHaveAttribute('aria-pressed', 'true');
  expect(await page.locator('.name-first').evaluate((el) => getComputedStyle(el).animationName)).toBe('none');
  expect(await page.locator('#about-heading').evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
});

test('page reflows at 320px width without horizontal scrolling or clipped elements', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await settle(page);

  const metrics = await page.evaluate(() => ({
    innerWidth: window.innerWidth,
    documentWidth: document.documentElement.scrollWidth,
    bodyWidth: document.body.scrollWidth,
  }));
  expect(metrics.documentWidth).toBeLessThanOrEqual(metrics.innerWidth);
  expect(metrics.bodyWidth).toBeLessThanOrEqual(metrics.innerWidth);

  const overflowing = await page.evaluate(() => {
    const vw = window.innerWidth;
    return Array.from(document.querySelectorAll('body *'))
      .filter((el) => {
        const style = getComputedStyle(el);
        const rect = el.getBoundingClientRect();
        if (style.display === 'none' || style.visibility === 'hidden' || rect.width === 0 || rect.height === 0) {
          return false;
        }
        return rect.left < -1 || rect.right > vw + 1;
      })
      .slice(0, 10)
      .map((el) => `${el.tagName.toLowerCase()}.${el.className} (${Math.round(el.getBoundingClientRect().left)}-${Math.round(el.getBoundingClientRect().right)})`);
  });
  expect(overflowing).toEqual([]);
});

test('interactive targets are at least 24x24 CSS pixels', async ({ page }) => {
  await settle(page);

  const tooSmall = await page.locator('a, button').evaluateAll((els) =>
    els
      .filter((el) => {
        const style = getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden') {
          return false;
        }
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) {
          return false;
        }
        return rect.width < 24 || rect.height < 24;
      })
      .map((el) => {
        const rect = el.getBoundingClientRect();
        return `${el.tagName.toLowerCase()} "${(el.textContent ?? '').trim().slice(0, 30)}" ${Math.round(rect.width)}x${Math.round(rect.height)}`;
      })
  );
  expect(tooSmall).toEqual([]);
});
