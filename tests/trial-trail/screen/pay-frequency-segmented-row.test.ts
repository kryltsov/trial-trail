import { describe, it, expect } from 'vitest';
import { allTags, containerBlocks, outsideAtRules, rulesIn, styleOf } from '../lib/markup.js';
import { screenSource } from '../lib/screen.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';

/**
 * "How often you are paid" as one row of two parts on a wide screen (step 8b of the simple version,
 * the owner, 2026-11-22: two, Monthly and Fortnightly, since the calculator has no weekly pay). The
 * controls are the same radio buttons, with the same ids, name and words: only their look changes,
 * and only in the width rule, so a phone is as before. Each button is laid over its part, unseen
 * but whole, so a click, the arrow keys and a screen reader work as they did.
 */
const SOURCE = screenSource('MortgageVsSuper.svelte');
const CSS = styleOf(SOURCE);
const [wide] = containerBlocks(CSS, /^tt \(min-width: 62rem\)$/);
const rule = (selector: string) =>
	rulesIn(wide)
		.filter((r) => r.selector === selector)
		.map((r) => r.declarations)
		.join(' ');

describe('"How often you are paid" as a segmented row', () => {
	it('still two radio inputs, one name, the same ids, inside labels with the same words', () => {
		const snippet = SOURCE.slice(SOURCE.indexOf('{#snippet payOften()}'), SOURCE.indexOf('{/snippet}'));
		expect(snippet).toContain('<label><input type="radio" name="tt-frequency" id="tt-frequency-{option}" value={option} bind:group={frequency} /> {TEXT.pay.options[option]}</label>');
		expect(SOURCE).toContain("const FREQUENCIES: PayFrequency[] = ['monthly', 'fortnightly'];");
		expect(TEXT.pay.options).toEqual({ monthly: 'Monthly', fortnightly: 'Fortnightly' });
		expect(TEXT.pay.legend).toBe('How often you are paid');
		const fieldset = allTags(SOURCE).find((tag) => tag.name === 'fieldset');
		expect(fieldset?.classes).toContain('tt-often');
	});

	it('one row of equal parts, each button over its part, unseen but whole', () => {
		expect(rule('.tt-often')).toMatch(/display: flex;/);
		expect(rule('.tt-often label')).toMatch(/flex: 1;/);
		const input = rule('.tt-often input');
		expect(input).toMatch(/position: absolute;/);
		expect(input).toMatch(/inset: 0;/);
		expect(input).toMatch(/opacity: 0;/);
		expect(input).not.toMatch(/display: none|visibility: hidden/);
	});

	it('the chosen part filled, and the focus ringed', () => {
		expect(rule('.tt-often label:has(input:checked)')).toMatch(/background: var\(--tt-fg\);/);
		expect(rule('.tt-often label:has(input:focus-visible)')).toMatch(/outline: 2px solid var\(--tt-fg\);/);
	});

	it('outside the width rule nothing hides a button: a phone is as before', () => {
		const plain = rulesIn(outsideAtRules(CSS)).filter((r) => r.selector.startsWith('.tt-often'));
		for (const r of plain) expect(r.declarations, r.selector).not.toMatch(/opacity|position: absolute/);
	});
});
