import { describe, it, expect } from 'vitest';
import { runChart } from '$lib/trial-trail/mortgage-vs-super/index.js';
import { SPARE_FIELD, sliderRange, type RangeFacts } from '$lib/trial-trail/mortgage-vs-super/screen/fields.js';
import {
	assumptionRows,
	blankValues,
	extraLabel,
	extraLines,
	extraOnPaper,
	figuresSet,
	missingName,
	problemSentences,
	roomPerPay,
	stillToSet,
	toEntered,
	type Entry
} from '$lib/trial-trail/mortgage-vs-super/screen/view.js';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';

/**
 * The extra amount's two forms (the plan, F61 item 14; step 5b's plan, approved 2026-11-04).
 *
 * The page opens on what the visitor could spare from each pay. The page hands the engine the
 * lowest before-tax amount a year that takes that much out of each pay, worked back by the
 * engine's own sum, so the run's "out of each pay" figure is the amount typed. The other form is
 * the before-tax amount a year, as before. Each form keeps its own figure.
 *
 * The figures are the worked example's: take-home pay $6,452.33 a month, a salary of $99,939.96,
 * no salary sacrifice in place, October 2026. $569.33 spared is $9,999.96 a year ($10,000 as
 * shown); the room is $20,507.20, which takes $1,162.93 out of each monthly pay. $500 spared fits
 * $8,748 and $8,808 (`sacrifice-from-pay-two-fit.test.ts`).
 */
function entryOf(over: Partial<Entry> = {}, values: Partial<Entry['values']> = {}): Entry {
	return {
		today: WORKED_EXAMPLE.today,
		birthMonth: { ...WORKED_EXAMPLE.birthMonth },
		values: { ...blankValues(), takeHome: WORKED_EXAMPLE.pay.takeHome, existingSacrificePerYear: 0, ...values },
		frequency: 'monthly',
		salary: null,
		extraForm: 'spare',
		spare: null,
		...over
	};
}

const ROOM = "Room left under the $32,500 cap in 2026-27: $20,507. Your employer's 12% uses the rest.";

/** Every other figure of the worked example, so a run can be made. */
const REST = { loanBalance: 500_000, loanYearsLeft: 25, loanRate: 5.4, superReturn: 7.5, wageGrowth: 3.7, priceGrowth: 2.5 };

describe('The spare form', () => {
	it('hands the engine the before-tax amount it stands for, and the run takes exactly the amount spared out of each pay', () => {
		const entry = entryOf({ spare: 569.33 }, REST);
		expect(toEntered(entry).extraPerYear).toBe(9_999.96);
		const outcome = runChart(toEntered(entry));
		if (!outcome.ok) throw new Error('refused');
		expect(outcome.chart.takeHomeChange.perPay).toBe(569.33);
	});

	it('the lines: the room, then what the amount stands for', () => {
		expect(extraLines(entryOf({ spare: 569.33 }))).toEqual([ROOM, 'As salary sacrifice, that is $833 a month before tax, $10,000 a year.']);
	});

	it('with more than one amount that fits, the line says so and uses the lowest', () => {
		expect(extraLines(entryOf({ spare: 500 }))[1]).toBe(
			'As salary sacrifice, that is $729 a month before tax, $8,748 a year. More than one before-tax amount takes that much out of each pay, from $8,748 to $8,808 a year, because tax is withheld in whole dollars. The calculator uses the lowest.'
		);
		expect(toEntered(entryOf({ spare: 500 })).extraPerYear).toBe(8_748);
	});

	it('more than the room: the line says the room is used, and what it takes out of each pay', () => {
		expect(extraLines(entryOf({ spare: 1_500 }))[1]).toBe(
			'As salary sacrifice, that is $26,424 a year before tax, more than the room left under the cap. The calculator uses the room, $20,507 a year, which takes $1,162.93 out of each monthly pay.'
		);
	});

	it('more than the pay can give: the line, and the results\' "outside" list, say so', () => {
		const entry = entryOf({ spare: 7_000 }, REST);
		expect(extraLines(entry)[1]).toBe('That is more than salary sacrifice could take out of your pay.');
		expect(toEntered(entry).extraPerYear).toBeNull();
		const outcome = runChart(toEntered(entry));
		expect(outcome.ok).toBe(false);
		if (outcome.ok) return;
		expect(problemSentences(outcome.problems, toEntered(entry), undefined, entry)).toContain('That is more than salary sacrifice could take out of your pay.');
		// The field is set, so it is not on the "still to set" list.
		expect(stillToSet(entry)).not.toContain('extraPerYear');
	});

	it('not yet known until the pay is', () => {
		expect(extraLines(entryOf({ spare: 400, frequency: null }))).toEqual([
			'The before-tax amount this stands for shows here once your pay, how often you are paid, and any salary sacrifice already in place are set.'
		]);
		expect(toEntered(entryOf({ spare: 400, frequency: null })).extraPerYear).toBeNull();
		expect(extraLines(entryOf())).toEqual([ROOM]);
	});

	it('its label, its short name, and how it counts toward the figures set', () => {
		expect(extraLabel(entryOf())).toBe('Extra you could spare, a month (after tax)');
		expect(extraLabel(entryOf({ frequency: 'fortnightly' }))).toBe('Extra you could spare, a fortnight (after tax)');
		expect(stillToSet(entryOf())).toContain('extraPerYear');
		expect(missingName('extraPerYear', entryOf())).toBe('the extra you could spare');
		// The year form's figure is not counted while the spare form is shown.
		expect(figuresSet(entryOf({}, { extraPerYear: 10_000 }))).toBe(figuresSet(entryOf()));
		expect(figuresSet(entryOf({ spare: 569.33 }))).toBe(figuresSet(entryOf()) + 1);
	});

	it('the assumptions row and the printed line give the before-tax amount the run used', () => {
		const row = assumptionRows(entryOf({ spare: 569.33 })).find((each) => each.name === 'Extra you could spare, a month (after tax)');
		expect(row?.value).toBe('$569.33 (as salary sacrifice, $10,000 a year before tax)');
		expect(extraOnPaper(entryOf({ spare: 569.33 }))).toBe('As salary sacrifice, that is $833 a month before tax, $10,000 a year.');
		expect(extraOnPaper(entryOf({ spare: 7_000 }))).toBeNull();
		expect(extraOnPaper(entryOf({ extraForm: 'year' }, { extraPerYear: 10_000 }))).toBeNull();
	});
});

describe('The year form', () => {
	it('hands the engine its own figure', () => {
		expect(toEntered(entryOf({ extraForm: 'year', spare: 569.33 }, { extraPerYear: 10_000 })).extraPerYear).toBe(10_000);
	});

	it('the lines: the room, then what the amount takes out of each pay', () => {
		expect(extraLines(entryOf({ extraForm: 'year' }, { extraPerYear: 10_000 }))).toEqual([ROOM, 'As salary sacrifice, it takes $569.33 out of each monthly pay.']);
		expect(extraLines(entryOf({ extraForm: 'year' }, { extraPerYear: 25_000 }))[1]).toBe(
			'That is more than the room left under the cap. The calculator uses the room, which takes $1,162.93 out of each monthly pay.'
		);
		expect(extraLines(entryOf({ extraForm: 'year', frequency: null }, { extraPerYear: 10_000 }))).toEqual([
			'What this takes out of each pay shows here once your pay, how often you are paid, and any salary sacrifice already in place are set.'
		]);
	});

	it('an entry that names no form is in the year form, as before step 5b', () => {
		const { extraForm: _omitted, ...rest } = entryOf({}, { extraPerYear: 10_000 });
		expect(toEntered(rest).extraPerYear).toBe(10_000);
		expect(extraLabel(rest)).toBe('Extra you could put aside, a year (before tax)');
	});
});

describe("The spare form's slider", () => {
	const facts = (over: Partial<RangeFacts> = {}): RangeFacts => ({ frequency: 'monthly', preservationAge: 60, cap: 32_500, room: null, roomPerPay: null, ...over });

	it('runs $0 to $2,000 a month, or $0 to $1,000 a fortnight, until the room is known', () => {
		expect(sliderRange(SPARE_FIELD, facts())).toEqual({ min: 0, max: 2_000, step: 10 });
		expect(sliderRange(SPARE_FIELD, facts({ frequency: null }))).toEqual({ min: 0, max: 2_000, step: 10 });
		expect(sliderRange(SPARE_FIELD, facts({ frequency: 'fortnightly' }))).toEqual({ min: 0, max: 1_000, step: 5 });
	});

	it("then ends at what the room takes out of each pay, rounded down to a step", () => {
		const perPay = roomPerPay(entryOf());
		expect(perPay).toBe(1_162.93);
		expect(sliderRange(SPARE_FIELD, facts({ room: 20_507.2, roomPerPay: perPay }))).toEqual({ min: 0, max: 1_160, step: 10 });
		expect(sliderRange(SPARE_FIELD, facts({ room: 0, roomPerPay: 0 }))).toEqual({ min: 0, max: 10, step: 10 });
	});
});
