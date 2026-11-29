import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Page } from 'playwright';
import { simpleChartHeight } from '$lib/trial-trail/mortgage-vs-super/screen/chart-models.js';
import { HELD_CHART_RATIO, heldChartHeight } from '$lib/trial-trail/mortgage-vs-super/screen/hold.js';
import { PAPER_WIDTH } from '$lib/trial-trail/mortgage-vs-super/screen/paper.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { CLOSE, OPEN, offlineSession, openDrawer, refusedOn, styledOn, typeFirstExample, type OfflineSession } from '../lib/offline-page.js';

/**
 * The chart fills the blank under the held part (step 15 of the simple version, the owner,
 * 2026-11-25). In one column (step 12: any window where step 14's two columns do not fit), while the
 * chart, its point lines and the today's-dollars line are all held beside the open drawer, the chart
 * is drawn taller so the held part fills the window, less one spare line of the point lines: never
 * shorter than its own height for its width (F100), never taller than 4/5 of its width.
 *
 * - It is set from the window's size, never the scroll: the same at the top, part way down and at the
 *   lowest field, and the hold does not change while it is.
 * - It is worked out afresh only when the window's size, the drawer or the hold changes. Dragging a
 *   field leaves it as it is, even when a point line wraps onto one more line or one fewer (the
 *   owner): checked by dragging the extra amount at 1,100 x 1,000, where its lines are one line
 *   taller at $10,000 than at $500.
 * - Anywhere else it is its own height: only the chart held (a short window), the drawer closed, two
 *   columns (step 14), a phone, paper.
 *
 * The offline file has no header. Checked with the first example typed in.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

/** The hold, the chart's drawing and the held part as the window shows them now. */
const reading = (page: Page) =>
	page.evaluate(() => {
		const frame = document.querySelector('.tt-frame')!.classList;
		const mode = frame.contains('tt-whole') ? 'two-columns' : frame.contains('tt-hold-all') ? 'all' : frame.contains('tt-hold-chart') ? 'chart' : 'none';
		const svg = document.querySelector('[data-block="chart"] [data-chart="simple"] svg[viewBox]')!;
		const held = document.querySelector('[data-column="results"] [data-held]')!.getBoundingClientRect();
		const lines = document.querySelector('[data-column="results"] [data-hold-lines]')!;
		const line = lines.querySelector('li');
		return {
			mode,
			chart: Number(svg.getAttribute('height')),
			width: Number(svg.getAttribute('width')),
			heldTop: held.top,
			heldBottom: held.bottom,
			heldHeight: held.height,
			lines: lines.getBoundingClientRect().height,
			lineHeight: line ? parseFloat(getComputedStyle(line).lineHeight) : 0,
			window: innerHeight
		};
	});

/** Readings 200 ms apart until two in a row are the same (the chart redraws once its width is known). */
async function settled(page: Page) {
	let last = await reading(page);
	for (let same = 0; same < 2; ) {
		await page.waitForTimeout(200);
		const now = await reading(page);
		same = JSON.stringify(now) === JSON.stringify(last) ? same + 1 : 0;
		last = now;
	}
	return last;
}

/** The height the rule gives for the page as it is: what the window leaves after the rest of the held part and one line. */
const expected = (r: Awaited<ReturnType<typeof reading>>) => heldChartHeight({ window: r.window, header: 0, around: r.heldHeight - r.chart, reserve: r.lineHeight, width: r.width });

async function atLowestField(page: Page) {
	await page.locator('[data-field="retirementAge"]').evaluate((el) => el.scrollIntoView({ block: 'end' }));
	await page.waitForTimeout(300);
}

describe('Filling the window', () => {
	for (const [width, height] of [
		[1280, 800],
		[1600, 900],
		[1920, 1080],
		[1920, 1200],
		[2079, 1300]
	]) {
		it(`at ${width} x ${height}: all of it held, the chart as the rule gives, at most one line left under it, the same wherever the page is scrolled`, async () => {
			const { context, page } = await session.open({ width, height });
			await typeFirstExample(page, TEXT.extraForm.toYear.link);
			await page.evaluate(() => window.scrollTo(0, 0));
			const top = await settled(page);
			expect(top.mode).toBe('all');
			expect(top.chart).toBe(expected(top));
			expect(top.chart).toBeGreaterThan(simpleChartHeight(top.width));

			await page.evaluate(() => window.scrollTo(0, 300));
			const part = await settled(page);
			await atLowestField(page);
			const low = await settled(page);
			for (const r of [part, low]) {
				expect(r.mode).toBe('all');
				expect(r.chart).toBe(top.chart);
			}
			// Held at the lowest field: the held part's top at the window's top, and under its foot at most
			// the spare line (or more where the 4/5 cap stops it).
			expect(low.heldTop).toBeCloseTo(0, 0);
			const blank = low.window - low.heldBottom;
			expect(blank).toBeGreaterThanOrEqual(-0.5);
			if (low.chart === Math.floor(low.width * HELD_CHART_RATIO)) expect(blank).toBeGreaterThan(low.lineHeight);
			else expect(blank).toBeLessThanOrEqual(low.lineHeight + 0.5);

			// It does not flip: the same over a second of readings.
			for (let k = 0; k < 5; k++) {
				await page.waitForTimeout(200);
				const r = await reading(page);
				expect(r.mode).toBe('all');
				expect(r.chart).toBe(top.chart);
			}
			expect(await styledOn(page)).toEqual([]);
			expect(await refusedOn(page)).toEqual([]);
			await context.close();
		});
	}

	it('a tall, narrow window: no taller than 4/5 of the chart\'s width (1,280 x 1,400: 636)', async () => {
		const { context, page } = await session.open({ width: 1280, height: 1400 });
		await typeFirstExample(page, TEXT.extraForm.toYear.link);
		const r = await settled(page);
		expect(r.mode).toBe('all');
		expect(r.width).toBe(796);
		expect(r.chart).toBe(636);
		expect(r.chart).toBe(expected(r));
		await context.close();
	});
});

describe('Kept while a field is dragged', () => {
	it('at 1,100 x 1,000, dragging the extra amount down and back: a point line wraps onto one line fewer and back, and the chart\'s height never moves', async () => {
		const { context, page } = await session.open({ width: 1100, height: 1000 });
		await typeFirstExample(page, TEXT.extraForm.toYear.link);
		const start = await settled(page);
		expect(start.mode).toBe('all');
		const thumb = page.locator('[data-field="extraPerYear"] [role="slider"]').first();
		await thumb.evaluate((el) => el.scrollIntoView({ block: 'center' }));
		await page.waitForTimeout(300);
		const box = (await thumb.boundingBox())!;
		const y = box.y + box.height / 2;
		const x = box.x + box.width / 2;
		const value = () => page.locator('#tt-extraPerYear-box').inputValue();
		const seenLines = new Set<number>();
		await page.mouse.move(x, y);
		await page.mouse.down();
		// Down by 3 px steps to just short of the slider's left end ($0, where there is no point at
		// all), then back to where it started.
		const steps = [...Array.from({ length: 28 }, (_, k) => -3 * (k + 1)), ...Array.from({ length: 28 }, (_, k) => -84 + 3 * (k + 1))];
		for (const dx of steps) {
			await page.mouse.move(x + dx, y);
			await page.waitForTimeout(60);
			const r = await reading(page);
			seenLines.add(Math.round(r.lines));
			expect(r.mode, `at ${await value()}`).toBe('all');
			expect(r.chart, `at ${await value()}`).toBe(start.chart);
			expect(await value()).not.toBe('0');
		}
		await page.mouse.up();
		await page.waitForTimeout(400);
		expect((await reading(page)).chart).toBe(start.chart);
		// The drag did make a point line wrap differently: the lines took more than one height.
		expect(seenLines.size).toBeGreaterThan(1);
		expect(Math.max(...seenLines) - Math.min(...seenLines)).toBeLessThanOrEqual(start.lineHeight + 0.5);
		await context.close();
	});
});

describe('Worked out afresh', () => {
	it('a new window size, and the drawer closed and opened: closed, its own height; open again, the rule\'s', async () => {
		const { context, page } = await session.open({ width: 1600, height: 900 });
		await typeFirstExample(page, TEXT.extraForm.toYear.link);
		const before = await settled(page);
		expect(before.chart).toBe(expected(before));
		await page.setViewportSize({ width: 1920, height: 1080 });
		const resized = await settled(page);
		expect(resized.chart).toBe(expected(resized));
		expect(resized.chart).not.toBe(before.chart);

		await page.locator(CLOSE).click();
		await page.waitForFunction(() => (document.querySelector('[data-column="controls"]')?.getAnimations().length ?? 0) === 0);
		const closed = await settled(page);
		expect(closed.mode).toBe('none');
		expect(closed.chart).toBe(simpleChartHeight(closed.width));

		await page.locator(OPEN).click();
		await openDrawer(page);
		const open = await settled(page);
		expect(open.mode).toBe('all');
		expect(open.chart).toBe(expected(open));
		await context.close();
	});
});

describe('Its own height everywhere else', () => {
	it('a short window, the chart held alone: its own height', async () => {
		const { context, page } = await session.open({ width: 1280, height: 600 });
		await typeFirstExample(page, TEXT.extraForm.toYear.link);
		const r = await settled(page);
		expect(r.mode).toBe('chart');
		expect(r.chart).toBe(simpleChartHeight(r.width));
		await context.close();
	});

	it('two columns (step 14, 2,540 x 1,275): its own height', async () => {
		const { context, page } = await session.open({ width: 2540, height: 1275 });
		await typeFirstExample(page, TEXT.extraForm.toYear.link);
		const r = await settled(page);
		expect(r.mode).toBe('two-columns');
		expect(r.chart).toBe(simpleChartHeight(r.width));
		await context.close();
	});

	it('a phone, 390 wide: its own height', async () => {
		const { context, page } = await session.open({ width: 390, height: 844 });
		await typeFirstExample(page, TEXT.extraForm.toYear.link);
		const r = await settled(page);
		expect(r.mode).toBe('none');
		expect(r.chart).toBe(simpleChartHeight(r.width));
		await context.close();
	});

	it('on paper: the paper width\'s height', async () => {
		const { context, page } = await session.open({ width: 1920, height: 1080 });
		await typeFirstExample(page, TEXT.extraForm.toYear.link);
		expect((await settled(page)).mode).toBe('all');
		await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
		await page.emulateMedia({ media: 'print' });
		await page.waitForTimeout(400);
		const r = await reading(page);
		expect(r.width).toBe(PAPER_WIDTH);
		expect(r.chart).toBe(simpleChartHeight(PAPER_WIDTH));
		await context.close();
	});

	it('asked for nothing but the file, and nothing went wrong', () => {
		expect(session.requests.filter((url) => !url.startsWith(session.fileUrl))).toEqual([]);
		expect(session.errors).toEqual([]);
	});
});
