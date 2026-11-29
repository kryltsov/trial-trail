import { describe, it, expect } from 'vitest';
import { allTags, hasClass, withDescendants, type Tag } from '../lib/markup.js';
import { screenSource } from '../lib/screen.js';

/**
 * "Before you start" on the calculator sits after the results (step 8 of the simple version, the
 * owner, 2026-11-22), so the drawer and the results both start at the top: in the results column,
 * after "About this run", fully open (no fold), at every width. Since step 16 (the owner,
 * 2026-11-25) it ends the results column, after the statements and "How this calculator works".
 * On the introduction it was before the way in; since step 10 (the owner, 2026-11-23) it is a part of its own after the way in, and
 * on paper, where the way in is not, it still follows the introduction's words.
 *
 * The calculator's is a copy, on screen only: the one on paper is the introduction's, in the place
 * paper has always had it (`paper-keeps-required-statements.test.ts` holds it there). So the copy
 * carries the same words, from the same entries, as the one on paper.
 */

const SOURCE = screenSource('MortgageVsSuper.svelte');
const tags = allTags(SOURCE);
const block = (name: string) => tags.filter((tag) => tag.attributes['data-block'] === name);
const part = (view: string, name: string) => tags.find((tag) => tag.attributes['data-view'] === view && tag.attributes['data-part'] === name)!;

/** A block's markup with its attributes and classes left out: the words and how they are drawn. */
function wordsOf(source: string, opening: string): string {
	const start = source.indexOf(opening);
	let depth = 0;
	let at = start;
	const tag = /<\/?div\b[^>]*>/g;
	tag.lastIndex = start;
	let m: RegExpExecArray | null;
	while ((m = tag.exec(source))) {
		depth += m[0].startsWith('</') ? -1 : 1;
		if (depth === 0) {
			at = tag.lastIndex;
			break;
		}
	}
	return source
		.slice(start, at)
		.replace(/<!--[\s\S]*?-->/g, '')
		.replace(/<(\w+)[^>]*>/g, '<$1>')
		.replace(/\s+/g, ' ');
}

describe('"Before you start" after the results on the calculator', () => {
	// Step 8b: the statements and "How this calculator works" ended the results column, after the copy.
	// Step 16: the copy ends it, after them; they follow "About this run" directly.
	it('is last in the results column, after "About this run" (the second part of the results), the statements and "How this calculator works"', () => {
		const results = tags.find((tag) => tag.attributes['data-column'] === 'results')!;
		// Since step 12 what follows the first part of the results is in one box, `.tt-after`.
		const children = results.children.flatMap((child) => (hasClass(child, 'tt-after') ? child.children : [child]));
		const copy = block('before-calculator');
		expect(copy).toHaveLength(1);
		expect(children.at(-1)).toBe(copy[0]);
		expect(children.slice(-3, -1).map((child) => child.name)).toEqual(['Statements', 'HowItWorks']);
		expect(children.at(-4)!.name).toBe('Results');
		expect(children.at(-4)!.attributes.part).toBe('more');
		expect(screenSource('Results.svelte')).toMatch(/part === 'more'[\s\S]*data-block="about"/);
	});

	it('is not above the results on the calculator: nothing in the calculator before the results holds it', () => {
		const work = part('calculator', 'work');
		const order = withDescendants(work).map((tag: Tag) => (tag.attributes['data-block'] === 'before-calculator' ? 'before' : tag.name === 'Results' ? `results ${tag.attributes.part}` : null)).filter(Boolean);
		expect(order).toEqual(['results head', 'results more', 'before']);
		expect(withDescendants(part('calculator', 'back')).some((tag) => String(tag.attributes['data-block']).startsWith('before'))).toBe(false);
	});

	it('is fully open: no fold, no button around it', () => {
		const copy = withDescendants(block('before-calculator')[0]);
		expect(copy.some((tag) => ['details', 'summary', 'button'].includes(tag.name))).toBe(false);
	});

	it('on the introduction it follows the way in, in a part of its own (step 10), so on paper it follows the words', () => {
		const words = part('intro', 'words');
		const start = part('intro', 'start');
		const before = part('intro', 'before');
		expect(before.children).toEqual([block('before')[0]]);
		const order = tags.filter((tag) => tag === words || tag === start || tag === before);
		expect(order).toEqual([words, start, before]);
		// The way in is off paper, so a sheet has the words, then "Before you start", as before.
		expect(hasClass(start, 'tt-screen')).toBe(true);
		expect(hasClass(before, 'tt-screen')).toBe(false);
	});

	it('the copy is off paper and the introduction one is on it', () => {
		expect(hasClass(block('before-calculator')[0], 'tt-screen')).toBe(true);
		expect(hasClass(block('before')[0], 'tt-screen')).toBe(false);
	});

	// Step 20 of the simple version (the owner, 2026-11-28): the copy has two forms. With no results it
	// has the same words as the introduction, from the same entries, as before; with results its heading
	// is "About this calculator" and it keeps only "What it is for" and "What it is not". So the copy is
	// read in each form, and the first is still compared word for word with the introduction's.
	// Step 21 (the owner, 2026-11-28): the copy's tag binds `tt-quiet` to no results, and with results
	// its items are `aboutItems` ("They are listed above."), so each form's branch is read here.
	it('the copy has the same words as the introduction, from the same entries, while there are no results', () => {
		const original = wordsOf(SOURCE, '<div class="tt-before tt-quiet" data-block="before">');
		const copy = wordsOf(SOURCE, '<div class="tt-before-again tt-screen" class:tt-quiet={!outcome.ok} data-block="before-calculator">');
		expect(original).toContain('{page.before.heading}');
		expect(original).toContain('{LAWFUL_STATEMENT}');
		// With no results: the heading's no-results branch, the items' no-results branch, and what sits inside `{#if !outcome.ok}`.
		const noResults = copy
			.replace('{outcome.ok ? page.before.withResults : page.before.heading}', '{page.before.heading}')
			.replace('{#each outcome.ok ? page.before.aboutItems : page.before.items as item (item.lead)}', '{#each page.before.items as item (item.lead)}')
			.replace(/ ?\{#if !outcome\.ok\}/, '')
			.replace(/ ?\{\/if\}/, '');
		expect(noResults).toBe(original);
	});

	it('with results, the copy is "About this calculator" with the two items only, from the same entries', () => {
		const copy = wordsOf(SOURCE, '<div class="tt-before-again tt-screen" class:tt-quiet={!outcome.ok} data-block="before-calculator">');
		const withResults = copy
			.replace('{outcome.ok ? page.before.withResults : page.before.heading}', '{page.before.withResults}')
			.replace('{#each outcome.ok ? page.before.aboutItems : page.before.items as item (item.lead)}', '{#each page.before.aboutItems as item (item.lead)}')
			.replace(/ ?\{#if !outcome\.ok\}[\s\S]*?\{\/if\}/, '')
			.trim();
		expect(withResults).toBe('<div> <h2>{page.before.withResults}</h2> {#each page.before.aboutItems as item (item.lead)} <p><strong>{item.lead}</strong> {item.text}</p> {/each} </div>');
	});
});
