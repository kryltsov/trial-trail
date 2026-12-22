import { describe, it, expect } from 'vitest';
import { describeChart, linePoint, shownText, type LineId } from '$lib/trial-trail/mortgage-vs-super/screen/description.js';
import { exampleRuns } from '$lib/trial-trail/mortgage-vs-super/screen/example-charts.js';
import { POINT_DOT, withoutDot } from '$lib/trial-trail/mortgage-vs-super/screen/point.js';
import { rulesIn, styleOf } from '../lib/markup.js';
import { ran, screenSource, NOTHING_RUN, NO_ROOM_RUN } from '../lib/screen.js';

/**
 * The lines under every chart are a list (step 13 of the simple version, the owner, 2026-11-24): a
 * point's line has that point's dot as its bullet (A the super trail's blue; B, "B paid off" and "At
 * point B" the offset trail's orange; C the text colour), hidden from screen readers, and its text
 * draws its own mark without the dot: "Point A, August 2041, at 59 and 11 months: ...". Its words are
 * unchanged. A line about no point has no bullet and keeps its dots. Half a line between the lines.
 * With a cushion, D's bullet is the cushion trail's colour, and the line on the month the cushion is full
 * has the chart's diamond. The light orange is #d95926 since the shaded years were measured (it was
 * #eb6834, 2.78:1 on them).
 * One component draws them under the calculator's chart, the four example charts and in the walk.
 */
describe('The point lines are a list with dot bullets', () => {
	const source = screenSource('ChartWords.svelte');
	const flat = source.replace(/\s+/g, ' ');
	const css = rulesIn(styleOf(source));

	it('each line is an item; its bullet is hidden from screen readers', () => {
		expect(flat).toContain('<ul class="tt-chart-words" data-block="chart-words" role="list">');
		expect(flat).toContain('{@const bare = linePoint(line.id)} <li data-line={line.id} data-point={bare} ><span class="tt-point-bullet" aria-hidden="true">{bare ? POINT_DOT : line.id === \'cushionFull\' ? CUSHION_DIAMOND : \'\'}</span>');
		expect(flat).toContain('{#if parts}<HintLine {parts} {bare} />{:else}<PointWords text={line.text} {bare} />{/if}');
		expect(source).not.toMatch(/<p\b/);
	});

	it("the bullet's colour is its point's, and the list sets its own style", () => {
		expect(css.find((r) => r.selector === 'li[data-point=\'A\'] .tt-point-bullet')?.declarations).toBe('color: var(--tt-super, #2a78d6);');
		expect(css.find((r) => r.selector === 'li[data-point=\'B\'] .tt-point-bullet')?.declarations).toBe('color: var(--tt-offset, #d95926);');
		expect(css.find((r) => r.selector.replace(/\s+/g, ' ') === "li[data-point='D'] .tt-point-bullet, li[data-line='cushionFull'] .tt-point-bullet")?.declarations).toBe('color: var(--tt-cushion, #a23a78);');
		expect(css.some((r) => r.selector.includes("data-point='C'"))).toBe(false);
		expect(css.find((r) => r.selector === '.tt-chart-words')?.declarations).toContain('list-style: none;');
	});

	it('half a line between the lines (0.75rem, was 0.5rem), the first where it was', () => {
		expect(css.find((r) => r.selector === 'li')?.declarations).toContain('margin: 0.5rem 0 0;');
		expect(css.find((r) => r.selector === 'li + li')?.declarations).toBe('margin-top: 0.75rem;');
	});

	it('which point each line is about', () => {
		const by: Record<LineId, string | null> = { A: 'A', noA: null, B: 'B', bPaidOff: 'B', atB: 'B', C: 'C', nothing: null, noRoom: null, cushionFull: null, D: 'D', noD: null, cushionNotFull: null, cushionFullAtB: null };
		for (const [id, letter] of Object.entries(by)) expect(linePoint(id as LineId), id).toBe(letter);
	});

	it("the first example's lines as a reader sees them: no dot in a point's own line", () => {
		const { inputs, outcome } = exampleRuns()[0];
		expect(describeChart(outcome.chart, inputs, 'own').lines.map(shownText)).toEqual([
			'Point A, August 2041, at 59 and 11 months: the super from the extra amount, $165,809, reaches what the super trail still owes, $164,728. Before 60, super generally cannot be used on the loan.',
			'Point B, September 2043, at 62: the money in the offset, $81,156, reaches what the offset trail still owes, $80,763. Money in the offset can be used on the loan at any time.',
			'At point B: the offset trail has $81,156 in the offset and owes $80,763. The super trail has $196,896 in super from the extra amount and owes $127,580.',
			'Point C, September 2051, at 70: the loan is paid off by its normal repayments alone.'
		]);
	});

	it('a line about no point keeps its dots', () => {
		const { inputs, outcome } = exampleRuns()[2];
		const noA = describeChart(outcome.chart, inputs, 'own').lines.find((line) => line.id === 'noA')!;
		expect(shownText(noA)).toBe(noA.text);
		expect(noA.text.startsWith(`No point ${POINT_DOT} A: by point ${POINT_DOT} B,`)).toBe(true);
		for (const run of [NOTHING_RUN, NO_ROOM_RUN]) {
			const lines = describeChart(ran(run).chart, run, 'own').lines;
			expect(lines.map((line) => line.id)).toEqual([run === NOTHING_RUN ? 'nothing' : 'noRoom', 'C']);
			expect(shownText(lines[0])).toBe(lines[0].text);
		}
	});

	it('only the drawing drops the dot: the words keep it', () => {
		const text = `Point ${POINT_DOT} A, then point ${POINT_DOT} B.`;
		expect(withoutDot(text, 'A')).toBe(`Point A, then point ${POINT_DOT} B.`);
		expect(withoutDot(text, null)).toBe(text);
		const { inputs, outcome } = exampleRuns()[0];
		for (const line of describeChart(outcome.chart, inputs, 'own').lines) expect(line.text).toContain(POINT_DOT);
	});
});
