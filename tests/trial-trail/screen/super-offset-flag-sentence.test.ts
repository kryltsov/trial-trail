import { describe, it, expect } from 'vitest';
import { aboutThisRun, factsFrom, ruleRows } from '$lib/trial-trail/mortgage-vs-super/screen/view.js';
import { RULES_2026_27 } from '$lib/trial-trail/rules/2026-27.js';
import { example, LOW_PAY_RUN, NOTHING_RUN, ran } from '../lib/screen.js';

/**
 * The flag's sentence in "About this run", approved by the owner in step 2c's plan (2026-10-13).
 * Every figure in it is the rules file's or the engine's.
 */
describe('The low income super tax offset in "About this run"', () => {
	const facts = factsFrom();
	const about = (inputs: Parameters<typeof ran>[0]) => {
		const outcome = ran(inputs);
		return aboutThisRun(outcome.flags, outcome.chart, facts);
	};
	const offsetSentence = (sentences: string[]) => sentences.filter((s) => s.includes('low income super tax offset'));

	/**
	 * Take-home pay $1,500 a month is a salary of $18,000. From October 2026: employer 2,160, 15% is
	 * 324; nine months of the extra is 1,500; 15% of 3,660 is 549, held to 500; 500 - 324 = $176.
	 */
	it('case 1: inside the limit in 2026-27', () => {
		expect(offsetSentence(about(LOW_PAY_RUN))).toEqual([
			"From 2026-27, the low income super tax offset is not counted. After a year ends, the government pays into super 15% of that year's before-tax contributions, up to $500, for a person whose income is $37,000 or less. The contributions that are in both trails already bring in part of it. The extra amount would bring in more, in the super trail only: $176 for 2026-27. The calculator leaves that payment out, so from that year the super trail's figure is lower than it would be with it. The calculator goes by your salary alone: other income, deductions and the offset's other conditions are not checked. From 2027-28 the limits are $45,000 and $810."
		]);
	});

	/**
	 * Salary $40,000, wage growth 3.7%, from October 2026. 2026-27: above $37,000. 2027-28: salary
	 * 41,480; employer 4,977.60, 15% is 746.64; the extra 2,074; 15% of 7,051.60 is 1,057.74, held
	 * to 810; 810 - 746.64 = $63.36.
	 */
	it('case 2: inside only after the limit changes', () => {
		expect(offsetSentence(about(example({ salaryBeforeTax: 40_000, extraPerYear: 2_000 })))).toEqual([
			"From 2027-28, the low income super tax offset is not counted. After a year ends, the government pays into super 15% of that year's before-tax contributions, up to $810, for a person whose income is $45,000 or less. The contributions that are in both trails already bring in part of it. The extra amount would bring in more, in the super trail only: $63.36 for 2027-28. The calculator leaves that payment out, so from that year the super trail's figure is lower than it would be with it. The calculator goes by your salary alone: other income, deductions and the offset's other conditions are not checked. Before 2027-28 the limits are $37,000 and $500."
		]);
	});

	it('it sits after Division 293 and before the Medicare levy', () => {
		const sentences = about(LOW_PAY_RUN);
		const offset = sentences.findIndex((s) => s.includes('low income super tax offset'));
		const levy = sentences.findIndex((s) => s.includes('Medicare levy is reduced'));
		expect(offset).toBeGreaterThanOrEqual(0);
		expect(levy).toBe(offset + 1);
	});

	it("no such sentence for the page's worked example, or with nothing tested", () => {
		expect(offsetSentence(about(example()))).toEqual([]);
		expect(offsetSentence(about(NOTHING_RUN))).toEqual([]);
		expect(offsetSentence(about({ ...LOW_PAY_RUN, extraPerYear: 0 }))).toEqual([]);
	});

	it('the rules table has its row, with its own day', () => {
		const row = ruleRows(RULES_2026_27, facts).find((r) => r.key === 'lowIncomeSuperTaxOffset')!;
		expect(row.name).toBe('Low income super tax offset (flagged, not worked out)');
		expect(row.value).toBe("15% of a year's before-tax contributions. 2026-27: up to $500, for an income of $37,000 or less. From 2027-28: up to $810, for an income of $45,000 or less.");
		expect(row.source).toBe(
			'Superannuation (Government Co-contribution for Low Income Earners) Act 2003, ss 12C and 12E, compilation No. 28; Treasury Laws Amendment (Building a Stronger and Fairer Super System) Act 2026, Schedule 4, for 2027-28 and later (Federal Register of Legislation)'
		);
		expect(row.checked).toBe('2 November 2026');
	});
});
