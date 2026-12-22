import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Page } from 'playwright';
import { exampleRuns } from '$lib/trial-trail/mortgage-vs-super/screen/example-charts.js';
import { walkSteps } from '$lib/trial-trail/mortgage-vs-super/screen/explainer.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { offlineSession, refusedOn, type OfflineSession } from '../lib/offline-page.js';

/**
 * The walk as one scroll, in the offline file (step 13 of the simple version, the owner, 2026-11-23
 * and 24): in each tab, each box sits just above the part it explains, nothing between them, and the
 * whole result follows in the calculator's order. The boxes are filled with no border,
 * #f6f1e8 on white, and a fill of their own in dark. The title, Close and the tabs stay at the top
 * while only the result scrolls; it opens at the top, a newly chosen tab starts at its top, and it
 * opens again on the tab it was left on, at its top. On a 390 phone the whole chart can be brought
 * between the pinned top and the window's foot. No style attribute, nothing refused, nothing
 * `position: fixed` but the drawer itself.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

const words = TEXT.walk;

async function openWalk(page: Page) {
	await page.getByRole('button', { name: words.button, exact: true }).click();
	const walk = page.locator('.tt-drawer.tt-explainer');
	await walk.waitFor();
	return walk;
}

/** Each box and the element just after it: their tops and bottoms, in the drawer's scroll. */
const boxesAndParts = (page: Page) =>
	page.evaluate(() =>
		[...document.querySelectorAll('.tt-explainer [data-note]')].map((note) => {
			const next = note.nextElementSibling!;
			const box = note.getBoundingClientRect();
			const part = next.getBoundingClientRect();
			return {
				step: note.getAttribute('data-note')!,
				part: next.getAttribute('data-line') ?? next.getAttribute('data-block') ?? next.getAttribute('data-chart') ?? next.tagName.toLowerCase(),
				gap: Math.round(part.top - box.bottom),
				border: getComputedStyle(note).borderTopWidth + ' ' + getComputedStyle(note).borderLeftWidth,
				shadow: getComputedStyle(note).boxShadow,
				radius: getComputedStyle(note).borderTopLeftRadius
			};
		})
	);

const fills = (page: Page) =>
	page.evaluate(() => {
		const canvas = document.createElement('canvas');
		canvas.width = canvas.height = 1;
		const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
		const rgb = (colour: string) => {
			ctx.clearRect(0, 0, 1, 1);
			ctx.fillStyle = '#000';
			ctx.fillStyle = colour;
			ctx.fillRect(0, 0, 1, 1);
			return [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3);
		};
		const note = document.querySelector('.tt-explainer [data-note]')!;
		return { box: rgb(getComputedStyle(note).backgroundColor), page: rgb(getComputedStyle(document.querySelector('.tt-explainer')!).backgroundColor) };
	});

const scrollTop = (page: Page) => page.locator('.tt-explainer .tt-drawer-body').evaluate((el) => el.scrollTop);

describe('The walk is one scroll, in the offline file', () => {
	it('in every tab each box is just above its part, the parts in the results order', async () => {
		const { context, page } = await session.open({ width: 1280, height: 800, view: 'intro' });
		const walk = await openWalk(page);
		for (let n = 1; n <= 5; n++) {
			await walk.getByRole('tab', { name: words.tab(n), exact: true }).click();
			const seen = await boxesAndParts(page);
			// Step 20 of the simple version (the owner, 2026-11-28): Example 1 ends with one more box, just
			// above "How this calculator works" (`data-block="how"`); the other tabs are as they were.
			const howBox = n === 1 ? ['how'] : [];
			expect(seen.map((s) => s.step), `example ${n}`).toEqual([...walkSteps(exampleRuns()[n - 1].outcome), ...howBox]);
			// Example 5 has two parts more, the cushion trail's lines and paying off its loan.
			const [cushionLines, cushionPart] = n === 5 ? [['chart-words'], ['h3']] : [[], []];
			expect(seen.map((s) => s.part), `example ${n}`).toEqual(['scenario', 'simple', 'chart-words', ...cushionLines, 'chart-words', 'todays-dollars', 'h3', ...cushionPart, 'h3', 'h3', ...howBox]);
			for (const s of seen) {
				// The part starts 0.75rem (12 px) under its box: nothing between them.
				expect(s.gap, `example ${n}, ${s.step}`).toBe(12);
				expect(s.border, `example ${n}, ${s.step}`).toBe('0px 0px');
				expect(s.shadow).toBe('none');
				expect(s.radius).toBe('12px');
			}
			// The pay and About blocks' own words under their boxes.
			expect(await walk.locator('[data-note="pay"] + h3').textContent()).toBe(TEXT.results.pay.heading);
			expect(await walk.locator('[data-note="about"] + h3').textContent()).toBe(TEXT.results.about);
		}
		// Inside the drawer: while it is open bits-ui locks the page's scroll by a style on <body>.
		expect(await page.locator('.tt-explainer [style]').count()).toBe(0);
		expect(await refusedOn(page)).toEqual([]);
		await context.close();
	});

	it('the top stays while the result scrolls; a newly chosen tab and a new opening start at the top', async () => {
		const { context, page } = await session.open({ width: 1280, height: 800, view: 'intro' });
		let walk = await openWalk(page);
		expect(await scrollTop(page)).toBe(0);
		const tabsTop = await walk.getByRole('tablist').evaluate((el) => el.getBoundingClientRect().top);
		await walk.locator('.tt-drawer-body').evaluate((el) => (el.scrollTop = 1200));
		expect(await scrollTop(page)).toBe(1200);
		expect(await walk.getByRole('tablist').evaluate((el) => el.getBoundingClientRect().top)).toBe(tabsTop);
		await walk.getByRole('tab', { name: words.tab(3), exact: true }).click();
		expect(await scrollTop(page)).toBe(0);
		await walk.locator('.tt-drawer-body').evaluate((el) => (el.scrollTop = 600));
		await page.keyboard.press('Escape');
		await walk.waitFor({ state: 'detached' });
		walk = await openWalk(page);
		expect(await walk.getByRole('tab', { name: words.tab(3), exact: true }).getAttribute('aria-selected')).toBe('true');
		expect(await scrollTop(page)).toBe(0);
		// Nothing in the drawer is fixed to the window but the drawer itself.
		const fixed = await page.evaluate(() => [...document.querySelectorAll('.tt-explainer *')].filter((el) => getComputedStyle(el).position === 'fixed').length);
		expect(fixed).toBe(0);
		await context.close();
	});

	it("the boxes' fill: #f6f1e8 in light, a fill of their own in dark", async () => {
		for (const colorScheme of ['light', 'dark'] as const) {
			const { context, page } = await session.open({ width: 1280, height: 800, view: 'intro', colorScheme });
			await openWalk(page);
			const { box, page: behind } = await fills(page);
			expect(box, colorScheme).not.toEqual(behind);
			if (colorScheme === 'light') {
				const sand = [0xf6, 0xf1, 0xe8];
				box.forEach((channel, k) => expect(Math.abs(channel - sand[k]), `light, channel ${k}`).toBeLessThanOrEqual(2));
			}
			await context.close();
		}
	});

	it('on a 390 phone the whole chart can be brought between the pinned top and the foot', async () => {
		const { context, page } = await session.open({ width: 390, height: 844, view: 'intro' });
		const walk = await openWalk(page);
		const chart = walk.locator('.tt-simple');
		const headAt = () => page.evaluate(() => Math.round(document.querySelector('.tt-explainer .tt-drawer-head')!.getBoundingClientRect().top));
		const headBefore = await headAt();
		await chart.evaluate((el) => el.scrollIntoView({ block: 'center' }));
		expect(await scrollTop(page)).toBeGreaterThan(0);
		const { under, top, bottom, closeHit } = await page.evaluate(() => {
			const pinned = document.querySelector('.tt-explainer .tt-drawer-top')!.getBoundingClientRect();
			const box = document.querySelector('.tt-explainer .tt-simple')!.getBoundingClientRect();
			const close = document.querySelector('.tt-explainer .tt-drawer-close')!;
			const at = close.getBoundingClientRect();
			const hit = document.elementFromPoint(at.left + at.width / 2, at.top + at.height / 2);
			return {
				under: pinned.bottom,
				top: box.top,
				bottom: box.bottom,
				closeHit: hit === close || close.contains(hit)
			};
		});
		// The whole chart, a chart's height and not a strip, between the pinned top and the foot.
		expect(bottom - top).toBeGreaterThan(200);
		expect(top).toBeGreaterThanOrEqual(under);
		expect(bottom).toBeLessThanOrEqual(844);
		// The top stayed where it was while the result scrolled: the head did not move, Close still pressable.
		expect(under).toBeGreaterThan(0);
		expect(await headAt()).toBe(headBefore);
		expect(closeHit).toBe(true);
		expect(await refusedOn(page)).toEqual([]);
		// The tabs stay in one row at the top.
		const tops = await walk.getByRole('tab').evaluateAll((tabs) => tabs.map((t) => Math.round(t.getBoundingClientRect().top)));
		expect(new Set(tops).size).toBe(1);
		expect(tops[0]).toBeLessThan(under);
		await context.close();
	});
});

describe('Around it', () => {
	it('asked for nothing but the file, and nothing went wrong', () => {
		expect(session.requests.every((url) => url.startsWith('file:'))).toBe(true);
		expect(session.errors).toEqual([]);
	});
});
