import { describe, it, expect } from 'vitest';
import { WALK_STEPS } from '$lib/trial-trail/mortgage-vs-super/screen/explainer.js';
import { allTags, rulesIn, styleOf } from '../lib/markup.js';
import { screenSource } from '../lib/screen.js';

/**
 * In the walk each old step's title and description is a box just above the part it explains (step
 * 13 of the simple version, the owner, 2026-11-23 and 24): filled,
 * rounded, with no border. The result under the
 * boxes is the calculator's, in its order, each piece from the calculator's own snippet: box 1 and
 * the scenario, box 2 and the chart, box 3 and the A and B lines, the cushion's box and lines where the example has a cushion, box 4 and the At B and C
 * lines, box 5 and today's dollars with the two statements, then (step 17) the block paying off the super
 * trail's loan and the cushion trail's, the pay block and the "About this run" block, each opening with its box under the
 * calculator's rule.
 */
describe("The walk's boxes sit just above their parts", () => {
	const results = screenSource('Results.svelte');
	const walk = /\{:else if part === 'walk' && outcome\.ok\}([\s\S]*?)\{\/if\}\s*<style>/.exec(results)?.[1] ?? '';
	const explainer = screenSource('Explainer.svelte');

	it('the result, in the calculator\'s order, with each box first', () => {
		const order = [...walk.matchAll(/\{@render (\w+)(\?\.)?\(([^)]*)\)\}|<div class="tt-block" data-block="(\w+)">/g)].map((m) =>
			m[4] ? `block ${m[4]}` : m[1] === 'note' ? `box ${m[3].replace(/'/g, '')}` : `${m[1]}(${m[3]})`
		);
		expect(order).toEqual([
			'box scenario',
			'scenarioPart()',
			'box chart',
			'chartPart()',
			'box marks',
			"linesPart('marks')",
			'box cushion',
			"linesPart('cushion')",
			'box later',
			"linesPart('later')",
			'box statements',
			'dollarsPart()',
			'statementsPart()',
			'box payingOff',
			'payingOffPart()',
			'box payingOffCushion',
			'loanPaidOff(cushionPaying)',
			'block pay',
			'box pay',
			'payPart()',
			'block about',
			'box about',
			'aboutPart(about)'
		]);
		// One box for each of the parts the steps had, in their order.
		expect(order.filter((piece) => piece.startsWith('box ')).map((piece) => piece.slice(4))).toEqual([...WALK_STEPS]);
	});

	it('holds none of the held part: that is the calculator\'s alone', () => {
		expect(walk).toContain('{@render chartPart()}');
		expect(walk).not.toMatch(/data-hold|data-held|data-chart-room/);
	});

	it("each box is a note with its step's title and words", () => {
		const flat = explainer.replace(/\s+/g, ' ');
		expect(flat).toContain('{#snippet note(step: WalkStep)} {@const box = runs?.[Number(example)].boxes[step]} {#if box} <div class="tt-walk-note" role="note" data-note={step}>');
		expect(flat).toContain('<p class="tt-walk-note-title"><PointWords text={box.title} /></p>');
		expect(flat).toContain('{#each box.description as paragraph (paragraph)}<p class="tt-walk-note-text"><PointWords text={paragraph} /></p>{/each}');
		// Each example's own boxes; `walk-steps-follow-the-results.test.ts` reads their titles and words.
		expect(flat).toContain('boxes: walkBoxes(run.outcome.chart)');
	});

	it("is filled and rounded, with no border, and padded", () => {
		const rule = rulesIn(styleOf(explainer)).find((r) => r.selector === ':global(.tt-walk-note)');
		expect(rule?.declarations).toContain('background: var(--tt-note);');
		expect(rule?.declarations).toContain('border: 0;');
		expect(rule?.declarations).toContain('border-radius: 12px;');
		expect(rule?.declarations).toContain('padding: 0.85rem 1rem;');
		expect(rule?.declarations).not.toMatch(/box-shadow|border-left/);
		// The fill: a warm sand mixed into the page colour, set where the moved drawer can read it.
		expect(screenSource('MortgageVsSuper.svelte')).toContain('--tt-note: color-mix(in oklab, #d2ba8d 20%, var(--tt-bg));');
	});

	it('sets no style attribute', () => {
		expect(allTags(explainer).filter((tag) => 'style' in tag.attributes)).toEqual([]);
		expect(allTags(results).filter((tag) => 'style' in tag.attributes)).toEqual([]);
	});
});
