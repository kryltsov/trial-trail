import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Page } from 'playwright';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { luminance, ratio } from '../lib/contrast.js';
import { offlineSession, refusedOn, styledOn, typeFirstExample, type OfflineSession } from '../lib/offline-page.js';

/**
 * The marks in the trails' colours (step 11 of the simple version, the owner, 2026-11-23), in the
 * offline file, light and dark:
 * - in the words, every "● A" has its dot in the super trail's colour and every "● B" in the offset
 *   trail's; "● D", which the fixed words name for every visitor, has the optional cushion trail's;
 *   "● C" and every letter keep the text colour;
 * - on the charts, A's dot is the super trail's colour, B's the offset trail's, C's the text colour;
 *   the letters keep the text colour; and where two marks overlap, the earlier is a ring in its own
 *   colour (the loan ending before 60, at 390 wide: A's ring around B's dot, F94);
 * - every dot and ring is at least 3:1 against what is next to it (WCAG 1.4.11): a dot in the words
 *   against the background behind it, a dot on a chart against its edge in the page's colour, and
 *   that edge is the page's colour; a ring against the background.
 *
 * Step 13 (the owner, 2026-11-24): a point line's own mark has no dot in its text; its bullet is the
 * dot, so the bullet is read in its place, with the same colours and the same 3:1. Inside the walk's
 * boxes B's dot is `--tt-offset-on-note`, which is now the trail's own orange in light too: that
 * orange was 2.84:1 on the box's fill, and was made one step deeper everywhere.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

type Rgb = [number, number, number];
interface Seen {
	/** The three trails' colours and the text colour, as the tool has them. */
	tool: { super: Rgb; offset: Rgb; cushion: Rgb; offsetOnNote: Rgb; fg: Rgb; bg: Rgb };
	/** Each dot in the words (or a point line's bullet): its letter, its colour, the letter's colour, what is behind it, and whether it is in a walk box. */
	words: { letter: string; dot: Rgb; text: Rgb; behind: Rgb; inNote: boolean; bullet: boolean }[];
	/** Each mark on a chart: its letter, whether it is a ring, its colour and its edge's. */
	marks: { letter: string; ring: boolean; colour: Rgb; edge: Rgb | null; letterColour: Rgb; behind: Rgb }[];
}

/** Every mark shown on the page, with its colours as the browser draws them (through a canvas, so oklch and hex read alike). */
const seen = (page: Page): Promise<Seen> =>
	page.evaluate(() => {
		const canvas = document.createElement('canvas');
		canvas.width = canvas.height = 1;
		const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
		const rgba = (colour: string) => {
			ctx.clearRect(0, 0, 1, 1);
			ctx.fillStyle = '#000';
			ctx.fillStyle = colour;
			ctx.fillRect(0, 0, 1, 1);
			return [...ctx.getImageData(0, 0, 1, 1).data];
		};
		const rgb = (colour: string) => rgba(colour).slice(0, 3) as [number, number, number];
		const behind = (el: Element) => {
			for (let at: Element | null = el; at; at = at.parentElement) {
				const fill = getComputedStyle(at).backgroundColor;
				if (rgba(fill)[3] === 255 && fill !== 'rgba(0, 0, 0, 0)') return rgb(fill);
			}
			return rgb(getComputedStyle(document.body).backgroundColor);
		};
		const shown = (el: Element) => (el as HTMLElement).getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
		const tool = getComputedStyle(document.querySelector('.tt')!);
		return {
			tool: {
				super: rgb(tool.getPropertyValue('--tt-super')),
				offset: rgb(tool.getPropertyValue('--tt-offset')),
				cushion: rgb(tool.getPropertyValue('--tt-cushion')),
				offsetOnNote: rgb(tool.getPropertyValue('--tt-offset-on-note')),
				fg: rgb(tool.getPropertyValue('--tt-fg')),
				bg: rgb(tool.getPropertyValue('--tt-bg'))
			},
			words: [...document.querySelectorAll('.tt-point')].filter(shown).map((point) => {
				// A point line's own mark is drawn without its dot (step 13): its bullet is the dot.
				const dot = point.querySelector('.tt-point-dot') ?? point.closest('li[data-point]')!.querySelector('.tt-point-bullet')!;
				return {
					letter: point.getAttribute('data-point')!,
					dot: rgb(getComputedStyle(dot).color),
					text: rgb(getComputedStyle(point).color),
					behind: behind(dot),
					inNote: point.closest('.tt-walk-note') !== null,
					bullet: dot.classList.contains('tt-point-bullet')
				};
			}),
			marks: [...document.querySelectorAll('.tt-mark')].filter((g) => shown(g.closest('svg')!)).map((g) => {
				const ring = g.querySelector('.tt-mark-ring');
				const circle = (ring ?? g.querySelector('.tt-mark-dot'))!;
				const style = getComputedStyle(circle);
				return {
					letter: g.getAttribute('data-mark')!,
					ring: ring !== null,
					colour: rgb(ring ? style.stroke : style.fill),
					edge: ring ? null : rgb(style.stroke),
					letterColour: rgb(getComputedStyle(g.querySelector('.tt-letter')!).fill),
					behind: behind(g.closest('svg')!)
				};
			})
		};
	});

const contrast = (one: Rgb, other: Rgb) => ratio(luminance(one), luminance(other));

/** The checks every page below makes: colours by letter, and 3:1 against what is next to each. */
function expectColoured({ tool, words, marks }: Seen, where: string) {
	const want = (letter: string) => (letter === 'A' ? tool.super : letter === 'B' ? tool.offset : letter === 'D' ? tool.cushion : tool.fg);
	for (const word of words) {
		const colour = word.inNote && word.letter === 'B' ? tool.offsetOnNote : want(word.letter);
		expect(word.dot, `${where}: the ${word.bullet ? 'bullet' : 'dot'} of ● ${word.letter} in the words${word.inNote ? ', in a box' : ''}`).toEqual(colour);
		expect(word.text, `${where}: the letter ${word.letter} in the words`).toEqual(tool.fg);
		expect(contrast(word.dot, word.behind), `${where}: ● ${word.letter} in the words against what is behind it`).toBeGreaterThanOrEqual(3);
	}
	for (const mark of marks) {
		expect(mark.colour, `${where}: the ${mark.ring ? 'ring' : 'dot'} of ${mark.letter} on a chart`).toEqual(want(mark.letter));
		expect(mark.letterColour, `${where}: the letter ${mark.letter} on a chart`).toEqual(tool.fg);
		if (mark.edge) {
			expect(mark.edge, `${where}: the edge of ${mark.letter}'s dot is the page's colour`).toEqual(tool.bg);
			expect(contrast(mark.colour, mark.edge), `${where}: ${mark.letter}'s dot against its edge`).toBeGreaterThanOrEqual(3);
		}
		expect(contrast(mark.colour, mark.behind), `${where}: ${mark.letter} against the chart's background`).toBeGreaterThanOrEqual(3);
	}
}

for (const colorScheme of ['light', 'dark'] as const) {
	describe(`In ${colorScheme}`, () => {
		it('the introduction: the five examples, their words and their charts', async () => {
			const { context, page } = await session.open({ width: 1600, view: 'intro', colorScheme });
			const marks = await seen(page);
			expect(marks.words.filter((word) => word.letter === 'A').length).toBeGreaterThan(3);
			expect(marks.words.filter((word) => word.letter === 'B').length).toBeGreaterThan(3);
			// Eleven on the first four charts, and the fifth's A, D, B and C.
			expect(marks.marks.length).toBe(15);
			expect(marks.marks.slice(11).map((mark) => mark.letter)).toEqual(['A', 'D', 'B', 'C']);
			expect(marks.tool.super).not.toEqual(marks.tool.offset);
			expectColoured(marks, 'introduction');
			await context.close();
		});

		it('the walk: its boxes and its whole result, the point lines\' bullets included', async () => {
			const { context, page } = await session.open({ width: 1600, view: 'intro', colorScheme });
			await page.locator('.tt-explainer-open').click();
			const walk = page.locator('.tt-explainer');
			await walk.waitFor();
			// Since step 13 one scroll: box 3's title names both points, and every part is drawn.
			expect(await walk.locator('[data-note="marks"] .tt-walk-note-title .tt-point').count()).toBe(2);
			const marks = await seen(page);
			const inWalk = marks.words.filter((word) => word.inNote);
			expect(inWalk.some((word) => word.letter === 'B')).toBe(true);
			expect(inWalk.some((word) => word.letter === 'D')).toBe(true);
			expect(new Set([marks.tool.super, marks.tool.offset, marks.tool.cushion, marks.tool.fg].map(String)).size).toBe(4);
			expect(marks.words.filter((word) => word.bullet).map((word) => word.letter)).toEqual(expect.arrayContaining(['A', 'B', 'C']));
			// The trail's orange is the one the boxes use, light and dark.
			expect(marks.tool.offsetOnNote).toEqual(marks.tool.offset);
			expectColoured(marks, 'the walk');
			await context.close();
		});

		it('the results: the chart, its lines, the hover line, the statements and "How this calculator works"', async () => {
			const { context, page } = await session.open({ width: 1600, colorScheme });
			await typeFirstExample(page, TEXT.extraForm.toYear.link);
			// A month read on the chart: the hover line names a mark.
			const chart = page.locator('[data-column="results"] [role="slider"]');
			await chart.focus();
			await page.keyboard.press('End');
			const marks = await seen(page);
			expect(marks.marks.map((mark) => mark.letter)).toEqual(['A', 'B', 'C']);
			expect(await page.locator('[data-readout] .tt-point').count()).toBeGreaterThan(0);
			expectColoured(marks, 'the results');
			expect(await styledOn(page)).toEqual([]);
			expect(await refusedOn(page)).toEqual([]);
			await context.close();
		});

		it('two marks in one place: the earlier is a ring in its own colour (the loan ending before 60, at 390)', async () => {
			const { context, page } = await session.open({ width: 390, height: 844, colorScheme });
			await typeFirstExample(page, TEXT.extraForm.toYear.link, { loanBalance: 100_000, loanYearsLeft: 5, extraPerYear: 1_000 });
			const marks = await seen(page);
			const results = marks.marks.slice(-3);
			expect(results.map((mark) => [mark.letter, mark.ring])).toEqual([
				['A', true],
				['B', false],
				['C', false]
			]);
			expectColoured(marks, 'the ring');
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
