import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Page } from 'playwright';
import { FACTS } from '$lib/trial-trail/mortgage-vs-super/screen/facts.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { offlineSession, RESULTS, typeFirstExample, type OfflineSession } from '../lib/offline-page.js';

/**
 * Step 20 of the simple version (the owner, 2026-11-28): "Rules for 2026-27, last checked [date]."
 * stays on the results, in bold, in "The rules, and when they were checked". No second line: the
 * sentence the rules section's intro already had is set in bold, words unchanged, on screen and on
 * paper. The same line at the foot of "How this calculator works" is then not on the results at all:
 * not on screen (How is in the walk now), and not on paper, where it repeated the bold sentence on the
 * same page. In the walk, How keeps it.
 */
const CHECKED = `Rules for ${FACTS.rulesYear}, last checked ${FACTS.rulesChecked}.`;

let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

const flat = (text: string) => text.replace(/\s+/g, ' ').trim();

/** The rules intro's bold part, and every shown line in the results column that says the sentence. */
const seen = (page: Page) =>
	page.evaluate((results) => {
		const column = document.querySelector(results)!;
		const intro = column.querySelector('[data-block="rules"] h2 + p')!;
		const strong = intro.querySelector('strong');
		const flatText = (el: Element) => (el.textContent ?? '').replace(/\s+/g, ' ').trim();
		const lines = [...column.querySelectorAll('p')].filter((p) => p.getClientRects().length > 0);
		return {
			intro: flatText(intro),
			strong: strong ? flatText(strong) : null,
			weight: strong ? Number(getComputedStyle(strong).fontWeight) : 0,
			visible: strong !== null && strong.getClientRects().length > 0,
			lines: lines.map(flatText)
		};
	}, RESULTS);

describe('The rules section: the "last checked" sentence in bold', () => {
	it('on screen, with results: the intro as before, its second sentence bold, and no other line says it', async () => {
		const { context, page } = await session.open({ width: 1280, height: 800 });
		await typeFirstExample(page, TEXT.extraForm.toYear.link);
		const now = await seen(page);
		expect(now.intro).toBe(flat(TEXT.statements.rules.intro(FACTS)));
		expect(now.strong).toBe(CHECKED);
		expect(now.weight).toBeGreaterThanOrEqual(700);
		expect(now.visible).toBe(true);
		// Only the intro says it in the results column.
		expect(now.lines.filter((line) => line.includes(CHECKED))).toEqual([now.intro]);
		await context.close();
	});

	it('on paper: the intro bold the same way, and How prints no line of its own repeating it', async () => {
		const { context, page } = await session.open({ width: 1280, height: 800 });
		await typeFirstExample(page, TEXT.extraForm.toYear.link);
		await page.emulateMedia({ media: 'print' });
		const now = await seen(page);
		expect(now.strong).toBe(CHECKED);
		expect(now.weight).toBeGreaterThanOrEqual(700);
		expect(now.visible).toBe(true);
		// How is printed (its heading is there), but not its foot line.
		expect(now.lines.some((line) => line === TEXT.how.intro)).toBe(true);
		expect(now.lines.filter((line) => line.includes(CHECKED))).toEqual([now.intro]);
		await context.close();
	});

	it('in the walk, How keeps its line', async () => {
		const { context, page } = await session.open({ width: 1280, height: 800, view: 'intro' });
		await page.getByRole('button', { name: TEXT.walk.button, exact: true }).click();
		const walk = page.locator('.tt-drawer.tt-explainer');
		await walk.waitFor();
		const line = walk.locator('[data-block="how"] p').last();
		expect(flat((await line.textContent()) ?? '')).toBe(CHECKED);
		expect(await line.isVisible()).toBe(true);
		await context.close();
	});
});

describe('Around it', () => {
	it('asked for nothing but the file, and nothing went wrong', () => {
		expect(session.requests.every((url) => url.startsWith('file:'))).toBe(true);
		expect(session.errors).toEqual([]);
	});
});
