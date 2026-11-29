import { describe, it, expect } from 'vitest';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { factsFrom, ruleRows } from '$lib/trial-trail/mortgage-vs-super/screen/view.js';
import { RULES_2026_27 } from '$lib/trial-trail/rules/2026-27.js';

/**
 * 67 moved into the rules file in step 4 of the simple version, so it is a row of the page's rules
 * table, with a plain name (NEW), its source and the day it was checked; and it is stated as an
 * assumption in "How the sums are done" (ASIC Instrument 2022/603, s 7(1)(f)(iii)).
 */
describe('The rules table has the assumed retirement age', () => {
	const facts = factsFrom();

	it('a row: its name, 67, the instrument, 17 November 2026', () => {
		const row = ruleRows(RULES_2026_27, facts).find((each) => each.key === 'assumedRetirementAge');
		expect(row).toEqual({
			key: 'assumedRetirementAge',
			name: "Retirement age used for today's dollars when none is entered (ASIC's assumed retirement age)",
			value: '67',
			source: RULES_2026_27.assumedRetirementAge.source,
			checked: '17 November 2026'
		});
	});

	it('it comes straight after the age at which the yearly limit ends', () => {
		const keys = ruleRows(RULES_2026_27, facts).map((each) => each.key);
		expect(keys.indexOf('assumedRetirementAge')).toBe(keys.indexOf('unrestrictedAccessAge') + 1);
	});

	it('it is stated in "How the sums are done" (NEW)', () => {
		expect(TEXT.statements.assumptions.sums(facts).at(-1)).toBe(
			"Amounts are brought back to today's dollars at the wage-growth figure up to the retirement age, 67 if that field is left blank, and at the price-growth figure after it."
		);
	});
});
