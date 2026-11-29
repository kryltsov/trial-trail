import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { BrowserContext, Page } from 'playwright';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { CLOSE, CONTROLS, offlineSession, OPEN, typeFirstExample, type OfflineSession } from '../lib/offline-page.js';

/**
 * Focus is never hidden (WCAG 2.4.11 Focus Not Obscured, the owner, 2026-11-24). Since step 12 of the
 * simple version there is one scroll on a wide screen, and three things sit over what passes under
 * them: the host's header (none in the offline file), the drawer's held band ("Close" and the part's
 * heading) and the held part of the results. Wherever the focus comes to rest it must be wholly in
 * the window below whatever is held over its column, and the browser must find the focused element
 * itself at its centre (nothing laid over it):
 * - Tab from "Close" through every field and button in the drawer and on into the results;
 * - Shift+Tab from the drawer's last back to "Close", then to "Back to the introduction";
 * - each "Still to set" link (eleven with the form empty), with the drawer closed;
 * - the two form switches, which put the focus in the new box.
 * Checked in the offline file at 1280 x 800 and 1600 x 900, and (step 14, the owner, 2026-11-25) at
 * 2540 x 1275, where the drawer is in two columns, held whole, and nothing in the results is held.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

/** Two frames, so the calculator's own correction (one frame after the focus moves) has run. */
const frames = (page: Page) => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));

/** Where the focus is, and what covers its column: the problems found, empty when it is in the clear. */
const focusClear = (page: Page) =>
	page.evaluate(
		({ controls }) => {
			const el = document.activeElement as HTMLElement | null;
			if (!el || el === document.body) return { name: 'nothing', problems: ['no focus'] };
			const name = `${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}${el.getAttribute('data-block') ? `[${el.getAttribute('data-block')}]` : ''} "${(el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 40)}"`;
			const box = el.getBoundingClientRect();
			const problems: string[] = [];
			let clear = 0;
			const drawer = el.closest(controls);
			// "Close" lies over the part headings' band, on a layer of its own: in the drawer, nothing covers it.
			const covers = drawer ? (el.closest('.tt-drawer-top') ? [] : [...drawer.querySelectorAll('.tt-drawer-top, section > h2')]) : [...document.querySelectorAll('[data-column="results"] [data-held], .tt-drawer-open')].filter((cover) => !cover.contains(el) && getComputedStyle(cover).position === 'sticky');
			for (const cover of covers) {
				const span = cover.getBoundingClientRect();
				if (span.top <= 1 && span.bottom > 0 && span.height > 0) clear = Math.max(clear, span.bottom);
			}
			if (box.top < clear - 0.5) problems.push(`top ${Math.round(box.top)} above ${Math.round(clear)}`);
			if (box.bottom > innerHeight + 0.5) problems.push(`foot ${Math.round(box.bottom)} below ${innerHeight}`);
			// The browser finds the element itself at the middle of each of its pieces (a link that wraps
			// is two pieces, with other text between them).
			for (const piece of el.getClientRects()) {
				const hit = document.elementFromPoint(piece.left + piece.width / 2, piece.top + piece.height / 2);
				if (!hit || !(hit === el || el.contains(hit))) problems.push(`covered by ${hit?.tagName.toLowerCase()}.${hit?.className}`);
			}
			return { name, problems };
		},
		{ controls: CONTROLS }
	);

const inDrawer = (page: Page) => page.evaluate((controls) => !!document.activeElement?.closest(controls), CONTROLS);

// `twoColumns`: the drawer is in two columns there (step 14), checked, so the sweep cannot quietly run on one column.
for (const { width, height, twoColumns } of [
	{ width: 1280, height: 800, twoColumns: false },
	{ width: 1600, height: 900, twoColumns: false },
	{ width: 2540, height: 1275, twoColumns: true }
]) {
	describe(`At ${width} x ${height}`, () => {
		let context: BrowserContext;
		let page: Page;

		beforeAll(async () => {
			({ context, page } = await session.open({ width, height }));
			await typeFirstExample(page, TEXT.extraForm.toYear.link);
			if (twoColumns) await page.waitForFunction(() => document.querySelector('.tt-frame')?.classList.contains('tt-whole'), undefined, { timeout: 10_000 });
		}, 120_000);

		afterAll(async () => {
			await context?.close();
		});

		it('Tab from "Close" through the drawer and on into the results: each focused element in the clear', async () => {
			await page.evaluate(() => window.scrollTo(0, 0));
			await page.locator(CLOSE).focus();
			await frames(page);
			const found: string[] = [];
			let inside = 0;
			let after = 0;
			for (let step = 0; step < 120 && after < 6; step++) {
				await page.keyboard.press('Tab');
				await frames(page);
				// Past the calculator's last control the focus leaves it (for the page itself): done.
				if (!(await page.evaluate(() => !!document.activeElement?.closest('.tt-frame')))) break;
				const { name, problems } = await focusClear(page);
				if (problems.length > 0) found.push(`${name}: ${problems.join(', ')}`);
				if (await inDrawer(page)) inside++;
				else after++;
			}
			expect(inside).toBeGreaterThan(20);
			expect(found).toEqual([]);
		});

		it('Shift+Tab from the drawer\'s last back to "Close" and to "Back to the introduction": each in the clear', async () => {
			await page.locator(CONTROLS).evaluate((drawer) => {
				const all = [...drawer.querySelectorAll<HTMLElement>('input:not([type="hidden"]), select, button, a, [tabindex]:not([tabindex="-1"])')].filter((el) => el.getClientRects().length > 0);
				all.at(-1)!.focus();
			});
			await frames(page);
			const found: string[] = [];
			let reached = false;
			for (let step = 0; step < 120; step++) {
				await page.keyboard.press('Shift+Tab');
				await frames(page);
				const { name, problems } = await focusClear(page);
				if (problems.length > 0) found.push(`${name}: ${problems.join(', ')}`);
				if ((await page.evaluate(() => document.activeElement?.getAttribute('data-block'))) === 'back') {
					reached = true;
					break;
				}
			}
			expect(reached).toBe(true);
			expect(found).toEqual([]);
		});

		it('the two form switches put the focus in the new box, in the clear', async () => {
			await page.evaluate(() => window.scrollTo(0, 0));
			for (const link of [TEXT.payForm.toSalary.link, TEXT.extraForm.toSpare.link]) {
				await page.getByRole('button', { name: link, exact: true }).click();
				await frames(page);
				expect(await focusClear(page), link).toEqual(expect.objectContaining({ problems: [] }));
			}
		});
	});

	describe(`At ${width} x ${height}, the form empty`, () => {
		it('each "Still to set" link opens the drawer and puts its field in the clear', async () => {
			const { context, page } = await session.open({ width, height, drawer: 'as-arrived' });
			const links = page.locator('.tt-missing button');
			// One for each figure still to set, and one for how often pay comes.
			const count = await links.count();
			expect(count).toBe(11);
			const found: string[] = [];
			for (let i = 0; i < count; i++) {
				await page.evaluate(() => window.scrollTo(0, 0));
				await links.nth(i).click();
				// Where the focus comes to rest: once the drawer has slid in.
				await page.waitForFunction((controls) => (document.querySelector(controls)?.getAnimations().length ?? 0) === 0, CONTROLS);
				await frames(page);
				expect(await inDrawer(page)).toBe(true);
				expect(await page.locator('.tt-frame').evaluate((el) => el.classList.contains('tt-whole'))).toBe(twoColumns);
				const { name, problems } = await focusClear(page);
				if (problems.length > 0) found.push(`${name}: ${problems.join(', ')}`);
				// Closed again, so the list shows for the next link.
				await page.locator(CLOSE).click();
				await expect.poll(() => page.locator(OPEN).isVisible()).toBe(true);
				await expect.poll(() => page.locator(CONTROLS).isVisible()).toBe(false);
			}
			expect(found).toEqual([]);
			await context.close();
		});
	});
}

describe('Around it', () => {
	it('asked for nothing but the file, and nothing went wrong', () => {
		expect(session.requests.filter((url) => !url.startsWith(session.fileUrl))).toEqual([]);
		expect(session.errors).toEqual([]);
	});
});
