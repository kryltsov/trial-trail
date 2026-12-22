import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { BrowserContext, Page } from 'playwright';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { boxOf, CLOSE, CONTROLS, OPEN, offlineSession, refusedOn, RESULTS, styledOn, typeFirstExample, type OfflineSession } from '../lib/offline-page.js';

/**
 * The drawer in two columns (step 14 of the simple version, the owner, 2026-11-25). On a tall window
 * step 12 left a blank beside the drawer: the held part's track, about 400 px of white under the
 * chart and its lines. Now, when the window is big enough, "Your own figures" and "Assumptions" sit
 * side by side, each as wide as the one-column drawer, so the whole drawer fits the window; it is
 * held whole (sticky at the window's top, the offline file having no header), the results scroll as
 * on a closed drawer's page, and nothing in them is held: no track, no blank.
 *
 * Checked in the offline file with the first example typed in, at 2540 x 1275 (the owner's window),
 * 2540 x 1400, 2400 x 1300 and 2560 x 1440:
 * - the two halves side by side, "Your own figures" on the left, their tops level;
 * - each half the same height and width as in the one-column drawer at the same window width, so the
 *   measure is the same in either layout and cannot flip between them;
 * - the drawer wholly in the window, scrolled far down, with no scroll of its own; at 2540 x 1275
 *   and 2400 x 1300, too short for the tallest drawer since the offset cushion's field, it moves with
 *   the page instead (`wholeHeld`), its last field in reach;
 * - nothing held in the results, and (where the results are as wide as on a closed drawer's page,
 *   1,100 px, at 2540 and 2560) every block in the results at the same place as with the drawer closed;
 * - whether it is two columns is decided by the window alone (step 18c, the owner, 2026-11-26; step 14
 *   measured the drawer's height instead): with 75rem below the window's top (1,200 px, the offline file
 *   having no header) two columns, 1 px less and it is step 12's one column with the result held; too
 *   narrow for 46rem of results beside it, one column too;
 * - a form switch that makes the drawer taller or shorter never changes the layout (step 18c; step 14
 *   switched it), the focus in the clear;
 * - Tab goes through all of "Your own figures" before "Assumptions";
 * - closing far down keeps the place (in two columns until it has slid out); opening far down leaves
 *   the page where it is, the drawer at the window's top (moving with the page, the drawer is closed
 *   from as far down as its "Close" is in view, and opening it moves the page to its top);
 * - the empty page is in two columns too; on paper the halves are one after the other;
 * - no style attribute, nothing refused, no request.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

const frameHas = (page: Page, name: string) => page.locator('.tt-frame').evaluate((el, name) => el.classList.contains(name), name);
const whole = (page: Page) => frameHas(page, 'tt-whole');
const settled = (page: Page) => page.waitForFunction((controls) => (document.querySelector(controls)?.getAnimations().length ?? 0) === 0, CONTROLS);
/** Two frames, so the calculator's own corrections (one frame after a change) have run. */
const frames = (page: Page) => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));

/** The two halves as laid out now: each one's box. */
const halves = (page: Page) =>
	page.locator(CONTROLS).evaluate((drawer) =>
		[...drawer.querySelectorAll(':scope > section')].map((section) => {
			const r = section.getBoundingClientRect();
			return { id: section.getAttribute('aria-labelledby'), top: r.top, bottom: r.bottom, left: r.left, right: r.right, width: r.width, height: r.height };
		})
	);

/** The height the drawer needs: its taller half and its foot. */
const needed = (page: Page) =>
	page.locator(CONTROLS).evaluate((drawer) => {
		const heights = [...drawer.querySelectorAll(':scope > section')].map((section) => section.getBoundingClientRect().height);
		return Math.max(...heights) + parseFloat(getComputedStyle(drawer).paddingBottom);
	});

/**
 * Where each block of the results is, measured from the "Results" heading (with the drawer closed,
 * "Your figures" sits above it in the column).
 */
const resultsLayout = (page: Page) =>
	page.locator(RESULTS).evaluate((column) => {
		const top = column.querySelector('#tt-results-heading')!.getBoundingClientRect().top;
		return [...column.querySelectorAll('h2, h3, p, li, svg[viewBox]')]
			.filter((el) => el.getClientRects().length > 0)
			.map((el) => Math.round(el.getBoundingClientRect().top - top));
	});

for (const { width, height, sameResults, held } of [
	{ width: 2540, height: 1275, sameResults: true, held: false },
	{ width: 2540, height: 1400, sameResults: true, held: true },
	{ width: 2400, height: 1300, sameResults: false, held: false },
	{ width: 2560, height: 1440, sameResults: true, held: true }
]) {
	describe(`At ${width} x ${height}`, () => {
		let context: BrowserContext;
		let page: Page;

		beforeAll(async () => {
			({ context, page } = await session.open({ width, height }));
			await typeFirstExample(page, TEXT.extraForm.toYear.link);
			await page.evaluate(() => window.scrollTo(0, 0));
			await page.waitForFunction(() => document.querySelector('.tt-frame')?.classList.contains('tt-whole'), undefined, { timeout: 10_000 });
		}, 120_000);

		afterAll(async () => {
			await context?.close();
		});

		it('two columns: "Your own figures" on the left, "Assumptions" on the right, their tops level', async () => {
			const [yours, assumptions] = await halves(page);
			expect(yours.id).toBe('tt-yours-heading');
			expect(assumptions.id).toBe('tt-assumptions-heading-fields');
			expect(yours.right).toBeLessThanOrEqual(assumptions.left);
			expect(assumptions.top).toBeCloseTo(yours.top, 0);
			// The headings' bands are level too, and "Close" is at the drawer's top right, over the second.
			const close = await boxOf(page, CLOSE);
			const band = await boxOf(page, '#tt-assumptions-heading-fields');
			expect(close.left).toBeGreaterThan(band.left);
			expect(close.top).toBeGreaterThanOrEqual(band.top - 0.5);
			expect(close.bottom).toBeLessThanOrEqual(band.bottom + 0.5);
		});

		it('each half as tall and as wide as in one column at this window width (the right 1 px wider), so the measure cannot flip', async () => {
			const two = await halves(page);
			// A window too short for two columns: the same width, the drawer in one column.
			await page.setViewportSize({ width, height: 900 });
			await expect.poll(() => whole(page), { timeout: 10_000 }).toBe(false);
			await frames(page);
			const one = await halves(page);
			expect(two[0].height).toBeCloseTo(one[0].height, 1);
			expect(two[1].height).toBeLessThanOrEqual(one[1].height + 0.05);
			expect(two[0].width).toBeCloseTo(one[0].width, 1);
			expect(two[1].width).toBeCloseTo(one[1].width + 1, 1);
			await page.setViewportSize({ width, height });
			await expect.poll(() => whole(page), { timeout: 10_000 }).toBe(true);
		});

		if (!held) it('a window too short for the tallest drawer: moves with the page, with no scroll of its own, its last field in reach', async () => {
			expect(await frameHas(page, 'tt-whole-loose')).toBe(true);
			const own = await page.locator(CONTROLS).evaluate((el) => ({ position: getComputedStyle(el).position, display: getComputedStyle(el).display, scrolls: el.scrollHeight > el.clientHeight + 1 }));
			expect(own.position).not.toBe('sticky');
			expect(own).toMatchObject({ display: 'grid', scrolls: false });
			await page.locator('#tt-cushion-box').evaluate((el) => el.scrollIntoView({ block: 'end' }));
			await frames(page);
			const last = await boxOf(page, '#tt-cushion-box');
			expect(last.top).toBeGreaterThanOrEqual(0);
			expect(last.bottom).toBeLessThanOrEqual(height + 0.5);
			await page.evaluate(() => window.scrollTo(0, 0));
		});

		if (held) it('held whole: wholly in the window scrolled far down, sticky at its top, with no scroll of its own', async () => {
			for (const y of [3000, 6000]) {
				await page.evaluate((y) => window.scrollTo(0, y), y);
				await frames(page);
				const drawer = await boxOf(page, CONTROLS);
				expect(drawer.top, `scrolled ${y}`).toBeCloseTo(0, 0);
				expect(drawer.bottom, `scrolled ${y}`).toBeLessThanOrEqual(height + 0.5);
			}
			const own = await page.locator(CONTROLS).evaluate((el) => ({ position: getComputedStyle(el).position, display: getComputedStyle(el).display, scrolls: el.scrollHeight > el.clientHeight + 1 }));
			expect(own).toEqual({ position: 'sticky', display: 'grid', scrolls: false });
			await page.evaluate(() => window.scrollTo(0, 0));
		});

		it('nothing in the results is held: no held part, no shadow, no row kept for one', async () => {
			expect(await frameHas(page, 'tt-hold-all')).toBe(false);
			expect(await frameHas(page, 'tt-hold-chart')).toBe(false);
			expect(await frameHas(page, 'tt-is-held')).toBe(false);
			await page.evaluate(() => window.scrollTo(0, 1500));
			await frames(page);
			expect(await page.locator(`${RESULTS} [data-held]`).evaluate((el) => getComputedStyle(el).position)).toBe('static');
			expect(await page.locator('.tt-frame').evaluate((el) => getComputedStyle(el).gridTemplateAreas)).not.toContain('room');
			await page.evaluate(() => window.scrollTo(0, 0));
		});

		it('closing far down keeps the place, in two columns until it has slid out; opening far down leaves the page where it is', async () => {
			const before = sameResults ? await resultsLayout(page) : [];
			// A drawer moving with the page has its "Close" in view only while the drawer is; 1,250 is past the chart.
			await page.evaluate((y) => window.scrollTo(0, y), held ? 3000 : 1250);
			await frames(page);
			const anchor = await page.evaluate((results) => {
				const el = [...document.querySelectorAll(`${results} :is(h2, h3, p, li)`)].find((el) => el.getBoundingClientRect().bottom > 1)!;
				el.setAttribute('data-test-anchor', '');
				return el.getBoundingClientRect().top;
			}, RESULTS);
			await page.locator(CLOSE).click();
			expect(await whole(page)).toBe(true);
			expect(await page.locator(CONTROLS).evaluate((el) => getComputedStyle(el).display)).toBe('grid');
			await settled(page);
			await expect.poll(() => page.locator(CONTROLS).isVisible()).toBe(false);
			await page.waitForTimeout(400);
			expect((await boxOf(page, '[data-test-anchor]')).top).toBeCloseTo(anchor, 0);
			// No blank: with the drawer closed every block of the results is where it was beside the open
			// drawer (where the results are 1,100 px wide either way).
			if (sameResults) {
				await page.evaluate(() => window.scrollTo(0, 0));
				await frames(page);
				expect(await resultsLayout(page)).toEqual(before);
				await page.evaluate(() => window.scrollTo(0, 3000));
				await frames(page);
			}
			const scrolled = await page.evaluate(() => window.scrollY);
			await page.locator(OPEN).click();
			await settled(page);
			await frames(page);
			expect(await whole(page)).toBe(true);
			if (held) expect(await page.evaluate(() => window.scrollY)).toBe(scrolled);
			expect((await boxOf(page, CONTROLS)).top).toBeCloseTo(0, 0);
			expect(await page.evaluate(() => document.activeElement?.getAttribute('data-block'))).toBe('drawer-close');
			await page.evaluate(() => window.scrollTo(0, 0));
		});

		it('by the window: 75rem (1,200 px) tall, two columns; 1 px less, step 12\'s one column with the result held; too narrow for 46rem of results, one column', async () => {
			await page.setViewportSize({ width, height: 1200 });
			await expect.poll(() => whole(page), { timeout: 10_000 }).toBe(true);
			// At the edge there is no room for the tallest drawer, so it moves with the page.
			expect(await frameHas(page, 'tt-whole-loose')).toBe(true);
			expect(await page.locator(CONTROLS).evaluate((el) => getComputedStyle(el).position)).not.toBe('sticky');
			await page.setViewportSize({ width, height: 1199 });
			await expect.poll(() => whole(page), { timeout: 10_000 }).toBe(false);
			await expect.poll(() => frameHas(page, 'tt-hold-all'), { timeout: 10_000 }).toBe(true);
			expect(await page.locator(CONTROLS).evaluate((el) => getComputedStyle(el).position)).not.toBe('sticky');
			// 2,000 wide: a two-column drawer would leave the results under 46rem.
			await page.setViewportSize({ width: 2000, height: 1440 });
			await expect.poll(() => whole(page), { timeout: 10_000 }).toBe(false);
			await page.setViewportSize({ width, height });
			await expect.poll(() => whole(page), { timeout: 10_000 }).toBe(true);
		});

		it('a form switch that changes the drawer\'s height never changes the layout, the focus in the clear', async () => {
			// Every change of the frame's layout classes, however brief, from here on.
			await page.locator('.tt-frame').evaluate((frame) => {
				const names = ['tt-whole', 'tt-whole-loose', 'tt-hold-all', 'tt-hold-chart'];
				const layout = () => names.filter((name) => frame.classList.contains(name)).join(' ');
				const seen: string[] = [];
				(window as unknown as { __ttSwitches: string[] }).__ttSwitches = seen;
				let last = layout();
				new MutationObserver(() => {
					const now = layout();
					if (now !== last) seen.push(`${last} -> ${now}`);
					last = now;
				}).observe(frame, { attributes: true, attributeFilter: ['class'] });
			});
			expect(await whole(page)).toBe(true);
			const tall = await needed(page);
			await page.getByRole('button', { name: TEXT.payForm.toSalary.link, exact: true }).click();
			await frames(page);
			const short = await needed(page);
			// The two forms make the drawer different heights; the layout stays the same.
			expect(short).toBeLessThan(tall - 2);
			expect(await whole(page)).toBe(true);
			await page.getByRole('button', { name: TEXT.payForm.toTakeHome.link, exact: true }).click();
			await frames(page);
			expect(await whole(page)).toBe(true);
			const box = await boxOf(page, '#tt-takeHome-box');
			expect(await page.evaluate(() => document.activeElement?.id)).toBe('tt-takeHome-box');
			expect(box.top).toBeGreaterThanOrEqual(0);
			expect(box.bottom).toBeLessThanOrEqual(height + 0.5);
			await page.getByRole('button', { name: TEXT.payForm.toSalary.link, exact: true }).click();
			await frames(page);
			await page.getByRole('button', { name: TEXT.payForm.toTakeHome.link, exact: true }).click();
			await frames(page);
			expect(await page.evaluate(() => (window as unknown as { __ttSwitches: string[] }).__ttSwitches)).toEqual([]);
			expect(await whole(page)).toBe(true);
			// The same in one column (a window 1 px under 75rem): the switch keeps one column, and the
			// focus comes to rest in the clear there too.
			await page.setViewportSize({ width, height: 1199 });
			await expect.poll(() => whole(page), { timeout: 10_000 }).toBe(false);
			await page.getByRole('button', { name: TEXT.payForm.toSalary.link, exact: true }).click();
			await frames(page);
			expect(await whole(page)).toBe(false);
			await page.getByRole('button', { name: TEXT.payForm.toTakeHome.link, exact: true }).click();
			await frames(page);
			expect(await whole(page)).toBe(false);
			const oneColumnBox = await boxOf(page, '#tt-takeHome-box');
			expect(await page.evaluate(() => document.activeElement?.id)).toBe('tt-takeHome-box');
			expect(oneColumnBox.top).toBeGreaterThanOrEqual(0);
			expect(oneColumnBox.bottom).toBeLessThanOrEqual(1199.5);
			await page.setViewportSize({ width, height });
			await expect.poll(() => whole(page), { timeout: 10_000 }).toBe(true);
			await page.evaluate(() => window.scrollTo(0, 0));
		});

		it('Tab goes through all of "Your own figures" before "Assumptions"', async () => {
			await page.locator(CLOSE).focus();
			const order: string[] = [];
			for (let step = 0; step < 120; step++) {
				await page.keyboard.press('Tab');
				const half = await page.evaluate((controls) => {
					const el = document.activeElement;
					if (!el?.closest(controls)) return 'out';
					return el.closest('section')?.getAttribute('aria-labelledby') ?? 'band';
				}, CONTROLS);
				if (half === 'out') break;
				if (order.at(-1) !== half) order.push(half);
			}
			expect(order).toEqual(['tt-yours-heading', 'tt-assumptions-heading-fields']);
		});

		it('on paper: not in two columns, the halves one after the other', async () => {
			await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
			await page.emulateMedia({ media: 'print' });
			await expect.poll(() => whole(page), { timeout: 10_000 }).toBe(false);
			const [yours, assumptions] = await halves(page);
			expect(assumptions.top).toBeGreaterThanOrEqual(yours.bottom);
			expect(await page.locator(CONTROLS).evaluate((el) => getComputedStyle(el).position)).toBe('static');
			await page.emulateMedia({ media: 'screen' });
			await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
			await expect.poll(() => whole(page), { timeout: 10_000 }).toBe(true);
		});

		it('no style attribute, nothing refused', async () => {
			expect(await styledOn(page)).toEqual([]);
			expect(await refusedOn(page)).toEqual([]);
		});
	});
}

describe('The empty page', () => {
	it('at 2540 x 1275, nothing typed in, the drawer is in two columns too', async () => {
		const { context, page } = await session.open({ width: 2540, height: 1275 });
		await expect.poll(() => whole(page), { timeout: 10_000 }).toBe(true);
		const [yours, assumptions] = await halves(page);
		expect(assumptions.top).toBeCloseTo(yours.top, 0);
		expect(yours.right).toBeLessThanOrEqual(assumptions.left);
		expect(await styledOn(page)).toEqual([]);
		await context.close();
	});
});

describe('Around it', () => {
	it('asked for nothing but the file, and nothing went wrong', () => {
		expect(session.requests.filter((url) => !url.startsWith(session.fileUrl))).toEqual([]);
		expect(session.errors).toEqual([]);
	});
});
