import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { factsFrom, rateTodayFacts, type Facts } from '$lib/trial-trail/mortgage-vs-super/screen/facts.js';
import { RATE_TODAY, type RateToday } from '$lib/trial-trail/mortgage-vs-super/rate-today.js';
import { RULES_2026_27 } from '$lib/trial-trail/rules/2026-27.js';
import type { Rules } from '$lib/trial-trail/rules/types.js';

/**
 * Step 5c (the plan, F61 items 15 to 19): the owner's words go in as approved, and every figure in
 * them is read, never typed. The law's figures (60, 65, 4%, 10%, 12%) come from the dated rules
 * file; the package of $112,000 is worked out from $100,000; the latest loan rate, its month, the
 * cash rate moves since and the day they were read come from one dated fact (`rate-today.ts`).
 * Each is checked by changing the source and seeing the sentence follow.
 */
const facts = factsFrom();
const para = (id: keyof typeof TEXT.fields, f: Facts, n: number) => TEXT.fields[id].drawer(f)[n].text;
const todaysRate = (f: Facts) => TEXT.fields.loanRate.drawer(f).find((p) => p.lead === "Today's rate.")!.text;
const whyBaseline = (f: Facts) => TEXT.fields.loanRate.drawer(f).find((p) => p.lead === 'Why the baseline is offered.')!.text;

/** The rules file with every figure these sentences quote moved, so a typed figure would show. */
const moved: Rules = {
	...RULES_2026_27,
	preservationAge: { ...RULES_2026_27.preservationAge, value: 61 },
	unrestrictedAccessAge: { ...RULES_2026_27.unrestrictedAccessAge, value: 66 },
	ttrMinimumDraw: { ...RULES_2026_27.ttrMinimumDraw, value: 0.05 },
	ttrMaximumDraw: { ...RULES_2026_27.ttrMaximumDraw, value: 0.12 },
	superGuaranteeRate: { ...RULES_2026_27.superGuaranteeRate, value: 0.115 }
};

describe('Step 5c: the approved words, as the page shows them', () => {
	it('item 15: "What it is for"', () => {
		expect(TEXT.page.before.items[0]).toEqual({
			lead: 'What it is for.',
			// The owner's change to these words, 2026-11-08 (step 5f, N23): the headline names the month.
			text: 'Comparing two places for the same part of your pay: your mortgage offset, after income tax, or super, by salary sacrifice, taxed at 15% on the way in. For each, it shows when it could pay off your home loan and what it adds up to, under figures and assumptions you set. With an optional cushion, it also follows a third trail: your offset first, up to the amount you choose, then super.'
		});
	});

	// Step 4 of the simple version: the target age drawer (item 16) and the super balance field
	// (item 18) are gone.

	it('item 19: "Today\'s rate", and the sentence added to "Why the baseline is offered"', () => {
		expect(todaysRate(facts)).toBe(
			"The average rate borrowers paid in August 2026 was 6.2%. That was the latest month the RBA had published when these figures were checked on 5 November 2026, and it is the same figure as the high. Since then the RBA has raised its cash rate target twice, by 0.25 percentage points on 30 September and again on 4 November 2026, to 4.85%. If lenders pass both rises on in full, variable rates go up by about 0.5 percentage points, above the high. A later month can be higher or lower, and you can type your own loan's rate."
		);
		expect(whyBaseline(facts)).toContain('Borrowers were paying 6.2% that month. The RBA has raised the cash rate twice since then. So the high is about');
	});
});

describe('Step 5c: the law\'s figures are read from the rules file', () => {
	const f = factsFrom(moved);

	it('the 4% is in the rules file beside the 10%, with its source and the day it was checked', () => {
		expect(RULES_2026_27.ttrMinimumDraw.value).toBe(0.04);
		expect(RULES_2026_27.ttrMinimumDraw.source).toContain('Superannuation Industry (Supervision) Regulations 1994, Schedule 7');
		expect(RULES_2026_27.ttrMinimumDraw.checked).toBe('2026-11-07');
		expect(facts.ttrMinimum).toBe('4%');
	});

	it('the retirement age drawer follows 60 and 67', () => {
		expect(para('retirementAge', f, 2)).toContain('It cannot be under 61.');
		expect(para('retirementAge', { ...f, assumedRetirementAge: '68' }, 1)).toContain('Left blank, the calculator uses 68');
	});

	it('the salary drawer follows the 12%, and the package is worked out from the salary', () => {
		expect(TEXT.payForm.salary.drawer(f)[0].text).toContain('a package of $111,500 with 11.5% super is a salary of $100,000.');
		expect(TEXT.payForm.salary.drawer(facts)[0].text).toContain('a package of $112,000 with 12% super is a salary of $100,000.');
	});
});

describe('Step 5c: today\'s rate is read from one dated fact', () => {
	const withFact = (today: RateToday): Facts => ({ ...facts, rateToday: rateTodayFacts(today) });

	it('the fact holds what the RBA\'s pages showed on the day they were read', () => {
		expect(RATE_TODAY).toMatchObject({
			month: { year: 2026, month: 8 },
			rate: 0.062,
			movesSince: [
				{ effective: '2026-09-30', change: 0.0025 },
				{ effective: '2026-11-04', change: 0.0025 }
			],
			cashRateTarget: 0.0485,
			checked: '2026-11-05'
		});
	});

	it('its shape is the one the approved words fit: two rises of the same size', () => {
		// "twice", "both rises" and "by X ... and again" are written for this shape. A third move, a
		// cut, or two sizes fails here and goes back to the owner for words.
		const t = rateTodayFacts();
		expect(t.moveCount).toBe(2);
		expect(t.allRises).toBe(true);
		expect(t.moveSize).not.toBeNull();
	});

	it('every date and figure follows the fact: a later month, other days, a year that changes', () => {
		const later: RateToday = {
			month: { year: 2026, month: 9 },
			rate: 0.063,
			movesSince: [
				{ effective: '2026-12-09', change: 0.0025 },
				{ effective: '2027-02-03', change: 0.0025 }
			],
			cashRateTarget: 0.051,
			source: RATE_TODAY.source,
			checked: '2027-02-20'
		};
		expect(todaysRate(withFact(later))).toBe(
			"The average rate borrowers paid in September 2026 was 6.3%. That was the latest month the RBA had published when these figures were checked on 20 February 2027. Since then the RBA has raised its cash rate target twice, by 0.25 percentage points on 9 December 2026 and again on 3 February 2027, to 5.1%. If lenders pass both rises on in full, variable rates go up by about 0.5 percentage points, above the high. A later month can be higher or lower, and you can type your own loan's rate."
		);
	});

	it('the words that compare with the high follow the figure', () => {
		const lower: RateToday = { ...RATE_TODAY, rate: 0.055 };
		const text = todaysRate(withFact(lower));
		expect(text).toContain('was 5.5%. That was the latest month the RBA had published when these figures were checked on 5 November 2026. Since then');
		expect(text).toContain('go up by about 0.5 percentage points. A later month');
		expect(TEXT.fields.loanRate.buttons!.high!(withFact(lower))).toBe('The dearest ten years in a row: September 2006 to August 2016.');
		expect(TEXT.fields.loanRate.buttons!.high!(facts)).toBe('The dearest ten years in a row: September 2006 to August 2016. It is also the average rate borrowers paid in August 2026.');
	});

	it('the assumptions table\'s historical row reads the same fact', () => {
		expect(TEXT.statements.assumptions.history[0]).toEqual({ name: 'The average rate borrowers paid in August 2026 (RBA table F6)', value: '6.2%' });
	});
});

describe('Step 5c: none of the new figures is typed into the words file', () => {
	const source = readFileSync('src/lib/trial-trail/mortgage-vs-super/screen/text.ts', 'utf8');

	it.each(['4.85', '30 September', '4 November', '112,000', '100,000', "'6.2%'", '0.25 percentage', '0.5 percentage', '5 November', 'between 4%', 'most 10%'])('%s', (typed) => {
		expect(source.includes(typed)).toBe(false);
	});
});
