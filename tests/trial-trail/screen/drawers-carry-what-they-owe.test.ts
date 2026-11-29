import { describe, it, expect } from 'vitest';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { factsFrom } from '$lib/trial-trail/mortgage-vs-super/screen/view.js';

/**
 * What each drawer owes, from the plan's "Found along the way" (F1, F2, F4, F9, F13, F14, F17,
 * F19, F20, F27) and the owner's review of step 3a's plan on 2026-10-12.
 */
describe('The drawers carry what they owe', () => {
	const facts = factsFrom();
	const whole = (id: keyof typeof TEXT.fields) => {
		const words = TEXT.fields[id];
		const buttons = Object.values(words.buttons ?? {}).map((how) => how!(facts));
		return [...words.drawer(facts).map((p) => `${p.lead ?? ''} ${p.text}`), ...buttons, words.source?.(facts) ?? ''].join('\n');
	};

	describe('loan rate', () => {
		const text = whole('loanRate');

		it('F1: the source line and the method in words, with no monthly value', () => {
			expect(text).toContain('Source: Reserve Bank of Australia 2026');
			expect(text).toContain('The baseline is the average of all 240 months.');
			expect(text).toContain('the cheapest ten years in a row');
			expect(text).toContain('the dearest ten years in a row');
		});

		it('F2 and F4: wages grew about 3.0% in those years, not 3.7%, and the figure can be changed', () => {
			expect(text).toContain('wages grew about 3.0% a year');
			expect(text).toContain("wage-growth baseline is 3.7%");
			expect(text).toContain('You can change the wage-growth figure.');
		});

		it('F4: the low button says what kind of period it comes from', () => {
			expect(text).toContain('February 2013 to January 2023');
			expect(text).toContain('the lowest cash rate since at least 1990');
		});

		it('F19: today\'s rate with its month, and no claim about where it sits', () => {
			expect(text).toContain('The average rate borrowers paid in August 2026 was 6.2%.');
			const today = TEXT.fields.loanRate.drawer(facts).find((p) => p.lead === "Today's rate.")!.text;
			expect(today).toContain("A later month can be higher or lower, and you can type your own loan's rate.");
			expect(/\b(top|peak|ceiling|highest|record)\b/i.test(today)).toBe(false);
		});

		it('F20: the buttons are averages over years, not the range a single year falls in', () => {
			expect(text).toContain('They are scenarios, not a forecast and not chances.');
			expect(text).toContain('It is not the range a single year falls in');
			expect(text).toContain('59 of the 240 months');
			expect(text).toContain('81 of them');
		});
	});

	describe('super return', () => {
		const text = whole('superReturn');

		it('F9: the forward-looking figures beside the baseline', () => {
			expect(text).toContain('6.1% a year for a balanced option and 6.8% for a high growth option');
			expect(text).toContain('5.6% to 6.5%');
			expect(text).toContain('about half a percentage point apart, against 2.1 points');
			expect(text).toContain('The low, 5.8%, sits inside the forward-looking range.');
		});

		it('F13: which fees are in', () => {
			expect(text).toContain('after investment fees and after tax on the fund\'s earnings');
			expect(text).toContain("before each fund's administration fee");
		});

		it('F14 and F9: the label is "six large super funds", and no fund is named', () => {
			expect(text).toContain('six large super funds');
			expect(text).toContain('A set chosen that way may read higher than super as a whole.');
			expect(/AustralianSuper|Hostplus|Cbus|UniSuper|\bRest\b|Australian Retirement Trust|CareSuper|Chant West/.test(text)).toBe(false);
		});

		it('the owner, 2026-10-12: for one fund the matching option with the same investments was used', () => {
			expect(text).toContain('For one of the six, whose default option does not go back 20 years, the matching option with the same investments was used.');
			expect(text).toContain('(for one fund, the matching option with the same investments)');
		});

		it('F17: the years the figures come from', () => {
			expect(text).toContain('July 2005 to June 2025');
		});

		it('F20: averages over years, the single years outside them, and no button showing a poor run', () => {
			expect(text).toContain('not the range a single year falls in');
			expect(text).toContain('at or above 9.5% in 10 years, at or below 5.8% in 6');
			expect(text).toContain('a loss of about 11%');
			expect(text).toContain('a gain of about 19%');
			expect(text).toContain('No button shows a long poor run.');
		});

		it('F2: the wage mismatch', () => {
			expect(text).toContain('wages grew about 3.0% a year');
		});
	});

	it('F27: the loan field\'s hint says to take off anything already in the offset', () => {
		expect(TEXT.fields.loanBalance.hint).toBe('What you owe today, less anything already in your offset.');
		expect(whole('loanBalance')).toContain('A loan of $500,000 with $40,000 in the offset is entered as $460,000');
	});

	// Step 21 (NEW, approved by the owner 2026-11-28): "not this calculator's estimate", was "not YEETF's estimate".
	it('the wage-growth hint says the figure is ASIC\'s, not this calculator\'s, and can be changed', () => {
		expect(TEXT.fields.wageGrowth.hint).toBe("How fast pay rises each year. 3.7% is ASIC's standard figure, not this calculator's estimate. You can set your own.");
	});

	it('the owner, 2026-10-12: super "generally" cannot be reached before 60', () => {
		expect(whole('birthMonth')).toContain('the age from which super can generally first be reached by someone still working');
		// Step 4 of the simple version: the target age drawer, which quoted "When super can be used", is
		// gone; the retirement age drawer says it cannot be under 60.
		expect(whole('retirementAge')).toContain('It cannot be under 60.');
	});

	it('no fund, lender or product is named anywhere in the fields', () => {
		const all = (Object.keys(TEXT.fields) as (keyof typeof TEXT.fields)[]).map(whole).join('\n');
		expect(/Betashares|Stockspot|HelloStake|Vanguard|Canstar|Commonwealth Bank|Westpac|\bANZ\b|\bNAB\b/i.test(all)).toBe(false);
	});
});
