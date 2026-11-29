import { describe, it, expect } from 'vitest';
import { pointPieces, POINT_DOT, spoken } from '$lib/trial-trail/mortgage-vs-super/screen/point.js';
import { allTags, rulesIn, styleOf } from '../lib/markup.js';
import { screenSource } from '../lib/screen.js';

/**
 * How "point ● A" is drawn (step 6 of the simple version, the owner, 2026-11-22): "● A" in bold and
 * kept on one line, "point" not bold, and the dot hidden from screen readers, which hear "point A".
 * One component draws it, `PointWords.svelte`, from the pieces `pointPieces` finds; every component
 * that draws a sentence naming a mark draws it through that one. Where a sentence goes into an
 * attribute (the chart's spoken value), the dot is taken out with `spoken`. No style attribute
 * anywhere, so it works in the offline file (`points-in-the-offline-file.test.ts`). The letters drawn
 * on the chart itself are unchanged.
 */
describe('"point ● A" on the page', () => {
	const source = screenSource('PointWords.svelte');
	const flat = source.replace(/\s+/g, ' ');

	it('splits a sentence at its marks, and the pieces put back together are the sentence', () => {
		const text = `No point ${POINT_DOT} A: by point ${POINT_DOT} B, the super.`;
		const pieces = pointPieces(text);
		expect(pieces).toEqual([{ text: 'No point ' }, { dot: POINT_DOT, letter: 'A' }, { text: ': by point ' }, { dot: POINT_DOT, letter: 'B' }, { text: ', the super.' }]);
		expect(pieces.map((piece) => ('letter' in piece ? `${piece.dot} ${piece.letter}` : piece.text)).join('')).toBe(text);
		expect(pointPieces('Before 60, super generally cannot be used on the loan.')).toEqual([{ text: 'Before 60, super generally cannot be used on the loan.' }]);
		expect(spoken(text)).toBe('No point A: by point B, the super.');
	});

	it('"● A" is bold, its dot hidden from screen readers; "point" is outside the bold', () => {
		// Since step 13 a point line passes its own letter as `bare`: that mark is drawn without its dot
		// (its bullet is the dot), the letter still bold. Every other caller passes nothing.
		expect(flat).toContain(
			"{#if 'letter' in piece}<strong class=\"tt-point\" data-point={piece.letter}>{#if piece.letter !== bare}<span class=\"tt-point-dot\" aria-hidden=\"true\">{piece.dot}</span>{' '}{/if}{piece.letter}</strong>{:else}{piece.text}{/if}"
		);
		expect(source).toContain('let { text, bare = null }: { text: string; bare?: PointLetter | null } = $props();');
		const rule = rulesIn(styleOf(source)).find((r) => r.selector === '.tt-point');
		// One step bolder than the words around it (step 11): bold in a plain line, heavier in a bold title.
		expect(rule?.declarations).toContain('font-weight: bolder;');
		expect(rule?.declarations).toContain('white-space: nowrap;');
	});

	it('sets no style attribute', () => {
		for (const name of ['PointWords.svelte', 'ExampleCharts.svelte', 'ChartWords.svelte', 'HintLine.svelte', 'HintBoxes.svelte', 'SimpleChart.svelte', 'Explainer.svelte', 'HowItWorks.svelte', 'Statements.svelte']) {
			expect(allTags(screenSource(name)).filter((tag) => 'style' in tag.attributes), name).toEqual([]);
		}
	});

	it('every place that draws a sentence naming a mark draws it through PointWords', () => {
		const uses: [string, string][] = [
			['ExampleCharts.svelte', '<p data-examples="intro"><PointWords text={paragraph} /></p>'],
			['ExampleCharts.svelte', '<p data-line="shows"><PointWords text={chart.description.shows} /></p>'],
			// Since step 13 a point line passes its own letter as `bare` (its bullet is the dot).
			['ChartWords.svelte', '{:else}<PointWords text={line.text} {bare} />{/if}'],
			['HintLine.svelte', '<PointWords text={part.term} {bare} />'],
			['HintLine.svelte', '{:else}<PointWords text={part.text} {bare} />{/if}'],
			['HintBoxes.svelte', '<PointWords text={p.text} />'],
			['SimpleChart.svelte', '<p class="tt-readout tt-screen" data-readout><PointWords text={at === null ? words.hint : simpleReadoutAt(model, at)} /></p>'],
			// Since step 13 the walk's step titles and descriptions are its boxes.
			['Explainer.svelte', '<p class="tt-walk-note-title"><PointWords text={box.title} /></p>'],
			['Explainer.svelte', '<p class="tt-walk-note-text"><PointWords text={paragraph} /></p>'],
			['HowItWorks.svelte', '<p><strong>{step.lead}</strong> <PointWords text={step.text} /></p>'],
			['Statements.svelte', '<strong>{item.title}</strong> <PointWords text={item.text} />'],
			['Statements.svelte', '<li><PointWords text={sentence} />']
		];
		for (const [name, use] of uses) expect(screenSource(name).replace(/\s+/g, ' '), `${name}: ${use}`).toContain(use);
	});

	it("the chart's spoken value has the dot taken out", () => {
		expect(screenSource('SimpleChart.svelte')).toContain('aria-valuetext={spoken(simpleReadoutAt(model, at ?? model.months))}');
	});

	it('the letters drawn on the chart are as they were', () => {
		expect(screenSource('SimpleChart.svelte')).toContain('<text class="tt-letter" x={mark.x} y={mark.y} text-anchor="middle">{mark.letter}</text>');
	});
});
