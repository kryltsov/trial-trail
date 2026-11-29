import { describe, it, expect } from 'vitest';
import { screenFiles, screenSource } from '../lib/screen.js';

/**
 * A list reads as a list in any host (the plan, F55; step 4's plan, section G). The website's base
 * styles take every list's bullets away, and another host's may do something else, so each list in
 * the tool has its list style set in its own component: bullets where it is a list of things,
 * none where it is a chart key or a set of buttons.
 */

/** Every plain rule in a stylesheet: its selector and what it sets. Rules inside `@media` included. */
export function rules(css: string): { selector: string; body: string }[] {
	return [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selector: m[1].trim(), body: m[2] }));
}

/** Each list in a component's markup, with its classes. */
export function lists(source: string): { tag: string; classes: string[] }[] {
	const markup = source.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '');
	return [...markup.matchAll(/<(ul|ol)\b([^>]*)>/g)].map((m) => ({
		tag: m[1],
		classes: (/\bclass="([^"]*)"/.exec(m[2])?.[1] ?? '').split(/\s+/).filter(Boolean)
	}));
}

/** Whether the component's own styles set a list style for this list. */
export function styled(list: { tag: string; classes: string[] }, css: string): boolean {
	return rules(css).some(({ selector, body }) => {
		if (!/\blist-style(-type)?\s*:/.test(body)) return false;
		const parts = selector.split(',').map((part) => part.trim());
		return parts.some((part) => new RegExp(`(^|[\\s>(])${list.tag}$`).test(part) || list.classes.some((name) => part.includes(`.${name}`)));
	});
}

describe('Every list in the tool sets its own list style', () => {
	const components = screenFiles('.svelte');
	const withLists = components.filter((name) => lists(screenSource(name)).length > 0);

	it('the tool has lists', () => {
		// Step 4: the old time charts and the range panel went; the examples' list and the chart key stay.
		expect(withLists).toEqual(expect.arrayContaining(['Statements.svelte', 'Results.svelte', 'Drawer.svelte', 'ExampleCharts.svelte', 'SimpleChart.svelte']));
	});

	it.each(withLists)('%s sets a list style for each of its lists', (name) => {
		const source = screenSource(name);
		const css = /<style[^>]*>([\s\S]*?)<\/style>/.exec(source)?.[1] ?? '';
		const bare = lists(source).filter((list) => !styled(list, css));
		expect(bare, `${name}: a list with no list style of its own`).toEqual([]);
	});

	it('the lists of things have bullets', () => {
		for (const name of ['Statements.svelte', 'Results.svelte']) {
			const css = /<style[^>]*>([\s\S]*?)<\/style>/.exec(screenSource(name))?.[1] ?? '';
			expect(rules(css).some(({ selector, body }) => selector === 'ul' && /list-style:\s*disc/.test(body)), name).toBe(true);
		}
	});

	describe('the checker sees what it must see', () => {
		it('a list with no list style is found', () => {
			expect(styled({ tag: 'ul', classes: [] }, 'ul { margin: 0; }')).toBe(false);
			expect(styled({ tag: 'ul', classes: ['tt-key'] }, '.tt-other { list-style: none; }')).toBe(false);
		});

		it('a list styled by its tag or its class is not', () => {
			expect(styled({ tag: 'ul', classes: [] }, 'ul { list-style: disc; }')).toBe(true);
			expect(styled({ tag: 'ul', classes: ['tt-presets'] }, ':global(.tt-presets) { list-style: none; }')).toBe(true);
			expect(styled({ tag: 'ul', classes: [] }, '@media print { ul { list-style: none; } }')).toBe(true);
		});
	});
});
