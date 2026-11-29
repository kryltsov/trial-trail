import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { mediaBlocks, rulesIn, styleOf } from '../lib/markup.js';
import { hexLuminance, oklchLuminance, ratio } from '../lib/contrast.js';
import { screenSource } from '../lib/screen.js';

/**
 * "Before you start" after the results is in slightly smaller and lighter text than the
 * introduction's (step 8 of the simple version, the owner, 2026-11-22): 0.9375rem against 1rem, in
 * the tool's muted colour against its ordinary one. ASIC Instrument 2022/603, 7(1)(f), asks for its
 * statements to be clear and prominent, so the muted colour keeps a contrast of at least 4.5:1
 * against the background, in light and in dark: in the offline file (`offline.css`, which copies
 * the hosting website's values), and with the tool's own fallback colours.
 *
 * Since step 10 (the owner, 2026-11-23) the introduction's box takes the same look on screen, by the
 * same class, `tt-quiet`, in the screen-only rules; its lawful statement keeps the body colour, as
 * there it is the one copy near the four examples. On paper the introduction's box is as it was.
 *
 * Worked out from the colour values here; `controls-drawer-in-the-offline-file.test.ts` measures the
 * colours the browser actually draws.
 */

const SOURCE = screenSource('MortgageVsSuper.svelte');
const CSS = styleOf(SOURCE);
const rule = (selector: string) => rulesIn(CSS).find((r) => r.selector === selector)?.declarations ?? '';
const SCREEN = mediaBlocks(CSS, /^not print$/).flatMap(rulesIn);
const onScreen = (selector: string) => SCREEN.find((r) => r.selector === selector)?.declarations ?? '';
const read = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');

/** The value of a custom property in the first block that the selector opens. */
function token(css: string, opening: string, name: string): string {
	const from = css.indexOf(opening);
	expect(from, opening).toBeGreaterThanOrEqual(0);
	const value = new RegExp(`${name}:\\s*([^;]+);`).exec(css.slice(from))?.[1];
	if (!value) throw new Error(`${name} not found after ${opening}`);
	return value.trim();
}

describe('"Before you start" after the results: smaller, lighter, and still 4.5:1', () => {
	it('is smaller and lighter, on screen, on the calculator and (since step 10) on the introduction', () => {
		expect(onScreen('.tt-quiet')).toMatch(/(^|\s)color: var\(--tt-muted\);/);
		expect(onScreen('.tt-quiet')).toMatch(/font-size: 0\.9375rem;/);
		expect(onScreen('.tt-quiet h2')).toMatch(/font-size: 1rem;/);
		// Step 21 (the owner, 2026-11-28): the calculator's copy is quiet while there are no results; with
		// results ("About this calculator") it is in the page's normal text
		// (`about-this-calculator-in-the-body-look-in-the-offline-file.test.ts`).
		expect(SOURCE).toContain('<div class="tt-before-again tt-screen" class:tt-quiet={!outcome.ok} data-block="before-calculator">');
		expect(SOURCE).toContain('<div class="tt-before tt-quiet" data-block="before">');
		// The introduction's lawful statement keeps the body colour, and since step 21 (the owner,
		// 2026-11-28) so does the calculator's while there are no results: one rule for both quiet boxes.
		expect(onScreen('.tt-quiet .tt-lawful')).toBe('color: var(--tt-fg);');
		// Paper: the introduction's box as before, in the body colour and size.
		expect(rule('.tt-before')).not.toMatch(/color|font-size/);
		expect(rule('.tt-before h2')).toMatch(/font-size: 1\.0625rem;/);
	});

	it('the muted colour reads the host\'s, with the tool\'s own to fall back on', () => {
		expect(rule('.tt')).toMatch(/--tt-muted: var\(--muted-foreground, #595959\);/);
		expect(rule('.tt')).toMatch(/--tt-bg: var\(--background, #fff\);/);
	});

	const offline = read('src/trial-trail-offline/offline.css');
	const pairs: [string, string, string][] = [
		['the offline file, light', token(offline, ':root {', '--muted-foreground'), token(offline, ':root {', '--background')],
		['the offline file, dark', token(offline, '@media (prefers-color-scheme: dark)', '--muted-foreground'), token(offline, '@media (prefers-color-scheme: dark)', '--background')]
	];

	it.each(pairs)('%s: at least 4.5:1', (_where, muted, background) => {
		const measured = ratio(oklchLuminance(muted), oklchLuminance(background));
		expect(measured).toBeGreaterThanOrEqual(4.5);
	});

	it('the values measured: 4.73:1 light, 7.63:1 dark, 7.00:1 with the fallback colours', () => {
		expect(ratio(oklchLuminance(pairs[0][1]), oklchLuminance(pairs[0][2])).toFixed(2)).toBe('4.73');
		expect(ratio(oklchLuminance(pairs[1][1]), oklchLuminance(pairs[1][2])).toFixed(2)).toBe('7.63');
		expect(ratio(hexLuminance('#595959'), hexLuminance('#ffffff')).toFixed(2)).toBe('7.00');
	});
});
