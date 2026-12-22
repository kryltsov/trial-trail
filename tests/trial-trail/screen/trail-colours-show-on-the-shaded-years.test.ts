import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { hexLuminance, ratio } from '../lib/contrast.js';
import { screenSource } from '../lib/screen.js';

/**
 * The three trails' colours are at least 3:1 (WCAG 1.4.11) against the page and against the shaded
 * years, in light and in dark. The shading is the line colour at 0.6 over the page: #efefef in light on
 * the website's colours. The orange was #eb6834 in light, 2.78:1 on the shading; it is #d95926 now.
 */
const tool = screenSource('MortgageVsSuper.svelte');
const offline = readFileSync('src/trial-trail-offline/offline.css', 'utf8');
const light = (name: string) => new RegExp(`--tt-${name}: var\\(--tt-${name}-colour, (#[0-9a-f]{6})\\);`).exec(tool)![1];
const dark = (name: string) => new RegExp(`--tt-${name}-colour: (#[0-9a-f]{6});`).exec(offline)![1];
/** The page and the shaded years: light on the website's colours, dark on the offline file's. */
const LIGHT = ['#ffffff', '#efefef'];
const DARK = ['#0a0a0a', '#1c1c1c'];

describe("The trails' colours on the shaded years", () => {
	it('the shading is still the line colour at 0.6', () => {
		expect(screenSource('SimpleChart.svelte')).toMatch(/\.tt-band \{\s*fill: var\(--tt-line\);\s*opacity: 0\.6;/);
	});

	it('the colours', () => {
		expect(['super', 'offset', 'cushion'].map(light)).toEqual(['#2a78d6', '#d95926', '#a23a78']);
		expect(['super', 'offset', 'cushion'].map(dark)).toEqual(['#3987e5', '#d95926', '#d67cab']);
	});

	it.each(['super', 'offset', 'cushion'])('%s: at least 3:1 in light and in dark', (name) => {
		for (const behind of LIGHT) expect(ratio(hexLuminance(light(name)), hexLuminance(behind)), `light on ${behind}`).toBeGreaterThanOrEqual(3);
		for (const behind of DARK) expect(ratio(hexLuminance(dark(name)), hexLuminance(behind)), `dark on ${behind}`).toBeGreaterThanOrEqual(3);
	});

	it('paper has the light colours, whatever the screen had', () => {
		for (const name of ['super', 'offset', 'cushion']) expect(tool).toContain(`--tt-${name}: ${light(name)};`);
	});
});
