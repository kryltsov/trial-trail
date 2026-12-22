import { describe, it, expect } from 'vitest';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { WORKED_EXAMPLE, workedExample } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { factsFrom } from '$lib/trial-trail/mortgage-vs-super/screen/view.js';
import { LOAN_RATE_PRESETS, PRICE_GROWTH_PRESET, SUPER_RETURN_PRESETS, WAGE_GROWTH_PRESET } from '$lib/trial-trail/mortgage-vs-super/presets.js';
import { ran } from '../lib/screen.js';

/**
 * "How this calculator works" carries one example through the sums. Its figures are produced by
 * running the example through the engine as the page loads, so the text cannot drift from the
 * sums. This test pins every figure the owner approved in step 3a's plan on 2026-10-12: if a rule
 * or the engine changes, it fails, and the owner sees the example has moved.
 *
 * The example: born October 1981, so aged 45 in October 2026, no retirement age entered. Take-home pay $6,452.33 a month, no salary
 * sacrifice. $500,000 owing with 25 years left. $10,000 a year tested. The four
 * baselines: loan rate 5.4%, super return 7.5%, wage growth 3.7%, price growth 2.5%.
 *
 * Since step 4 of the simple version (2026-11-19) the run goes on to C, September 2051, and steps 6
 * to 8 (the comparison at the target age, the clearing and the break-even return) went with those
 * parts. "What stops early" became "When the extra amount stops" (NEW, a draft): B, September 2043,
 * and C. Every figure of the example and steps 1 to 5 is as it was, but the months: 180 to 300.
 */
describe('The worked example is the engine\'s', () => {
	const facts = factsFrom();
	const figures = workedExample();
	const steps = TEXT.how.steps(figures, facts);
	const text = steps.map((step) => `${step.lead ?? ''} ${step.text}`).join('\n');

	it('the example uses the four baselines', () => {
		expect(WORKED_EXAMPLE).toMatchObject({
			today: { year: 2026, month: 10 },
			birthMonth: { year: 1981, month: 10 },
			pay: { takeHome: 6452.33, frequency: 'monthly' },
			existingSacrificePerYear: 0,
			loanBalance: 500_000,
			loanYearsLeft: 25,
			extraPerYear: 10_000,
			loanRate: LOAN_RATE_PRESETS.baseline.value,
			superReturn: SUPER_RETURN_PRESETS.baseline.value,
			wageGrowth: WAGE_GROWTH_PRESET.value,
			priceGrowth: PRICE_GROWTH_PRESET.value
		});
		expect(WORKED_EXAMPLE.salaryBeforeTax).toBeUndefined();
	});

	it('the example has the shape its wording fits', () => {
		// More than one salary, and an offset that reaches the loan (B) before the loan ends on its own
		// (C). The sentences in `text.ts` are written for exactly that.
		expect(figures.salary.lowest).toBeLessThan(figures.salary.highest);
		const { chart } = ran(WORKED_EXAMPLE);
		expect(chart.goal?.offsetCoversLoan).toBe(true);
		expect(figures.b).toEqual({ year: 2043, month: 9 });
		expect(figures.c).toEqual({ year: 2051, month: 9 });
		expect(figures.months).toBe(300);
	});

	it('there is the example, five steps in the engine\'s order, and when the extra amount stops', () => {
		expect(steps.map((step) => step.lead)).toEqual([
			'The example.',
			'1. Check the figures.',
			'2. Work back the salary.',
			'3. Work out the loan repayment.',
			"4. Work out each year's amounts.",
			'5. Run both trails, a month at a time.',
			'When the extra amount stops.',
			// The optional third trail, which the example does not have.
			'The optional third trail.',
			// Step 17 (F97 item 3, NEW, approved by the owner 2026-11-26).
			"Paying off the super trail's loan."
		]);
	});

	const pinned: [string, string[]][] = [
		['the example', ['born in October 1981', 'in October 2026, the month they turn 45', 'October 2026', 'The retirement age is left blank, so 67 is used.', '$6,452.33 a month', '$500,000 on the home loan, with 25 years left', '$10,000 a year', 'loan rate 5.4%, super return 7.5%, wage growth 3.7%, price growth 2.5%']],
		[
			'step 2, the salary, and what is spared (step 5b, approved 2026-11-04)',
			[
				'from $99,939.96 to $99,999.96 a year',
				'It uses the lowest: $99,939.96.',
				'If you enter what you could spare from each pay, the same formulas then find the before-tax amount a year that takes that much out of each pay: here $569.33 a month stands for $10,000 a year.'
			]
		],
		['step 3, the repayment', ['$500,000 in 25 years at 5.4% is $3,040.65']],
		['step 4, the year', ['For 2026-27 the cap is $32,500', "The employer's 12% of the salary is $11,992.80", 'room for $20,507.20', '15% tax comes off: $8,500 a year reaches super, $708.33 a month', '$3,200 of income tax and Medicare levy: $6,800 a year reaches the offset, $566.67 a month', 'rises by 3.7%', '$10,370 in 2027-28']],
		['step 5, the months', ["a month's interest on $500,000 is $2,250", '$499,209.35 is owed in both trails', "In November the super trail's loan is charged $2,246.44", '$566.67 less, $2,243.89: the first $2.55 of interest saved', 'This repeats for 300 months.']],
		['when the extra amount stops', ['reaches what the offset trail still owes in September 2043 (point ● B)', 'the run goes on to September 2051 (point ● C)']],
		[
			// Step 17, with the owner's change: the dollars of each amount's own day, today's beside the first payment.
			"paying off the super trail's loan",
			[
				'the pension starts in October 2041, the month the example turns 60',
				'Every amount in this paragraph is in the dollars of its own day.',
				'$288,031 of super from the extra amount, and $281,460 is still owed',
				"The first payment, 10% of the balance, is $28,803 in the dollars of October 2041 ($16,702 in today's dollars).",
				'After 5 payments the repayments pay off the rest in June 2046.',
				'any amount from 4% to 10% a year is allowed while you work'
			]
		]
	];

	it.each(pinned)('%s', (_name, phrases) => {
		for (const phrase of phrases) expect(text, `"${phrase}" is not in the worked example`).toContain(phrase);
	});

	it('step 1, and the last paragraph in full (NEW, a draft)', () => {
		expect(steps[1].text).toBe('The results wait until every figure is set and is one the calculator can run.');
		expect(steps[6].text).toBe(
			"In this example the money in the offset reaches what the offset trail still owes in September 2043 (point ● B). From the next month the extra amount is added in neither trail, and the run goes on to September 2051 (point ● C), when the loan's normal repayments alone pay it off."
		);
	});

	it('what the extra amount takes out of each pay: the engine\'s own figures, which the two drawers quote', () => {
		expect(figures.spare).toEqual({ perPay: 569.33, frequency: 'monthly', byWithholding: 6_832, atYearEnd: 6_800 });
	});

	it('no figure in the example is left unfilled', () => {
		expect(text).not.toMatch(/undefined|NaN|\{|\}/);
	});
});
