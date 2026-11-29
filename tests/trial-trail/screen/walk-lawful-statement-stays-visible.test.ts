import { describe, it, expect } from 'vitest';
import { exampleRuns } from '$lib/trial-trail/mortgage-vs-super/screen/example-charts.js';
import { walkHints } from '$lib/trial-trail/mortgage-vs-super/screen/explainer.js';
import { FACTS } from '$lib/trial-trail/mortgage-vs-super/screen/facts.js';
import { LAWFUL_STATEMENT, TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { screenSource, stringsIn } from '../lib/screen.js';

/**
 * The statements ASIC Instrument 2022/603, 7(1)(f), wants with the results stay visible text in the
 * walk (step 5 of the simple version, 2026-11-22): step 5 draws "Two things the figures do not show.",
 * the today's-dollars line and the lawful statement as the calculator does, and no hint holds any of
 * them. A hint may sit on words of the today's-dollars line; the line itself stays on the page.
 */
describe('The 7(1)(f) statements stay visible in the walk', () => {
	const hints = exampleRuns().map(({ outcome }) => walkHints(outcome.chart)!);
	const boxes = hints.flatMap((h) => [...h.lines, h.todaysDollars]).flatMap((hint) => stringsIn(hint.paragraphs));

	it('no hint box holds the lawful statement or "Two things the figures do not show."', () => {
		const two = TEXT.results.twoThings(0.075, FACTS);
		for (const box of boxes) {
			expect(box).not.toContain(LAWFUL_STATEMENT);
			expect(box).not.toContain(two.lead);
			expect(box).not.toContain(two.text);
			expect(box).not.toContain('Amounts are in');
		}
	});

	it('the lawful statement and the two things are drawn as plain paragraphs, the same in the walk as on the page', () => {
		const results = screenSource('Results.svelte');
		const snippet = /\{#snippet statementsPart\(\)\}([\s\S]*?)\{\/snippet\}/.exec(results)?.[1] ?? '';
		expect(snippet).toContain('<p class="tt-small tt-lawful" data-lawful>{LAWFUL_STATEMENT}</p>');
		expect(snippet).toContain('<p class="tt-small" data-line="two-things"><strong>{twoThings.lead}</strong> {twoThings.text}</p>');
		// One copy in the results, drawn on the page and in walk step 5 alike.
		expect(results.match(/data-lawful/g)).toHaveLength(1);
		// Since step 12 the today's-dollars line comes first, from its own snippet (the page's order).
		// Since step 13 the walk draws them in its one scroll, under box 5.
		expect(results).toMatch(/\{@render note\?\.\('statements'\)\}\s*\{@render dollarsPart\(\)\}\s*\{@render statementsPart\(\)\}/);
	});

	it("step 5's title and description name all three", () => {
		const step = TEXT.walk.steps.statements;
		expect(step.title).toBe('Three statements with the results');
		// Since step 6 of the simple version a description is a list of paragraphs; this one has one.
		expect(step.description).toHaveLength(1);
		// Step 13 (the owner, 2026-11-24): in the page's order since step 12, today's dollars first.
		expect(step.description[0]).toContain(
			"how every amount above is measured, two things the figures do not show, and a statement ASIC's rules require with the results"
		);
	});
});
