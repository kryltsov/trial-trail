import { describe, it, expect } from 'vitest';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { allTags, rulesIn, styleOf } from '../lib/markup.js';
import { screenSource } from '../lib/screen.js';

/**
 * The walk has no steps (step 13 of the simple version, the owner, 2026-11-23 and 24): each of the
 * four tabs shows that example's whole result in one scroll, as the calculator shows it. Back, Next
 * and the step count went (the owner's explicit removal), and with them the step's place, its title
 * in the dialog's name and the dialog's description. The dialog is named by the button's words, a
 * newly chosen tab starts at its top, only the chosen example is drawn, and the top (title, Close,
 * tabs) stays while only the result scrolls, on every width: the phone's one-page scroll of step 11
 * went with the step descriptions that made it needed.
 */
describe('The walk is one scroll, with no steps', () => {
	const source = screenSource('Explainer.svelte');
	const script = /<script[^>]*>([\s\S]*?)<\/script>/.exec(source)?.[1] ?? '';
	const css = styleOf(source);
	const tags = allTags(source);

	it('has no Back, Next or count, and nothing that kept a step', () => {
		expect(script).toContain('async function switchTo');
		for (const gone of ['tt-explainer-move', 'tt-explainer-count', 'tt-explainer-foot', 'data-count', 'data-step', 'tt-explainer-fixed', 'tt-explainer-paragraph']) {
			expect(source, gone).not.toContain(gone);
		}
		expect(script).not.toMatch(/\blet at\b|\bfunction move\b|\bwalkSteps\b/);
		expect(tags.filter((tag) => tag.name === 'button')).toEqual([]);
		expect(tags.filter((tag) => tag.name === 'Dialog.Description')).toEqual([]);
		for (const gone of ['back', 'next', 'count']) expect(gone in TEXT.walk, gone).toBe(false);
	});

	it("is named by the button's words", () => {
		expect(source).toContain('<Dialog.Title class="tt-drawer-title">{words.button}</Dialog.Title>');
		expect(TEXT.walk.button).toBe('Walk through the examples');
	});

	it('draws the chosen example whole, and a newly chosen tab starts at its top', () => {
		expect(source).toMatch(/\{#if String\(n\) === example\}\s*<Results part="walk" \{note\}/);
		expect(source).toMatch(/async function switchTo\(value: string\) \{\s*example = value;\s*await tick\(\);\s*if \(body\) body\.scrollTop = 0;\s*\}/);
	});

	it('keeps the top in place and scrolls only the result, on every width', () => {
		// No phone rule taking the top apart or making the whole drawer the scroll (step 11's, gone).
		expect(css).not.toMatch(/@media \(max-width: 639\.98px\)/);
		const contents = rulesIn(css).filter((rule) => rule.declarations.includes('display: contents'));
		expect(contents.map((rule) => rule.selector)).toEqual([':global(.tt-explainer-tabs)']);
		// The body is `Drawer.svelte`'s `.tt-drawer-body`: it scrolls, under a top that keeps its height.
		const drawer = rulesIn(styleOf(screenSource('Drawer.svelte')));
		expect(drawer.find((rule) => rule.selector === ':global(.tt-drawer-body)')?.declarations).toContain('overflow-y: auto;');
		expect(drawer.find((rule) => rule.selector === ':global(.tt-drawer-top)')?.declarations).toContain('flex: none;');
		expect(source).toMatch(/<div class="tt-drawer-body" bind:this=\{body\}>/);
	});

	it('sets no style attribute', () => {
		expect(source).not.toMatch(/\sstyle=/);
	});
});
