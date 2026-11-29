import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { BrowserContext, Page } from 'playwright';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { boxOf, CLOSE, CONTROLS, drawerWidth, offlineSession, refusedOn, RESULTS, styledOn, typeFirstExample, type OfflineSession } from '../lib/offline-page.js';

/**
 * The controls drawer down the window's right edge (step 8b of the simple version, the owner,
 * 2026-11-22), at 1280, 1600 and 2400 wide, in the offline file, which has no header:
 * - its right edge is the window's, and it is clamp(420px, 32vw, 640px) wide (step 11; was
 *   clamp(420px, 26vw, 520px));
 * - since step 12 (the owner's option D, 2026-11-23) there is one scroll: the drawer moves with the
 *   page, as tall as its fields, and its band with "Close" is held at the window's top while it is in
 *   view, with the first example typed in and with the form empty (until step 12 the drawer was held
 *   from the window's top to its foot and scrolled on its own);
 * - it never overlaps the results: open, as the page scrolls, while it slides out, and closed;
 * - "Close" stays at its top, and the "Assumptions" heading stays in view while its fields pass, at
 *   every width (from step 11 to step 12 the wider drawers could not scroll that far, and 1600 and
 *   2400 were checked in their own place only);
 * - nothing scrolls sideways, no style attribute is set, and the policy refuses nothing.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

const overlap = (a: { left: number; right: number; top: number; bottom: number }, b: { left: number; right: number; top: number; bottom: number }) =>
	a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;

const sideways = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

for (const width of [1280, 1600, 2400]) {
	for (const typed of [false, true]) {
		describe(`at ${width}, ${typed ? 'the first example typed in' : 'the form empty'}`, () => {
			let context: BrowserContext;
			let page: Page;

			beforeAll(async () => {
				({ context, page } = await session.open({ width }));
				if (typed) await typeFirstExample(page, TEXT.extraForm.toYear.link);
				await page.evaluate(() => window.scrollTo(0, 0));
			}, 120_000);

			afterAll(async () => {
				await context?.close();
			});

			it('at the window\'s right edge, clamp(420px, 32vw, 640px) wide, beside the results', async () => {
				const drawer = await boxOf(page, CONTROLS);
				expect(drawer.right).toBe(width);
				expect(drawer.width).toBeCloseTo(drawerWidth(width), 0);
				expect(overlap(drawer, await boxOf(page, RESULTS))).toBe(false);
				expect(await sideways(page)).toBe(0);
			});

			// Step 12 of the simple version (the owner's option D, 2026-11-23): one scroll. The drawer
			// moves with the page, as tall as its fields (taller than the window), at the window's right
			// edge; its band with "Close" is held at the window's top while the drawer is in view.
			it('moves with the page, taller than the window, its band with "Close" held at the top, at its right edge', async () => {
				const arrived = await boxOf(page, CONTROLS);
				expect(arrived.height).toBeGreaterThan(900);
				const by = Math.ceil(arrived.top) + 400;
				await page.evaluate((top) => window.scrollTo(0, top), by);
				const now = await boxOf(page, CONTROLS);
				expect(now.top).toBeCloseTo(arrived.top - by, 0);
				expect(now.right).toBe(width);
				const close = await boxOf(page, CLOSE);
				expect(close.top).toBeGreaterThanOrEqual(-0.5);
				expect(close.bottom).toBeLessThanOrEqual(56.5);
				expect(overlap(now, await boxOf(page, RESULTS))).toBe(false);
				await page.evaluate(() => window.scrollTo(0, 0));
			});

			it('"Close" stays at its top, and the Assumptions heading stays in view while its fields pass', async () => {
				// The page scrolled so the Assumptions part starts 120 px above the window's top (step 12: by
				// the page's scroll, at every width; the drawer has no scroll of its own). With the form empty
				// the page ends with the drawer (step 9), and in a window 900 px tall at 2400 wide it ends
				// 19 px short of that; so the empty form is checked in a window 800 px tall, scrolled to the
				// page's end, which takes the part above the window's top at every width.
				if (!typed) await page.setViewportSize({ width, height: 800 });
				await page.evaluate((typed) => {
					const part = document.querySelector('#tt-assumptions-heading-fields')!.closest('section')!;
					window.scrollBy(0, typed ? part.getBoundingClientRect().top + 120 : document.documentElement.scrollHeight);
				}, typed);
				const close = await boxOf(page, CLOSE);
				const heading = await boxOf(page, '#tt-assumptions-heading-fields');
				const part = await page.locator('#tt-assumptions-heading-fields').evaluate((el) => el.closest('section')!.getBoundingClientRect().top);
				expect(close.top).toBeGreaterThanOrEqual(-0.5);
				expect(close.bottom).toBeLessThanOrEqual(56.5);
				// Held at the window's top (the offline file has no header) while its part runs on above it.
				if (typed) expect(part).toBeCloseTo(-120, 0);
				else expect(part).toBeLessThan(-1);
				expect(heading.top).toBeCloseTo(0, 0);
				expect(heading.bottom).toBeLessThanOrEqual((await boxOf(page, CONTROLS)).bottom);
				// The heading is a band across the drawer; "Close" lies over its right end, never under it.
				const onTop = await page.evaluate(([x, y]) => document.elementFromPoint(x, y)?.getAttribute('data-block'), [(close.left + close.right) / 2, (close.top + close.bottom) / 2]);
				expect(onTop).toBe('drawer-close');
				// Back at the top, "Your own figures" is the drawer's first band, at the drawer's top.
				await page.evaluate(() => window.scrollTo(0, 0));
				expect((await boxOf(page, '#tt-yours-heading')).top).toBeCloseTo((await boxOf(page, CONTROLS)).top, 0);
				if (!typed) await page.setViewportSize({ width, height: 900 });
			});

			it('sliding out and closed, it never overlaps the results; closed, it is hidden', async () => {
				await page.locator(CLOSE).click();
				await page.waitForTimeout(60);
				expect(overlap(await boxOf(page, CONTROLS), await boxOf(page, RESULTS))).toBe(false);
				expect(await sideways(page)).toBe(0);
				await expect.poll(() => page.locator(CONTROLS).isVisible()).toBe(false);
				await expect.poll(async () => Math.round((await boxOf(page, RESULTS)).width)).toBe(1100);
				expect(await sideways(page)).toBe(0);
				await page.locator('[data-block="drawer-open"]').click();
				await expect.poll(async () => (await boxOf(page, CONTROLS)).right).toBe(width);
			});

			it('no style attribute, nothing refused', async () => {
				expect(await styledOn(page)).toEqual([]);
				expect(await refusedOn(page)).toEqual([]);
			});
		});
	}
}

describe('The whole run', () => {
	it('asked for nothing but the file, and nothing went wrong', () => {
		expect(session.requests.filter((url) => !url.startsWith(session.fileUrl))).toEqual([]);
		expect(session.errors).toEqual([]);
	});
});
