import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it, expect } from 'vitest';
import { FACTS } from '$lib/trial-trail/mortgage-vs-super/screen/facts.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { PAGE_TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/page-text.js';
import { screenFiles, screenSource } from '../lib/screen.js';

/**
 * Step 21 of the simple version (the ASIC check, NEW words approved by the owner
 * 2026-11-28): the wage-growth hint and its drawer said the baseline is "not YEETF's estimate". The
 * tool names no host (anyone can run its code), so both now say "not this calculator's estimate".
 *
 * The one other place inside the tool that names YEETF is the offline file's note on where it comes
 * from (`TEXT.local.from`), left for the owner. Any new one fails here.
 */
describe('The wage-growth baseline is "not this calculator\'s estimate"', () => {
	it('the hint', () => {
		expect(TEXT.fields.wageGrowth.hint).toBe("How fast pay rises each year. 3.7% is ASIC's standard figure, not this calculator's estimate. You can set your own.");
	});

	it('the drawer', () => {
		const drawer = TEXT.fields.wageGrowth.drawer(FACTS).map((para) => para.text);
		expect(drawer).toContain(
			"The baseline, 3.7% a year, is not this calculator's estimate. It is the rate ASIC sets for calculators like this one, and it reflects the long-term forecast of wage growth in the Australian Government's 2023 Intergenerational Report. Over the 20 years to 2026 wages grew about 3.0% a year."
		);
	});

	it('no word a visitor reads in the tool names YEETF, but the offline file\'s note on where it comes from', () => {
		expect(TEXT.local.from(null)).toContain('by YEETF');
		const named = [...screenFiles('.ts'), ...screenFiles('.svelte')].flatMap((name) =>
			screenSource(name)
				.split('\n')
				.filter((line) => /YEETF/.test(line))
				// Code comments are for the code's readers, not a visitor.
				.filter((line) => !/^\s*(\/\/|\*|\/\*|<!--)/.test(line))
				.map((line) => `${name}: ${line.trim()}`)
		);
		expect(named).toEqual(["text.ts: `It comes from Trial Trail, by YEETF. Its source code and every release of this file are published at github.com/kryltsov/trial-trail. This copy: ${release ?? 'a development build, not a release'}.`,"]);
		expect(JSON.stringify(PAGE_TEXT)).not.toContain('YEETF');
		// The offline build's own files.
		const offline = join(process.cwd(), 'src', 'trial-trail-offline');
		for (const name of readdirSync(offline)) {
			expect(readFileSync(join(offline, name), 'utf8'), name).not.toMatch(/YEETF/i);
		}
	});
});
