import { describe, it, expect } from 'vitest';
import { parse } from 'svelte/compiler';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { CALCULATOR_HASH, viewOf } from '$lib/trial-trail/mortgage-vs-super/screen/two-views.js';
import { allTags, hasClass, withDescendants, type Tag } from '../lib/markup.js';
import { screenFiles, screenSource } from '../lib/screen.js';
import { BARRED, DASHES } from '../lib/words.js';

/**
 * The calculator is one page with two views (step 5n, the owner, 2026-11-12): the introduction,
 * shown first, and the calculator, at the address ending `#calculator`.
 *
 * Read from the markup:
 * - "Before you start" and the lawful statement are written once for paper, at the end of the
 *   introduction's words (since step 8 of the simple version, the owner, 2026-11-22; before it they
 *   sat between the views and showed in both). The calculator shows a copy after its results, on
 *   screen only (`before-you-start-after-the-results.test.ts`), so the 7(1)(f) statements stay clear
 *   and prominent where the results are. Paper keeps them where they were. Since step 10 (the owner,
 *   2026-11-23) the introduction's box is a part of its own after the way in, so on screen it is
 *   below "Start with your own figures", and on paper, where the way in is not, it still follows
 *   the words.
 * - Since step 10 the calculator's way back sits in the row of ways back above the heading, after
 *   the host's own link if it gave one (`crumb-is-the-hosts.test.ts`).
 * - The views' parts sit in the order that gives each view its order on screen, and today's order
 *   on paper.
 * - A view is hidden only by `tt-view-off`, never by an `{#if}`, so nothing in it is thrown away:
 *   every field and result is kept as the visitor moves between the views.
 * - Nothing is kept anywhere: no browser storage, no cookie, and the address changes only after `#`.
 *   No link either: the offline file may hold none.
 */

const SOURCE = screenSource('MortgageVsSuper.svelte');
const tags = allTags(SOURCE);
const views = tags.filter((tag) => 'data-view' in tag.attributes);
const inside = (tag: Tag, test: (inner: Tag) => boolean) => withDescendants(tag).some(test);
const block = (name: string) => (tag: Tag) => tag.attributes['data-block'] === name;

type Node = { type?: string; [key: string]: unknown };

/** Each element with a `data-view`, and whether a block that can drop it (if, each, await, key) is around it. */
function viewsAndBlocks(source: string): { view: string; inBlock: boolean }[] {
	const out: { view: string; inBlock: boolean }[] = [];
	const visit = (node: unknown, inBlock: boolean) => {
		if (!node || typeof node !== 'object') return;
		if (Array.isArray(node)) return node.forEach((item) => visit(item, inBlock));
		const n = node as Node;
		const block = inBlock || ['IfBlock', 'EachBlock', 'AwaitBlock', 'KeyBlock'].includes(n.type ?? '');
		if (n.type === 'RegularElement') {
			const attribute = (n.attributes as Node[]).find((a) => a.type === 'Attribute' && a.name === 'data-view');
			if (attribute) out.push({ view: ((attribute.value as Node[])[0] as Node).data as string, inBlock: block });
		}
		for (const [key, value] of Object.entries(n)) if (key !== 'parent' && key !== 'metadata') visit(value, block);
	};
	visit((parse(source, { modern: true }) as unknown as Node).fragment, false);
	return out;
}

describe('Two views on one page', () => {
	it('five parts, in the order calculator (the way back), intro, intro, intro (Before you start), calculator', () => {
		expect(views.map((tag) => `${tag.attributes['data-view']} ${tag.attributes['data-part']}`)).toEqual(['calculator back', 'intro words', 'intro start', 'intro before', 'calculator work']);
		const order = tags.filter((tag) => 'data-view' in tag.attributes || block('before')(tag)).map((tag) => (block('before')(tag) ? 'before' : tag.attributes['data-view']));
		// On paper the order is as before step 8: the calculator's way back and the introduction's way in
		// are off paper, so a sheet reads the words, then "Before you start", then the calculator.
		expect(order).toEqual(['calculator', 'intro', 'intro', 'intro', 'before', 'calculator']);
	});

	it('every part is hidden by tt-view-off and by nothing else, and no part is inside an if, each, await or key block', () => {
		for (const tag of views) expect(hasClass(tag, 'tt-view-off'), String(tag.attributes['data-part'])).toBe(true);
		expect(viewsAndBlocks(SOURCE).map((part) => part.inBlock)).toEqual([false, false, false, false, false]);
		// Only the parts carry the class.
		expect(tags.filter((tag) => hasClass(tag, 'tt-view-off'))).toHaveLength(5);
	});

	it('"Before you start" and the one lawful statement are the introduction part after the way in (step 10)', () => {
		const before = tags.filter(block('before'));
		expect(before).toHaveLength(1);
		expect(inside(before[0], (tag) => 'data-lawful' in tag.attributes)).toBe(true);
		expect(tags.filter((tag) => 'data-lawful' in tag.attributes)).toHaveLength(1);
		const [back, words, start, beforePart, work] = views;
		expect(beforePart.children).toEqual([before[0]]);
		for (const view of [back, words, start, work]) expect(inside(view, block('before'))).toBe(false);
		expect(hasClass(before[0], 'tt-screen')).toBe(false);
		expect(hasClass(beforePart, 'tt-screen')).toBe(false);
	});

	it('the introduction: the opening, the trail lines, the second way in, the five examples, the snapshot, the privacy line; then the way in', () => {
		const [, words, start] = views;
		const names = withDescendants(words).map((tag) => (hasClass(tag, 'tt-lead') ? 'lead' : hasClass(tag, 'tt-trail') ? 'trail' : block('start-early')(tag) ? 'early' : block('privacy')(tag) ? 'privacy' : tag.name));
		// Step 4: the examples on the chart, in place of "Four ways". Step 5 of the simple version:
		// the walk's button back under them, where it was.
		const wanted = ['lead', 'trail', 'early', 'ExampleCharts', 'Explainer', 'privacy'];
		const found = names.filter((name) => wanted.includes(name));
		expect(found.filter((name, n) => name !== found[n - 1])).toEqual(wanted);
		expect(SOURCE).toMatch(/<ExampleCharts \/>\s*<!--[^>]*-->\s*<Explainer portalTo=\{root\} \/>\s*<p>\{page\.snapshot\}<\/p>\s*<p class="tt-privacy/);
		expect(inside(start, block('start'))).toBe(true);
		expect(hasClass(start, 'tt-screen')).toBe(true);
		// The second way in, above the examples: the foot button's own action, and off paper too.
		expect(SOURCE).toContain('<button type="button" class="tt-link tt-early tt-screen" data-block="start-early" onclick={openCalculator}>{TEXT.views.startEarly}</button>');
	});

	it('the calculator: the way back at the top, then the fields, the results, the statements and how it works', () => {
		const [back, , , , work] = views;
		expect(inside(back, block('back'))).toBe(true);
		// Since step 10 the way back is in the row of ways back above the heading, which is off paper.
		const crumbs = tags.filter(block('crumbs'));
		expect(crumbs).toHaveLength(1);
		expect(inside(crumbs[0], (tag) => tag === back)).toBe(true);
		expect(hasClass(crumbs[0], 'tt-screen')).toBe(true);
		const h1 = tags.find((tag) => tag.name === 'h1')!;
		expect(tags.indexOf(crumbs[0])).toBeLessThan(tags.indexOf(h1));
		const names = withDescendants(work).map((tag) => tag.name);
		for (const name of ['Field', 'Results', 'Statements', 'HowItWorks']) expect(names, name).toContain(name);
		expect(inside(work, (tag) => hasClass(tag, 'tt-work'))).toBe(true);
	});

	it('the heading is shared, and can take the focus as a view opens', () => {
		const h1 = tags.filter((tag) => tag.name === 'h1');
		expect(h1).toHaveLength(1);
		expect(h1[0].attributes.tabindex).toBe('-1');
		for (const view of views) expect(inside(view, (tag) => tag.name === 'h1')).toBe(false);
	});

	it('the words on the three buttons are the approved ones (two of them the owner, 2026-11-12)', () => {
		expect(TEXT.views).toEqual({ start: 'Start with your own figures', startEarly: 'Go to your own figures', back: 'Back to the introduction' });
		expect(SOURCE).toContain('{TEXT.views.start}');
		expect(SOURCE).toContain('{TEXT.views.startEarly}');
		expect(SOURCE).toContain('{TEXT.views.back}');
		for (const text of Object.values(TEXT.views)) {
			expect(BARRED.test(text)).toBe(false);
			expect(DASHES.test(text)).toBe(false);
		}
	});

	it('the address: #calculator opens the calculator, anything else the introduction', () => {
		expect(CALCULATOR_HASH).toBe('calculator');
		expect(viewOf('#calculator')).toBe('calculator');
		expect(viewOf('calculator')).toBe('calculator');
		expect(viewOf('')).toBe('intro');
		expect(viewOf('#')).toBe('intro');
		expect(viewOf('#calculator-x')).toBe('intro');
		expect(viewOf('#tt-results-heading')).toBe('intro');
	});

	describe('nothing is kept, and the address changes only after #', () => {
		const files = [...screenFiles('.svelte'), ...screenFiles('.ts')];

		it.each(files)('%s keeps nothing and makes no link', (name) => {
			const source = screenSource(name);
			for (const kept of [/\blocalStorage\b/, /\bsessionStorage\b/, /\bindexedDB\b/, /\bdocument\s*\.\s*cookie\b/, /\bpushState\b/, /\breplaceState\b/, /\blocation\s*\.\s*(href|assign|replace|search|pathname)\b/]) {
				expect(kept.test(source), `${name}: ${kept}`).toBe(false);
			}
			// A link only counts in markup, not in a comment that says why there is none.
			const markup = name.endsWith('.svelte') ? source.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<!--[\s\S]*?-->/g, '') : '';
			expect(/<a\b/.test(markup), `${name} has a link`).toBe(false);
			expect(/\bid=["']calculator["']/.test(source), `${name} has an element with the id calculator`).toBe(false);
		});

		it('the view is set from location.hash, and moved by it and by history.back() only', () => {
			expect(SOURCE).toContain('location.hash = CALCULATOR_HASH;');
			expect(SOURCE).toContain("location.hash = '';");
			expect(SOURCE).toContain('history.back();');
			expect(SOURCE).toContain("window.addEventListener('hashchange', changed);");
		});
	});
});
