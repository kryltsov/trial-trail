import { describe, it, expect } from 'vitest';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { factsFrom } from '$lib/trial-trail/mortgage-vs-super/screen/view.js';
import { workedExample } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';

/**
 * The extra amount's field in its two forms (the plan, F61 items 2 and 14).
 *
 * The year form's label, hint and short name were approved by the owner on 2026-11-02. Both
 * drawers, the spare form's words and the links between the forms were approved in step 5b's plan
 * on 2026-11-04; the spare form's hint and its drawer's first paragraph are the owner's own words.
 *
 * Every figure comes from the worked example and the rules file: $10,000 a year, which takes
 * $569.33 out of each monthly pay, 15% contributions tax, $8,500 into super, a salary of $99,940,
 * $6,800 into the offset ($566.67 a month), and $6,832 a year by withholding.
 */
const CAP =
	"There is a yearly cap on before-tax contributions to super: $32,500 in 2026-27. Your employer's 12% and any salary sacrifice already in place count toward it. So do contributions from another employer, and personal contributions you claim as a tax deduction. The calculator does not know of those: if you have any, the room is smaller than it shows. To see what has gone in so far this year, look at your super fund's app, website or statement, or at the ATO's online services in myGov (select Super, Information, then Concessional contributions). The ATO's figures come from what your funds report, so they may not be up to date. The extra amount cannot be more than the room left. Where it is, the calculator uses the room, in every trail, so they stay comparable.";
const INTO_EACH =
	'Into super, 15% contributions tax comes off, so $8,500 goes in. Taken as pay, income tax and the Medicare levy come off first: on a salary of $99,940, $6,800 goes into the offset. The calculator follows both, month by month, until the money in the offset reaches what the offset trail still owes.';

describe("The extra amount's words: the year form", () => {
	const facts = factsFrom();
	const example = workedExample();
	const words = TEXT.fields.extraPerYear;

	it('the label, the hint and the short name, as approved on 2026-11-02', () => {
		expect(words.label).toBe('Extra you could put aside, a year (before tax)');
		expect(words.hint).toBe('Part of your salary that could go into super or into your mortgage offset. For example, $10,000 a year.');
		expect(words.short).toBe('the extra you could put aside');
		expect(TEXT.extraForm.toSpare).toEqual({ before: 'Or', link: 'enter what you could spare from each pay instead' });
	});

	it('the drawer, rewritten', () => {
		expect(words.drawer(facts, example).map((paragraph) => paragraph.text)).toEqual([
			'This is the money the calculator follows, as a before-tax amount a year: part of your salary that could be salary sacrificed into super, or taken as pay and put in your mortgage offset. Say it is $10,000 a year.',
			INTO_EACH,
			'Salary sacrificed, $10,000 a year takes $569.33 out of each monthly pay, because less tax is withheld from what is left. Over a year every trail takes the same amount out of your pay.',
			CAP,
			'The amount grows each year with your salary, so it stays the same share of your pay.',
			"If you know what you could spare from each pay rather than a before-tax amount, choose 'enter what you could spare from each pay instead' in this field's hint."
		]);
	});

	it('no longer says the amount "is free", or asks for a yearly figure worked out by hand', () => {
		const all = words.drawer(facts, example).map((paragraph) => paragraph.text).join(' ');
		expect(all).not.toContain('is free each year');
		expect(all).not.toContain('enter $5,200');
		expect(all).not.toContain('amount tested');
	});
});

describe("The extra amount's words: the spare form", () => {
	const facts = factsFrom();
	const example = workedExample();
	const words = TEXT.extraForm.spare;

	it('the label follows how often pay arrives', () => {
		expect(TEXT.extraForm.label(null)).toBe('Extra you could spare, each pay (after tax)');
		expect(TEXT.extraForm.label('monthly')).toBe('Extra you could spare, a month (after tax)');
		expect(TEXT.extraForm.label('fortnightly')).toBe('Extra you could spare, a fortnight (after tax)');
		expect(words.label).toBe('Extra you could spare, each pay (after tax)');
	});

	it('the hint (the owner\'s words), the short name and the link to the year form', () => {
		expect(words.hint).toBe('The part of each pay, after tax, you could do without, for super or your mortgage offset.');
		expect(words.short).toBe('the extra you could spare');
		expect(TEXT.extraForm.toYear).toEqual({ before: 'Or', link: 'enter a before-tax amount a year instead' });
	});

	it('the drawer starts from what you could spare', () => {
		expect(words.drawer(facts, example).map((paragraph) => paragraph.text)).toEqual([
			'This is the money the calculator follows: the part of each pay you could do without. Say you could spare $569.33 from each monthly pay, on a salary of $99,940.',
			'Salary sacrificed into super, $10,000 a year before tax takes $569.33 out of each monthly pay, because less tax is withheld from what is left. So $569.33 a month stands for $10,000 a year before tax, and the calculator follows that amount down each trail.',
			INTO_EACH,
			'Over a year every trail takes the same amount out of your pay. Tax withheld from each pay is not quite the tax worked out at year end. Here the super trail takes $6,832 a year out of pay and the offset trail puts $6,800 into the offset, $566.67 a month. The $32 between them is settled in the tax return.',
			'Because tax is withheld in whole dollars, more than one before-tax amount can take the same amount out of each pay. The calculator then uses the lowest, and the line under this field says so.',
			CAP,
			'The amount grows each year with your salary, so it stays the same share of your pay.',
			"If you would rather enter a before-tax amount a year, choose 'enter a before-tax amount a year instead' in this field's hint."
		]);
	});

	it('the figures are read, not typed: other figures give other words', () => {
		const other = {
			...example,
			inputs: { ...example.inputs, extraPerYear: 7_000 },
			salary: { ...example.salary, used: 123_456.4 },
			spare: { perPay: 191.23, frequency: 'fortnightly' as const, byWithholding: 4_972, atYearEnd: 5_000 }
		};
		const drawer = words.drawer({ ...facts, contributionsTax: '16%' }, other).map((paragraph) => paragraph.text);
		expect(drawer[0]).toContain('Say you could spare $191.23 from each fortnightly pay, on a salary of $123,456.');
		expect(drawer[1]).toContain('So $191.23 a fortnight stands for $7,000 a year before tax');
		expect(drawer[2]).toContain('Into super, 16% contributions tax comes off');
		expect(drawer[3]).toContain('the super trail takes $4,972 a year out of pay and the offset trail puts $5,000 into the offset, $416.67 a month. The $28 between them');
	});
});

describe('The words that name "tests" now say "uses" (the owner, 2026-11-04)', () => {
	it('the cap flag and the no-room flag', () => {
		expect(TEXT.flags.CAP_REACHED(2028, 20_000, 21_000, false)).toBe(
			'From 2027-28, the extra amount is more than the room left under the cap on before-tax super contributions. In those years the calculator uses the room, in both trails. In 2027-28 that is $20,000 of the $21,000 asked for.'
		);
		expect(TEXT.flags.NO_CAP_ROOM(2027, 32_500)).toBe(
			"There is no room under the cap in 2026-27: your employer's contributions and the salary sacrifice already in place use all $32,500 of it. No extra amount goes in, in a year with no room."
		);
		// The year table, with its total and its "Extra amount" column, went with "The run, year by year" (step 4).
	});
});
