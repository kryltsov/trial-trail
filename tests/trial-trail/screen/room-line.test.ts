import { describe, it, expect } from 'vitest';
import { runChart } from '$lib/trial-trail/mortgage-vs-super/index.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { blankValues, extraRoom, factsFrom, roomSentence, type Entry } from '$lib/trial-trail/mortgage-vs-super/screen/view.js';
import { workedExample, WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';

/**
 * The live line under the extra amount: the room left under the cap (the plan, F61 item 3, words
 * approved by the owner on 2026-11-02). It shows once the salary, the salary sacrifice already in
 * place and the month the run starts are known, and its figure is the engine's: the room in the
 * financial year the run starts in, the run's own first year.
 */
function entryOf(over: Partial<Entry> = {}, values: Partial<Entry['values']> = {}): Entry {
	return {
		today: WORKED_EXAMPLE.today,
		values: { ...blankValues(), takeHome: WORKED_EXAMPLE.pay.takeHome!, existingSacrificePerYear: 0, ...values },
		frequency: 'monthly',
		salary: null,
		...over
	};
}

describe('The room left under the cap', () => {
	const facts = factsFrom();

	it("the worked example, with no salary sacrifice in place: the employer alone (the owner, 2026-11-04, F62 item 3), with the run's own figure", () => {
		const room = extraRoom(entryOf());
		expect(roomSentence(room!, facts)).toBe("Room left under the $32,500 cap in 2026-27: $20,507. Your employer's 12% uses the rest.");
		const outcome = runChart(WORKED_EXAMPLE);
		if (!outcome.ok) throw new Error('refused');
		expect(room!.room).toBe(outcome.chart.years[0].room);
	});

	it('with a salary sacrifice in place, both are named', () => {
		const room = extraRoom(entryOf({ payForm: 'salary', salary: 100_000 }, { takeHome: null, existingSacrificePerYear: 5_000 }));
		expect(roomSentence(room!, facts)).toBe(
			"Room left under the $32,500 cap in 2026-27: $15,500. Your employer's 12% and the salary sacrifice already in place use the rest."
		);
	});

	it('with no room and none in place, the employer alone (step 5b\'s plan, approved 2026-11-04)', () => {
		const room = extraRoom(entryOf({ payForm: 'salary', salary: 280_000 }, { takeHome: null }));
		expect(roomSentence(room!, facts)).toBe("No room left under the $32,500 cap in 2026-27: your employer's 12% uses all of it.");
	});

	it('with no room, the second form', () => {
		const room = extraRoom(entryOf({ payForm: 'salary', salary: 100_000 }, { existingSacrificePerYear: 25_000 }));
		expect(roomSentence(room!, facts)).toBe(
			"No room left under the $32,500 cap in 2026-27: your employer's 12% and the salary sacrifice already in place use all of it."
		);
	});

	it('a room under 50 cents shows as $0, so it takes the second form too', () => {
		const room = extraRoom(entryOf({ payForm: 'salary', salary: 280_000 }));
		expect(room!.room).toBeGreaterThan(0);
		expect(roomSentence(room!, facts).startsWith('No room left')).toBe(true);
	});

	it('the salary entered in the salary form is the one used', () => {
		const room = extraRoom(entryOf({ payForm: 'salary', salary: 80_000 }, { takeHome: null }));
		expect(roomSentence(room!, facts)).toContain('$22,900.');
	});

	it('no line until the salary, the salary sacrifice and the month are known', () => {
		expect(extraRoom(entryOf({}, { existingSacrificePerYear: null }))).toBeNull();
		expect(extraRoom(entryOf({}, { takeHome: null }))).toBeNull();
		expect(extraRoom(entryOf({ frequency: null }))).toBeNull();
		expect(extraRoom(entryOf({ today: null }))).toBeNull();
		expect(extraRoom(entryOf({ payForm: 'salary', salary: null }))).toBeNull();
	});

	it('the cap and 12% come from the year and the facts', () => {
		expect(roomSentence({ financialYear: 2028, cap: 35_000, room: 1_234.4 }, { ...facts, superGuarantee: '13%' })).toBe(
			"Room left under the $35,000 cap in 2027-28: $1,234. Your employer's 13% and the salary sacrifice already in place use the rest."
		);
	});
});

describe('Where else the cap is explained', () => {
	const facts = factsFrom();
	const example = workedExample();

	it("the extra amount's cap paragraph names the other contributions and where to see them", () => {
		const cap = TEXT.fields.extraPerYear.drawer(facts, example)[3].text;
		expect(cap).toBe(
			"There is a yearly cap on before-tax contributions to super: $32,500 in 2026-27. Your employer's 12% and any salary sacrifice already in place count toward it. So do contributions from another employer, and personal contributions you claim as a tax deduction. The calculator does not know of those: if you have any, the room is smaller than it shows. To see what has gone in so far this year, look at your super fund's app, website or statement, or at the ATO's online services in myGov (select Super, Information, then Concessional contributions). The ATO's figures come from what your funds report, so they may not be up to date. The extra amount cannot be more than the room left. Where it is, the calculator uses the room, in both trails, so the two stay comparable."
		);
	});

	it("the salary sacrifice drawer names the payroll portal, and reads the pays in a year from the rules", () => {
		const last = TEXT.fields.existingSacrificePerYear.drawer(facts, example)[2].text;
		expect(last).toBe(
			"Your payslip, or your employer's payroll or HR portal, shows it as salary sacrifice or as a before-tax super contribution. Multiply a monthly amount by 12, or a fortnightly amount by 26."
		);
		const other = TEXT.fields.existingSacrificePerYear.drawer({ ...facts, paysMonthly: '13', paysFortnightly: '27' }, example)[2].text;
		expect(other).toContain('by 13, or a fortnightly amount by 27.');
	});

	it('the limitations name the other contributions too', () => {
		const employer = TEXT.statements.limits.groups(facts).flatMap((group) => group.items).find((item) => item.id === 'employer')!;
		expect(employer.text.endsWith('Contributions from another employer, and personal contributions claimed as a tax deduction, are not counted either, and they too leave less room than shown.')).toBe(true);
	});
});
