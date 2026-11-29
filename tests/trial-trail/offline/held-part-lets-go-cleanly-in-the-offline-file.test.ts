import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Page } from 'playwright';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { offlineSession, TEXT_WIDTH, typeFirstExample, type OfflineSession } from '../lib/offline-page.js';

/**
 * Where the held part lets go at the drawer's end, its shadow is never drawn over what follows (step
 * 15 of the simple version, the owner, 2026-11-25). Until this step the shadow hung 12 px below the
 * held part while "Two things the figures do not show" starts 8 px below it, and it faded out over
 * 120 ms once the part had let go: a line over the words. Now the room the part is held in cuts off
 * its foot, and the shadow shows and goes at once, with no fade.
 *
 * Checked frame by frame, every 2 px of scroll from 40 px before the let-go to 40 px after it, in light
 * and dark, with all of the result held (1,600 x 900: "Two things" follows) and with the chart held
 * alone (1,280 x 600: the point lines follow): the window from the room's foot to the foot of the
 * block that follows looks exactly the same with the shadow hidden. While held, the shadow is shown,
 * 46rem wide, and the room cuts off whatever passes its foot. The offline file, the first example
 * typed in.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

/** The held part, its room, the block after it and the shadow, as the window shows them now. */
const reading = (page: Page) =>
	page.evaluate(() => {
		const frame = document.querySelector('.tt-frame')!.classList;
		const chartAlone = frame.contains('tt-hold-chart');
		const column = '[data-column="results"]';
		const heldElement = document.querySelector(chartAlone ? `${column} [data-chart-room] > .tt-simple` : `${column} [data-held]`)!;
		const roomElement = document.querySelector(chartAlone ? `${column} [data-chart-room]` : `${column} [data-hold]`)!;
		const held = heldElement.getBoundingClientRect();
		const room = roomElement.getBoundingClientRect();
		const next = document.querySelector(chartAlone ? `${column} [data-hold-lines]` : `${column} [data-line="two-things"]`)!.getBoundingClientRect();
		const shadow = getComputedStyle(heldElement, '::after');
		return {
			mode: frame.contains('tt-hold-all') ? 'all' : chartAlone ? 'chart' : 'none',
			isHeld: frame.contains('tt-is-held'),
			heldBottom: held.bottom,
			roomBottom: room.bottom,
			roomClips: getComputedStyle(roomElement).overflowY,
			nextTop: next.top,
			nextBottom: next.bottom,
			scrolled: scrollY,
			shadow: { opacity: shadow.opacity, width: parseFloat(shadow.width), height: parseFloat(shadow.height), transition: shadow.transitionDuration }
		};
	});

/** The shadow hidden by a rule added through a style sheet's own object (the file's policy refuses a new style element), or the rule taken out. */
const hideShadow = (page: Page, hide: boolean) =>
	page.evaluate((hide) => {
		const sheet = [...document.styleSheets].find((s) => {
			try {
				return s.cssRules.length >= 0;
			} catch {
				return false;
			}
		})!;
		if (hide) sheet.insertRule('.tt-frame [data-held]::after, .tt-frame [data-chart-room] > .tt-simple::after { visibility: hidden !important; }', sheet.cssRules.length);
		else sheet.deleteRule(sheet.cssRules.length - 1);
	}, hide);

/** Two frames, so the script's own check of the hold has run after a scroll. */
const frames = (page: Page) => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));

for (const colorScheme of ['light', 'dark'] as const) {
	for (const { width, height, mode, next } of [
		{ width: 1600, height: 900, mode: 'all', next: '"Two things the figures do not show"' },
		{ width: 1280, height: 600, mode: 'chart', next: 'the point lines' }
	]) {
		describe(`In ${colorScheme}, at ${width} x ${height} (${mode === 'all' ? 'all of it held' : 'the chart held alone'})`, () => {
			it(`no frame across the let-go shows the shadow over ${next}`, async () => {
				const { context, page } = await session.open({ width, height, colorScheme });
				await typeFirstExample(page, TEXT.extraForm.toYear.link);
				await page.locator('[data-field="retirementAge"]').evaluate((el) => el.scrollIntoView({ block: 'end' }));
				await page.waitForTimeout(500);
				const first = await reading(page);
				expect(first.mode).toBe(mode);
				expect(first.roomClips).toBe('clip');
				expect(first.shadow.transition).toBe('0s');
				const letGo = Math.round(first.scrolled + first.roomBottom - first.heldBottom);

				let heldFrames = 0;
				let goneFrames = 0;
				for (let y = letGo - 40; y <= letGo + 40; y += 2) {
					await page.evaluate((to) => window.scrollTo(0, to), y);
					await frames(page);
					const r = await reading(page);
					if (r.isHeld) {
						heldFrames++;
						// Shown while held, the text column's width; the room it is held in cuts off its foot.
						expect(r.shadow.opacity, `at ${y}`).toBe('1');
						expect(r.shadow.width, `at ${y}`).toBeCloseTo(TEXT_WIDTH, 0);
						expect(r.roomClips, `at ${y}`).toBe('clip');
					} else if (y > letGo) goneFrames++;
					const top = Math.max(0, Math.ceil(r.roomBottom));
					const bottom = Math.min(height, Math.ceil(r.nextBottom));
					if (bottom - top < 2) continue;
					const clip = { x: 0, y: top, width, height: bottom - top };
					const shown = await page.screenshot({ clip });
					await hideShadow(page, true);
					const hidden = await page.screenshot({ clip });
					await hideShadow(page, false);
					expect(shown.equals(hidden), `the shadow drawn below the room's foot at scroll ${y} (let-go at ${letGo})`).toBe(true);
				}
				// The sweep did cross the let-go: held before it, let go after it.
				expect(heldFrames).toBeGreaterThan(5);
				expect(goneFrames).toBeGreaterThan(5);
				await context.close();
			});
		});
	}
}

describe('Around it', () => {
	it('asked for nothing but the file, and nothing went wrong', () => {
		expect(session.requests.filter((url) => !url.startsWith(session.fileUrl))).toEqual([]);
		expect(session.errors).toEqual([]);
	});
});
