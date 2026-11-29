import { describe, it, expect } from 'vitest';
import { allTags } from '../lib/markup.js';
import { screenSource } from '../lib/screen.js';

/**
 * The walk's teaching hints show in the walk only, never in the calculator (step 5 of the simple
 * version, 2026-11-22). `Results.svelte` and `ChartWords.svelte` draw a hint only when given
 * `hints`; both default to none, only the walk passes them, and the page never does. Without hints a
 * line is the plain paragraph it was before.
 */
describe('The hints are in the walk only', () => {
	it('Results and ChartWords take hints, and default to none', () => {
		expect(screenSource('Results.svelte')).toContain('hints = null,');
		expect(screenSource('ChartWords.svelte')).toContain('let { lines, only = null, hints = null }');
	});

	it('the page never passes hints', () => {
		const page = screenSource('MortgageVsSuper.svelte');
		expect(page).not.toContain('hints');
		const results = allTags(page).filter((tag) => tag.name === 'Results');
		expect(results).toHaveLength(2);
		for (const tag of results) expect('hints' in tag.attributes).toBe(false);
		expect(screenSource('ExampleCharts.svelte')).not.toContain('hints');
	});

	it('the walk passes them', () => {
		expect(screenSource('Explainer.svelte')).toContain('hints={entry.hints}');
	});

	it('without hints, a line is its plain words, and the today\'s-dollars line too', () => {
		const words = screenSource('ChartWords.svelte');
		expect(words).toContain('if (hints === null) return null;');
		// Since step 13 a line is a list item, its own mark drawn without the dot (`bare`).
		expect(words.replace(/\s+/g, ' ')).toContain('{#if parts}<HintLine {parts} {bare} />{:else}<PointWords text={line.text} {bare} />{/if}');
		const results = screenSource('Results.svelte');
		expect(results).toContain('const dollarsParts = $derived(hints && described ? hintParts(described.todaysDollars, [hints.todaysDollars]) : null);');
		expect(results).toContain('{#if dollarsParts}<HintLine parts={dollarsParts} />{:else}{described.todaysDollars}{/if}');
	});
});
