import { describe, it, expect } from 'vitest';
import { FACTS, factsFrom } from '$lib/trial-trail/mortgage-vs-super/screen/facts.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { theWorkedExample } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { RULES_2026_27 } from '$lib/trial-trail/rules/2026-27.js';
import type { Rules } from '$lib/trial-trail/rules/types.js';
import { screenSource } from '../lib/screen.js';

/**
 * Step 21 of the simple version (the ASIC check, approved by the owner 2026-11-28): the
 * TTR line in "How the sums are done" (step 17's S1) states the preset, the most the law allows, and
 * is now followed by the sentence that explains it, already approved in "How this calculator works"
 * (step 17's H1), word for word (ASIC Instrument 2022/603, 7(1)(e) and (g): the preset explained with
 * the result). Since step 20 How is in the walk, not under the results. The sentence is typed once,
 * in text.ts, and both places read it from there.
 */
const WHY = 'The maximum is used because it shows how few years super could take; any amount from 4% to 10% a year is allowed while you work, and smaller payments would take more years.';

const moved: Rules = {
	...RULES_2026_27,
	ttrMinimumDraw: { ...RULES_2026_27.ttrMinimumDraw, value: 0.05 },
	ttrMaximumDraw: { ...RULES_2026_27.ttrMaximumDraw, value: 0.12 }
};

const ttrLine = (facts: typeof FACTS) => TEXT.statements.assumptions.sums(facts).find((line) => line.includes('transition-to-retirement pension'))!;
const howLast = (facts: typeof FACTS) => TEXT.how.steps(theWorkedExample(), facts).at(-1)!.text;

describe('"How the sums are done" says why the TTR maximum is used', () => {
	it('the TTR line ends with the sentence', () => {
		expect(ttrLine(FACTS).endsWith(`From 65, what is still owed is paid in one payment. ${WHY}`)).toBe(true);
	});

	it('the sentence is the one in "How this calculator works", which ends with it as before', () => {
		expect(howLast(FACTS).endsWith(` ${WHY}`)).toBe(true);
	});

	it('its shares are read from the rules, in both places', () => {
		const facts = factsFrom(moved);
		const why = WHY.replace('4% to 10%', '5% to 12%');
		expect(ttrLine(facts).endsWith(` ${why}`)).toBe(true);
		expect(howLast(facts).endsWith(` ${why}`)).toBe(true);
	});

	it('the sentence is typed once in text.ts', () => {
		const source = screenSource('text.ts');
		expect(source.split('The maximum is used because it shows how few years super could take').length - 1).toBe(1);
	});
});
