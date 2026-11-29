import { describe, it, expect } from 'vitest';
import { mediaBlocks, rulesIn, styleOf } from '../lib/markup.js';
import { screenFiles, screenSource } from '../lib/screen.js';

/**
 * The tool has one way to leave something off paper, and one way to show something on paper only
 * (step 3c's plan, "How paper is kept honest"):
 *
 * - `tt-screen` is left off paper, by one style rule in the tool's outer component;
 * - `tt-paper` is on paper only, by one style rule beside it.
 *
 * Since step 5n the page has two views, and the one not open carries `tt-view-off`. Its rule sits
 * beside the `tt-paper` one, on screen only: on paper both views are, so the sheet is the same
 * whichever view was open, and a view can never take a statement off paper.
 *
 * No other print rule hides anything. And the script that knows the browser is printing only
 * sizes the pictures and opens the folds: it never chooses what is shown. With both held,
 * `paper-keeps-required-statements` can tell what is on paper by reading the markup.
 */

/** A declaration that takes something off the page. */
const HIDES = /(^|;)\s*(display\s*:\s*none|visibility\s*:\s*(hidden|collapse)|content-visibility\s*:\s*hidden|opacity\s*:\s*0(\.0+)?(?![\d.])|(max-)?height\s*:\s*0(?![\d.])|font-size\s*:\s*0(?![\d.]))/;

const SCREEN_RULE = '.tt :global(.tt-screen)';
const PAPER_RULE = '.tt :global(.tt-paper)';
const VIEW_RULE = '.tt :global(.tt-view-off)';

/** The selectors of every rule in a component's print styles that hides something. */
export function hiddenOnPaper(source: string): string[] {
	return mediaBlocks(styleOf(source), /^print$/)
		.flatMap(rulesIn)
		.filter((rule) => HIDES.test(rule.declarations))
		.map((rule) => rule.selector);
}

/** Where a component's markup lets the printing flag choose what is shown. */
export function chosenByTheFlag(source: string): string[] {
	const markup = source.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '');
	const flag = '\\b(paper\\s*\\(|printing\\b)';
	const blocks = markup.match(new RegExp(`\\{[#:](?:if|else if|key|each)\\b[^}]*${flag}[^}]*\\}`, 'g')) ?? [];
	const marks = markup.match(new RegExp(`class:tt-(?:screen|paper)\\s*=\\s*\\{[^}]*${flag}[^}]*\\}`, 'g')) ?? [];
	return [...blocks, ...marks];
}

describe('Paper hides only what is marked', () => {
	const components = screenFiles('.svelte');

	it.each(components)('%s has no print rule that hides anything but tt-screen', (name) => {
		expect(hiddenOnPaper(screenSource(name)).filter((selector) => selector !== SCREEN_RULE)).toEqual([]);
	});

	it.each(components)('%s never lets the printing flag choose what is shown', (name) => {
		expect(chosenByTheFlag(screenSource(name))).toEqual([]);
	});

	it('the rule for tt-screen is written once, in the outer component, and so is the rule for tt-paper', () => {
		const holders = components.filter((name) => hiddenOnPaper(screenSource(name)).includes(SCREEN_RULE));
		expect(holders).toEqual(['MortgageVsSuper.svelte']);

		const css = styleOf(screenSource('MortgageVsSuper.svelte'));
		const offScreen = mediaBlocks(css, /^not print$/).flatMap(rulesIn);
		expect(offScreen.slice(0, 2)).toEqual([
			{ selector: PAPER_RULE, declarations: 'display: none;' },
			{ selector: VIEW_RULE, declarations: 'display: none;' }
		]);
		// Step 9 of the simple version (the owner, 2026-11-23): the empty calculator, on screen only, so
		// it can never take anything off paper. While a figure is still to set, the statements are hidden,
		// and the "Results" heading is hidden from sight only. ("How this calculator works" was hidden here
		// too until step 20, when the column's copy became paper only and its rule went.)
		expect(offScreen.slice(2, 4)).toEqual([
			{
				selector: ".tt-empty :global([data-block='limits']), .tt-empty :global([data-block='assumptions']), .tt-empty :global([data-block='rules'])",
				declarations: 'display: none;'
			},
			{ selector: '.tt-empty :global(#tt-results-heading)', declarations: expect.any(String) }
		]);
		// Step 10 of the simple version (the owner, 2026-11-23): the quieter look of "Before you start",
		// on the introduction and the calculator, on screen only, so paper keeps the introduction's box as
		// it was. Colour, size and border colour only: none of them can hide anything.
		expect(offScreen.slice(4).map((rule) => ({ selector: rule.selector, declarations: rule.declarations.replace(/\s+/g, ' ') }))).toEqual([
			{ selector: '.tt-quiet', declarations: 'border-color: var(--tt-line); color: var(--tt-muted); font-size: 0.9375rem;' },
			{ selector: '.tt-quiet h2', declarations: 'font-size: 1rem;' },
			// Step 21 (the owner, 2026-11-28): the lawful statement keeps the body colour in both quiet boxes.
			{ selector: '.tt-quiet .tt-lawful', declarations: 'color: var(--tt-fg);' }
		]);
		expect(offScreen[3].declarations.replace(/\s+/g, ' ')).toBe('position: absolute; width: 1px; height: 1px; margin: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap;');
		// Nothing else anywhere mentions tt-paper in a style, so nothing else can hide or show it.
		for (const name of components) {
			const mentions = styleOf(screenSource(name)).split('tt-paper').length - 1;
			expect(mentions, name).toBe(name === 'MortgageVsSuper.svelte' ? 1 : 0);
		}
	});

	it('the rule for tt-view-off is on screen only: no print rule, and no other component, mentions it (step 5n)', () => {
		for (const name of components) {
			const css = styleOf(screenSource(name));
			expect(mediaBlocks(css, /^print$/).some((block) => block.includes('tt-view-off')), name).toBe(false);
			expect(css.split('tt-view-off').length - 1, name).toBe(name === 'MortgageVsSuper.svelte' ? 1 : 0);
		}
	});

	it('no print rule sets the size or the margins of the sheet: those are the host\'s and the visitor\'s', () => {
		for (const name of components) expect(/@page\b/.test(styleOf(screenSource(name))), name).toBe(false);
	});

	describe('the checker sees what it must see', () => {
		const component = (css: string, markup = '') => `<script>let a = 1;</script>\n${markup}\n<style>\n${css}\n</style>`;

		it('a print rule that hides something is found, however it hides it', () => {
			expect(hiddenOnPaper(component('@media print { .tt-lawful { display: none; } }'))).toEqual(['.tt-lawful']);
			expect(hiddenOnPaper(component('@media print {\n\t.a { color: red; }\n\t.b,\n\t.c { margin: 0; visibility: hidden }\n}'))).toEqual(['.b, .c']);
			expect(hiddenOnPaper(component('@media print { .d { opacity: 0; } .e { height: 0 } }'))).toEqual(['.d', '.e']);
		});

		it('a rule that hides nothing, or hides on screen only, is not', () => {
			expect(hiddenOnPaper(component('@media print { .a { opacity: 0.5; height: 0.5rem; display: block; } }'))).toEqual([]);
			expect(hiddenOnPaper(component('.a { display: none; } @media (min-width: 40rem) { .b { display: none; } }'))).toEqual([]);
			expect(hiddenOnPaper(component('@media print { /* .a { display: none; } */ .b { margin: 0; } }'))).toEqual([]);
		});

		it('the printing flag in an if block or on a mark is found', () => {
			expect(chosenByTheFlag(component('', '{#if !paper()}<p>{a}</p>{/if}'))).toHaveLength(1);
			expect(chosenByTheFlag(component('', '{#if a}<p>{a}</p>{:else if printing}<p>{a}</p>{/if}'))).toHaveLength(1);
			expect(chosenByTheFlag(component('', '<p class:tt-screen={paper()}>{a}</p>'))).toHaveLength(1);
		});

		it('the flag sizing a picture is not', () => {
			expect(chosenByTheFlag(component('', '<svg width={paper() ? 640 : width}></svg>{#if drawn > 0}<p>{a}</p>{/if}'))).toEqual([]);
		});
	});
});
