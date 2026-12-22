import { describe, it, expect } from 'vitest';
import { EXAMPLES } from '$lib/trial-trail/mortgage-vs-super/screen/examples.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { allTags, rulesIn, styleOf } from '../lib/markup.js';
import { screenSource } from '../lib/screen.js';

/**
 * Each example chart has a heading, "Example 1" to "Example 5" (step 6 of the simple version, the
 * owner, 2026-11-22): the same words as the walk's tabs, typed once and used by both; a heading under
 * "Five examples" (an h3 under its h2), above the example's scenario; larger than the words under it,
 * and centred.
 */
describe('The example headings', () => {
	const source = screenSource('ExampleCharts.svelte');
	const flat = source.replace(/\s+/g, ' ');

	it('read "Example 1" to "Example 5", the same words as the walk\'s tabs', () => {
		const heading = TEXT.charts.simple.describe.example;
		expect(EXAMPLES.map((_, n) => heading(n + 1))).toEqual(['Example 1', 'Example 2', 'Example 3', 'Example 4', 'Example 5']);
		expect(heading).toBe(TEXT.walk.tab);
	});

	it('are typed once, in text.ts', () => {
		const text = screenSource('text.ts');
		expect(text.match(/`Example \$\{/g)).toHaveLength(1);
		expect(screenSource('Explainer.svelte')).toContain('{words.tab(n + 1)}');
	});

	it('are an h3 under the "Five examples" h2, first in each example, above its scenario', () => {
		const tags = allTags(source);
		expect(tags.filter((tag) => tag.name === 'h2')).toHaveLength(1);
		expect(tags.filter((tag) => tag.name === 'h3')).toHaveLength(1);
		expect(flat).toContain('<li data-example={n + 1}> <h3 class="tt-example-heading">{words.example(n + 1)}</h3> <p class="tt-scenario" data-line="scenario">');
	});

	it('are larger than the words under them, and centred', () => {
		const rule = rulesIn(styleOf(source)).find((r) => r.selector === '.tt-example-heading');
		expect(rule?.declarations).toContain('font-size: 1.125rem;');
		expect(rule?.declarations).toContain('text-align: center;');
		expect(rule?.declarations).toContain('font-weight: 700;');
	});
});
