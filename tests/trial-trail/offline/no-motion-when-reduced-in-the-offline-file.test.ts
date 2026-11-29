import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { boxOf, CLOSE, CONTROLS, OPEN, offlineSession, RESULTS, type OfflineSession } from '../lib/offline-page.js';

/**
 * The drawer slides in and out (step 8b of the simple version, the owner, 2026-11-22), by a class
 * and a CSS transition of 200 ms, and not at all when the visitor's computer asks for less motion:
 * then it is hidden or shown at once, and the results take the whole width at once. Checked in the
 * offline file at 1600 wide. Since step 10 the grid is `.tt-frame`, which holds the heading as well
 * (`.tt-work` gives way to it); the page opens with the drawer opened by "Your figures".
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

const durations = (el: Element) => getComputedStyle(el).transitionDuration + ' | ' + getComputedStyle(el).transitionDelay;

describe('The drawer slides, unless the visitor asks for less motion', () => {
	it('with no preference: a 200 ms slide, the results widening once it has ended', async () => {
		const { context, page } = await session.open({ width: 1600 });
		expect(await page.locator(CONTROLS).evaluate(durations)).toBe('0.2s, 0s, 0s | 0s, 0s, 0s');
		const before = await boxOf(page, CONTROLS);
		// Pressed and read in one turn of the page's script, so a busy computer cannot make the slide
		// end before it is read: the transitions the browser has started, and where things are.
		const started = await page.evaluate(
			async ([close, controls, results]) => {
				(document.querySelector(close) as HTMLElement).click();
				await Promise.resolve();
				await new Promise(requestAnimationFrame);
				const drawer = document.querySelector(controls)!;
				const running = (el: Element) =>
					el.getAnimations().map((a) => {
						const timing = a.effect!.getTiming();
						return `${(a as CSSTransition).transitionProperty} ${timing.duration} ${timing.delay}`;
					});
				return {
					drawer: running(drawer).sort(),
					grid: running(document.querySelector('.tt-frame')!).sort(),
					visibility: getComputedStyle(drawer).visibility,
					resultsRight: document.querySelector(results)!.getBoundingClientRect().right
				};
			},
			[CLOSE, CONTROLS, RESULTS]
		);
		// The drawer slides for 200 ms and is hidden when it ends; the grid lets its column go then.
		// Since step 12 it is also cut to no height then (`max-height`), so a hidden drawer adds no page.
		expect(started.drawer).toEqual(['max-height 0 200', 'transform 200 0', 'visibility 0 200']);
		expect(started.grid).toEqual(['column-gap 0 200', 'grid-template-columns 0 200']);
		expect(started.visibility).toBe('visible');
		expect(Math.round(started.resultsRight)).toBeLessThanOrEqual(Math.round(before.left));
		await expect.poll(() => page.locator(CONTROLS).isVisible()).toBe(false);
		await context.close();
	});

	it('asking for less motion: no slide; the drawer hidden at once and shown at once', async () => {
		const { context, page } = await session.open({ width: 1600, reducedMotion: 'reduce' });
		expect(await page.locator(CONTROLS).evaluate(durations)).toBe('0s, 0s, 0s | 0s, 0s, 0s');
		await page.locator(CLOSE).click();
		// No waiting: hidden, and its column let go, in the same frame.
		expect(await page.locator(CONTROLS).isVisible()).toBe(false);
		expect(await page.locator('.tt-frame').evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').at(-1))).toBe('0px');
		await page.locator(OPEN).click();
		expect(await page.locator(CONTROLS).isVisible()).toBe(true);
		expect(await page.locator(CONTROLS).evaluate((el) => getComputedStyle(el).transform)).toBe('none');
		await context.close();
	});

	it('asked for nothing but the file, and nothing went wrong', () => {
		expect(session.requests.filter((url) => !url.startsWith(session.fileUrl))).toEqual([]);
		expect(session.errors).toEqual([]);
	});
});
