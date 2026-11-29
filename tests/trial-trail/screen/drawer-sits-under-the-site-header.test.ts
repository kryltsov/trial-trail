import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { containerBlocks, rulesIn, styleOf } from '../lib/markup.js';
import { screenSource } from '../lib/screen.js';

/**
 * On the website the controls drawer sits below the site's fixed header and reaches the window's
 * right edge (step 8b of the simple version, the owner, 2026-11-22). Since step 12 (the owner's
 * option D, 2026-11-23) it moves with the page, and what is held just below the header is its band
 * ("Close" and the part's heading); until then the whole drawer was held there, to the window's foot. The tool knows nothing of the site: the page tells it how tall the header is
 * (`--tt-header`) and how wide its right-hand margin is (`--tt-gutter-right`), and the offline file
 * tells it there is no header.
 *
 * The geometry itself, drawn by a browser, is checked in the offline file at 1280, 1600 and 2400
 * (`drawer-at-the-window-edge-in-the-offline-file.test.ts`); on the website, where a server is
 * needed, the step 8b picture script measures it and the report gives the figures.
 */
const read = (...path: string[]) => readFileSync(join(process.cwd(), ...path), 'utf8').replace(/\r\n/g, '\n');
const OFFLINE = read('src', 'trial-trail-offline', 'offline.css');
const [wide] = containerBlocks(styleOf(screenSource('MortgageVsSuper.svelte')), /^tt \(min-width: 62rem\)$/);
const drawer = rulesIn(wide)
	.filter((rule) => rule.selector === '.tt-fields')
	.map((rule) => rule.declarations)
	.join(' ');

describe('The drawer under the site header, to the window\'s edge', () => {
	it('the offline file has no header, and names its own margin', () => {
		const main = /\nmain \{([^}]*)\}/.exec(OFFLINE)?.[1] ?? '';
		expect(main).toMatch(/--tt-header: 0px;/);
		expect(main).toMatch(/padding: 2rem 1\.5rem 3rem;/);
		expect(main).toMatch(/--tt-gutter-right: 1\.5rem;/);
		expect(main).toMatch(/overflow-x: clip;/);
	});

	it('the drawer\'s band is held from below the header; the drawer reaches across the margin', () => {
		expect(drawer).not.toMatch(/position: sticky/);
		expect(drawer).toMatch(/margin-right: calc\(-1 \* var\(--tt-gutter-right, 0px\)\);/);
		for (const band of ['.tt-drawer-top', '.tt-fields section > h2']) {
			const rule = rulesIn(wide)
				.filter((r) => r.selector === band)
				.map((r) => r.declarations)
				.join(' ');
			expect(rule, band).toMatch(/position: sticky;/);
			expect(rule, band).toMatch(/top: var\(--tt-header, 0px\);/);
		}
	});

	it('it is never fixed: some browsers make a size container the frame for anything fixed', () => {
		expect(styleOf(screenSource('MortgageVsSuper.svelte'))).not.toMatch(/position:\s*fixed/);
	});
});
