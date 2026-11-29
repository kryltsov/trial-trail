import { describe, it, expect } from 'vitest';
import { containerBlocks, mediaBlocks, outsideAtRules, rulesIn, styleOf } from '../lib/markup.js';
import { screenSource } from '../lib/screen.js';

/**
 * The drawer in two columns (step 14 of the simple version, the owner, 2026-11-25), as the
 * calculator's styles write it. While the script says it fits (`tt-whole`, measured), "Your own
 * figures" and "Assumptions" sit side by side, each as wide as the one-column drawer, and the drawer
 * is held whole below the header. Its rules are only in the wide rule and only under `tt-whole`, so
 * without it the drawer is step 12's one column; its column waits for the slide as the one-column
 * drawer's does; paper puts the halves back one after the other; nothing is `position: fixed` (the
 * tool's size container would make it the frame for anything fixed inside it).
 */
const SOURCE = screenSource('MortgageVsSuper.svelte');
const CSS = styleOf(SOURCE);
const [wide] = containerBlocks(CSS, /^tt \(min-width: 62rem\)$/);
const [paper] = mediaBlocks(CSS, /^print$/);
const ruleIn = (block: string, selector: string) =>
	rulesIn(block)
		.filter((r) => r.selector === selector)
		.map((r) => r.declarations.replace(/\s+/g, ' '))
		.join(' ');

const COLUMN = ".tt[data-open-view='calculator'] .tt-inner:not(.tt-shut) .tt-frame.tt-whole";
const DRAWER = '.tt-whole .tt-fields';
const SECOND = '.tt-whole .tt-fields section + section';
const SECOND_BAND = '.tt-whole .tt-fields section + section > h2';

describe('The drawer in two columns', () => {
	it('the script sets `tt-whole` on the frame, from its measure', () => {
		expect(SOURCE).toMatch(/class:tt-whole=\{whole\}/);
		expect(SOURCE).toMatch(/const whole = \$derived\(wholeFits && !printing && view === 'calculator'\);/);
		// Nothing in the results is held beside it.
		expect(SOURCE).toMatch(/view === 'calculator' && !whole \? holdFits : 'none'/);
	});

	it('its column is twice the one-column drawer, and only while the drawer is not shut, so it waits for the slide', () => {
		expect(ruleIn(wide, COLUMN)).toBe('grid-template-columns: minmax(0, 1fr) calc(2 * var(--tt-drawer) - var(--tt-gutter-right, 0px));');
		expect(ruleIn(wide, ".tt[data-open-view='calculator'] .tt-shut .tt-frame")).toMatch(/grid-template-columns 0s var\(--tt-slide\)/);
	});

	it('held whole below the header; two halves, the left exactly the one-column drawer\'s width, the right 1 px wider', () => {
		const drawer = ruleIn(wide, DRAWER);
		expect(drawer).toMatch(/position: sticky;/);
		expect(drawer).toMatch(/top: var\(--tt-header, 0px\);/);
		expect(drawer).toMatch(/display: grid;/);
		expect(drawer).toMatch(/grid-template-columns: calc\(var\(--tt-drawer\) - 3rem - 1px\) calc\(var\(--tt-drawer\) - 3rem\);/);
		expect(drawer).toMatch(/column-gap: 3rem;/);
		expect(drawer).not.toMatch(/overflow|max-height|(^|\s)height:/);
		// The one-column drawer's padding (1.5rem each side) and its 1 px edge, which the left half's width leaves out.
		expect(ruleIn(wide, '.tt-fields')).toMatch(/padding: 0 1\.5rem 1\.5rem;/);
		expect(ruleIn(wide, '.tt-fields')).toMatch(/border-left: 1px solid var\(--tt-line\);/);
	});

	it('"Close" across the top, the halves below it side by side, their heading bands level', () => {
		expect(ruleIn(wide, '.tt-whole .tt-drawer-top')).toBe('grid-column: 1 / -1; grid-row: 1;');
		expect(ruleIn(wide, '.tt-whole .tt-fields > section')).toBe('grid-row: 2;');
		expect(ruleIn(wide, SECOND)).toBe('margin-top: 0;');
		expect(ruleIn(wide, SECOND_BAND)).toBe('margin-left: calc(-1.5rem + 1px);');
	});

	it('no rule names `tt-whole` outside the wide rule and paper', () => {
		expect(outsideAtRules(CSS)).not.toContain('tt-whole');
	});

	it('on paper the halves are one after the other, static, with no line between them', () => {
		const drawer = ruleIn(paper, DRAWER);
		expect(drawer).toMatch(/position: static;/);
		expect(drawer).toMatch(/display: block;/);
		expect(drawer).toMatch(/background: none;/);
		expect(ruleIn(paper, SECOND)).toBe('margin-top: 1rem;');
		expect(ruleIn(paper, SECOND_BAND)).toBe('margin-left: 0;');
		expect(CSS.indexOf('@media print')).toBeGreaterThan(CSS.indexOf('@container tt (min-width: 62rem)'));
	});

	it('nothing is position: fixed', () => {
		expect(CSS).not.toMatch(/position\s*:\s*fixed/);
	});
});
