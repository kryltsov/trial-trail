import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Page } from 'playwright';
import { POINT_DOT } from '$lib/trial-trail/mortgage-vs-super/screen/point.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { offlineSession, refusedOn, styledOn, type OfflineSession } from '../lib/offline-page.js';

/**
 * The trail lines on the introduction, the optional third among them, in the offline file (step 16 of the simple version, the
 * owner, 2026-11-25), light and dark: a list whose bullet is the trail's dot, the super trail's blue
 * the offset trail's orange, the same colours as the point lines' A and B bullets under the first
 * example chart, hidden from the accessibility tree; and the cushion trail's plum; the lead bold;
 * 12 px (half a line) after each; the lines alike in every other way (RG 36.24).
 * "Everything else is the same in every trail: ..." follows with no bullet. On paper: the same lines in
 * the same order, the dots in the print colours.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

const LIST = '[data-block="trails"]';

/** Each trail line: its bullet, its text, and the look that must be the same on both lines. */
const linesOf = (page: Page) =>
	page.evaluate((selector) => {
		const list = document.querySelector(selector)!;
		const items = [...list.querySelectorAll(':scope > li')];
		const both = list.nextElementSibling as HTMLElement;
		return {
			items: items.map((li) => {
				const bullet = li.querySelector('.tt-trail-bullet')!;
				const text = li.querySelector('.tt-trail-text')!;
				const lead = text.querySelector('strong')!;
				const look = getComputedStyle(text);
				return {
					trail: li.getAttribute('data-trail'),
					bullet: bullet.textContent,
					bulletHidden: bullet.getAttribute('aria-hidden'),
					bulletColour: getComputedStyle(bullet).color,
					bulletSize: getComputedStyle(bullet).fontSize,
					text: text.textContent,
					lead: lead.textContent,
					leadWeight: getComputedStyle(lead).fontWeight,
					look: `${look.color} ${look.fontSize} ${look.fontWeight} ${look.lineHeight} ${look.fontFamily}`,
					indent: Math.round(text.getBoundingClientRect().left - li.getBoundingClientRect().left),
					left: Math.round(li.getBoundingClientRect().left),
					top: li.getBoundingClientRect().top,
					bottom: li.getBoundingClientRect().bottom
				};
			}),
			both: {
				tag: both.tagName,
				text: both.textContent,
				top: both.getBoundingClientRect().top,
				left: Math.round(both.getBoundingClientRect().left),
				bullets: both.querySelectorAll('.tt-trail-bullet').length
			}
		};
	}, LIST);

/** The tool's own colours, and the first example chart's A and B point-line bullets. */
const colours = (page: Page) =>
	page.evaluate(() => {
		const probe = document.createElement('span');
		document.querySelector('.tt')!.appendChild(probe);
		const read = (name: string) => {
			probe.style.color = `var(${name})`;
			return getComputedStyle(probe).color;
		};
		const found = { super: read('--tt-super'), offset: read('--tt-offset'), cushion: read('--tt-cushion') };
		probe.remove();
		const bullet = (id: string) => getComputedStyle(document.querySelector(`[data-example="1"] [data-line="${id}"] .tt-point-bullet`)!).color;
		return { ...found, a: bullet('A'), b: bullet('B') };
	});

const WANTED = () => [
	{ trail: 'super', lead: 'The super trail -', text: `The super trail - ${TEXT.page.trails[0].text}` },
	{ trail: 'offset', lead: 'The offset trail -', text: `The offset trail - ${TEXT.page.trails[1].text}` },
	{ trail: 'cushion', lead: 'The cushion trail (optional) -', text: `The cushion trail (optional) - ${TEXT.page.trails[2].text}` }
];

for (const colorScheme of ['light', 'dark'] as const) {
	describe(`In ${colorScheme}`, () => {
		it('a list of the three trail lines with dot bullets in the trails\' colours, alike but for the colour, 12 px after each', async () => {
			const { context, page } = await session.open({ width: 1280, height: 800, view: 'intro', colorScheme });
			const { items, both } = await linesOf(page);
			const tool = await colours(page);
			expect(items.map(({ trail, lead, text }) => ({ trail, lead, text }))).toEqual(WANTED());
			expect(items.map((item) => item.bullet)).toEqual([POINT_DOT, POINT_DOT, POINT_DOT]);
			expect(items.every((item) => item.bulletHidden === 'true')).toBe(true);
			expect(items.map((item) => item.bulletColour)).toEqual([tool.super, tool.offset, tool.cushion]);
			expect(items.slice(0, 2).map((item) => item.bulletColour)).toEqual([tool.a, tool.b]);
			expect(new Set([tool.super, tool.offset, tool.cushion]).size).toBe(3);
			expect(items.every((item) => item.leadWeight === '700')).toBe(true);
			// Alike but for the dot's colour.
			for (const other of items.slice(1)) {
				expect(items[0].look).toBe(other.look);
				expect(items[0].bulletSize).toBe(other.bulletSize);
				expect(items[0].indent).toBe(other.indent);
				expect(items[0].left).toBe(other.left);
			}
			expect(items[0].indent).toBeGreaterThan(0);
			// Half a line after each line, the last one before "Everything else" too.
			expect(Math.round(items[1].top - items[0].bottom)).toBe(12);
			expect(Math.round(items[2].top - items[1].bottom)).toBe(12);
			expect(Math.round(both.top - items[2].bottom)).toBe(12);
			// "Everything else ..." with no bullet, at the column's left edge where the bullets are.
			expect(both.tag).toBe('P');
			expect(both.text).toBe(TEXT.page.trailsBoth);
			expect(both.bullets).toBe(0);
			expect(both.left).toBe(items[0].left);
			expect(await styledOn(page)).toEqual([]);
			expect(await refusedOn(page)).toEqual([]);
			await context.close();
		});
	});
}

describe('For a screen reader', () => {
	it('a list of three items, each read with its lead and no dot', async () => {
		const { context, page } = await session.open({ width: 1280, height: 800, view: 'intro' });
		const heard = await page.locator(LIST).ariaSnapshot();
		expect(heard).toMatch(/^- list:/);
		expect(heard.match(/- listitem/g)).toHaveLength(3);
		expect(heard).toContain('The super trail -');
		expect(heard).toContain('The offset trail -');
		expect(heard).toContain('The cushion trail (optional) -');
		expect(heard).not.toContain(POINT_DOT);
		await context.close();
	});
});

describe('On paper', () => {
	it('the same lines in the same order, the dots in the print colours', async () => {
		const { context, page } = await session.open({ width: 1280, height: 800, view: 'intro' });
		await page.emulateMedia({ media: 'print' });
		const { items, both } = await linesOf(page);
		expect(items.map(({ trail, lead, text }) => ({ trail, lead, text }))).toEqual(WANTED());
		expect(both.text).toBe(TEXT.page.trailsBoth);
		expect(items.map((item) => item.bulletColour)).toEqual(['rgb(42, 120, 214)', 'rgb(217, 89, 38)', 'rgb(162, 58, 120)']);
		expect(await page.locator(LIST).isVisible()).toBe(true);
		const text = await page.locator('.tt').innerText();
		const at = (words: string) => text.indexOf(words);
		expect(at('The super trail -')).toBeGreaterThan(-1);
		expect(at('The super trail -')).toBeLessThan(at('The offset trail -'));
		expect(at('The offset trail -')).toBeLessThan(at('The cushion trail (optional) -'));
		expect(at('The cushion trail (optional) -')).toBeLessThan(at(TEXT.page.trailsBoth));
		await context.close();
	});
});

describe('Around it', () => {
	it('asked for nothing but the file, and nothing went wrong', () => {
		expect(session.requests.every((url) => url.startsWith('file:'))).toBe(true);
		expect(session.errors).toEqual([]);
	});
});
