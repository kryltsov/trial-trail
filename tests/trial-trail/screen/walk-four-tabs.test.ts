import { describe, it, expect } from 'vitest';
import { FOUR_EXAMPLES } from '$lib/trial-trail/mortgage-vs-super/screen/examples.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { allTags } from '../lib/markup.js';
import { screenSource } from '../lib/screen.js';

/**
 * The walk has a tab for each of the four examples (step 5 of the simple version, 2026-11-22), shown
 * from the first step. They are bits-ui's tabs, so they are announced as tabs and move by the arrow
 * keys. Switching keeps the step, and only the selected example is drawn, so no id is on the page
 * twice.
 */
describe("The walk's four tabs", () => {
	const source = screenSource('Explainer.svelte');
	const tags = allTags(source);

	it('one tab list, named, with a tab and a panel for each example', () => {
		expect(tags.filter((tag) => tag.name === 'Tabs.Root')).toHaveLength(1);
		const list = tags.filter((tag) => tag.name === 'Tabs.List');
		expect(list).toHaveLength(1);
		expect(list[0].attributes['aria-label']).toBe('aria-label={words.tabs}');
		expect(source).toMatch(/\{#each runs as _, n \(n\)\}\s*<Tabs\.Trigger class="tt-explainer-tab" value=\{String\(n\)\}>\{words\.tab\(n \+ 1\)\}<\/Tabs\.Trigger>/);
		expect(source).toMatch(/\{#each runs as entry, n \(n\)\}\s*<Tabs\.Content class="tt-explainer-panel" value=\{String\(n\)\}/);
		expect(FOUR_EXAMPLES).toHaveLength(4);
	});

	it('the labels are the examples by their place', () => {
		expect(FOUR_EXAMPLES.map((_, n) => TEXT.walk.tab(n + 1))).toEqual(['Example 1', 'Example 2', 'Example 3', 'Example 4']);
		expect(TEXT.walk.tabs).toBe('The four examples');
	});

	it('the tabs show from the first step: the list is not behind a step test', () => {
		expect(source).toMatch(/\{#if runs\}\s*<Tabs\.List/);
	});

	it("switching shows the new example's result from its top", () => {
		// Step 13: no steps to keep; a newly chosen tab starts at the top of its one scroll.
		expect(source).toContain('value={example} onValueChange={switchTo}');
		const switching = /async function switchTo\([^)]*\) \{([\s\S]*?)\n\t\}/.exec(source)?.[1] ?? '';
		expect(switching).toContain('example = value;');
		expect(switching).toContain('if (body) body.scrollTop = 0;');
	});

	it('only the selected example is drawn', () => {
		expect(source).toMatch(/\{#if String\(n\) === example\}\s*<Results part="walk"/);
	});
});
