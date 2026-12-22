import { describe, it, expect } from 'vitest';
import { exampleRuns } from '$lib/trial-trail/mortgage-vs-super/screen/example-charts.js';
import { FACTS } from '$lib/trial-trail/mortgage-vs-super/screen/facts.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { allTags, hasClass } from '../lib/markup.js';
import { screenSource } from '../lib/screen.js';

/**
 * "Two things the figures do not show." is back under the results chart (the owner, 2026-11-22,
 * step 5 of the simple version): one of the 7(1)(f) statements that stay with the results, removed
 * in step 4 with the summary box's notes. Its words are the ones approved before,
 * unchanged: 60 read from the rules, the super return as entered. It is visible text in the
 * calculator's results, beside the today's-dollars line and the lawful statement, and walk step 5
 * draws it with the same snippet, never inside a hint.
 *
 * Step 12 of the simple version (the owner, 2026-11-24): the today's-dollars line moved up one
 * place, to straight after the point lines (its own snippet, `dollarsPart`), so on a wide screen it
 * is held with the chart and the lines; "Two things" and the lawful statement follow it, at the start
 * of the part after the chart (`more`), so the held part lets go where the drawer ends. The order
 * read and printed is now: the lines, today's dollars, "Two things", the lawful statement.
 */
describe('"Two things the figures do not show." under the results chart', () => {
	const results = screenSource('Results.svelte');

	it('has the approved words, unchanged', () => {
		expect(TEXT.results.twoThings(0.075, FACTS)).toEqual({
			lead: 'Two things the figures do not show.',
			text: 'Money in super generally cannot be taken out before 60. Money in an offset can be taken out at any time. And the super return is held at 7.5% every year: no market fall is shown, and a real return differs from year to year.'
		});
	});

	it("reads each example's own return: 7.5%, and 3.0% in the third", () => {
		const returns = exampleRuns().map(({ inputs }) => /held at ([^ ]+) every year/.exec(TEXT.results.twoThings(inputs.superReturn, FACTS).text)?.[1]);
		expect(returns).toEqual(['7.5%', '7.5%', '3.0%', '7.5%', '7.5%']);
	});

	it("is visible text, after the today's-dollars line, then the lawful statement", () => {
		const snippet = /\{#snippet statementsPart\(\)\}([\s\S]*?)\{\/snippet\}/.exec(results)?.[1] ?? '';
		const order = ['data-line="two-things"', 'data-lawful'].map((mark) => snippet.indexOf(mark));
		expect(order.every((at) => at >= 0)).toBe(true);
		expect([...order].sort((a, b) => a - b)).toEqual(order);
		expect(snippet).not.toContain('data-line="todays-dollars"');
		const dollars = /\{#snippet dollarsPart\(\)\}([\s\S]*?)\{\/snippet\}/.exec(results)?.[1] ?? '';
		expect(dollars).toContain('data-line="todays-dollars"');
		expect(snippet).toContain('<p class="tt-small" data-line="two-things"><strong>{twoThings.lead}</strong> {twoThings.text}</p>');
		const tag = allTags(results).find((t) => t.attributes['data-line'] === 'two-things')!;
		expect(hasClass(tag, 'tt-screen')).toBe(false);
		expect(hasClass(tag, 'tt-paper')).toBe(false);
	});

	it("is on the calculator's results, after the lines and today's dollars, and in the walk, from the same snippet", () => {
		// The chart's block: the scenario, then the held part: the chart, the lines, today's dollars.
		expect(results).toMatch(
			/<div class="tt-block" data-block="chart">\s*\{@render scenarioPart\(\)\}\s*<div data-hold>\s*<div data-held>\s*<div data-chart-room>\s*\{@render chartPart\(\)\}\s*<\/div>\s*<div data-hold-lines>\s*\{@render linesPart\(null\)\}\s*\{@render dollarsPart\(\)\}\s*<\/div>\s*<\/div>\s*<\/div>\s*<\/div>/
		);
		// Then, opening the part after the chart, "Two things" and the lawful statement.
		// A plain box, with no landmark and no name: one region named "Results" on the page.
		expect(results).toMatch(/<div class="tt-results tt-more">\s*\{@render statementsPart\(\)\}\s*\{#if paying\}\s*<div class="tt-block" data-block="paying-off">\s*\{@render payingOffPart\(\)\}\s*<\/div>\s*\{\/if\}\s*\{#if cushionPaying\}\s*<div class="tt-block" data-block="paying-off-cushion">\s*\{@render loanPaidOff\(cushionPaying\)\}\s*<\/div>\s*\{\/if\}\s*<div class="tt-block" data-block="pay">/);
		expect(results.match(/<section\b/g)).toHaveLength(1);
		expect(results).not.toMatch(/aria-label=\{words\.heading\}/);
		// The walk (step 13: the whole result, box 5 above today's dollars), in the same order.
		expect(results).toMatch(/\{@render note\?\.\('statements'\)\}\s*\{@render dollarsPart\(\)\}\s*\{@render statementsPart\(\)\}/);
	});

	it('is never inside a hint', () => {
		const snippet = /\{#snippet statementsPart\(\)\}([\s\S]*?)\{\/snippet\}/.exec(results)?.[1] ?? '';
		const twoThingsLine = snippet.split('\n').find((line) => line.includes('data-line="two-things"'))!;
		expect(twoThingsLine).not.toContain('HintLine');
	});
});
