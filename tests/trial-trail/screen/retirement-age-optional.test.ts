import { describe, it, expect } from 'vitest';
import { runChart } from '$lib/trial-trail/mortgage-vs-super/index.js';
import { FIELDS, sliderRange } from '$lib/trial-trail/mortgage-vs-super/screen/fields.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { assumptionRows, blankValues, problemSentences, stillToSet, toEntered, type Entry } from '$lib/trial-trail/mortgage-vs-super/screen/view.js';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { asPercent } from '$lib/trial-trail/mortgage-vs-super/screen/fields.js';

/**
 * The retirement age (step 4 of the simple version, the owner's ruling of 2026-11-19): ASIC
 * Instrument 2022/603, s 7(1)(d) Note 1, asks that a calculator which applies a retirement age lets
 * the visitor change it. So it is a field, the last of the assumptions, left blank by default: blank
 * is 67, the instrument's assumed retirement age. It is never in "still to set", it starts its
 * slider at 60, and one under 60 is refused with its own sentence (NEW).
 */
function entry(retirementAge: number | null): Entry {
	const x = WORKED_EXAMPLE;
	return {
		today: x.today,
		birthMonth: { ...x.birthMonth },
		values: {
			...blankValues(),
			takeHome: x.pay.takeHome,
			existingSacrificePerYear: x.existingSacrificePerYear,
			loanBalance: x.loanBalance,
			loanYearsLeft: x.loanYearsLeft,
			extraPerYear: x.extraPerYear,
			loanRate: asPercent(x.loanRate),
			superReturn: asPercent(x.superReturn),
			wageGrowth: asPercent(x.wageGrowth),
			priceGrowth: asPercent(x.priceGrowth),
			retirementAge
		},
		frequency: x.pay.frequency,
		salary: null,
		extraForm: 'year'
	};
}

describe('The retirement age is optional', () => {
	it('blank: the run goes ahead, switching at 67, and nothing is still to set', () => {
		const blank = entry(null);
		expect(stillToSet(blank)).toEqual([]);
		const outcome = runChart(toEntered(blank));
		expect(outcome.ok && outcome.chart.assumedRetirementAge).toEqual({ age: 67, date: { year: 2048, month: 10 } });
	});

	it('entered: the run switches at it', () => {
		const outcome = runChart(toEntered(entry(63)));
		expect(outcome.ok && outcome.chart.assumedRetirementAge.age).toBe(63);
	});

	it('59 is refused, with its own sentence', () => {
		const given = toEntered(entry(59));
		const outcome = runChart(given);
		expect(outcome.ok).toBe(false);
		if (outcome.ok) return;
		expect(problemSentences(outcome.problems, given)).toEqual(['The retirement age has to be from 60 to 100.']);
	});

	it('its field: an assumption, optional, no button, a slider from 60 to 75', () => {
		const spec = FIELDS.find((field) => field.id === 'retirementAge')!;
		expect(spec).toMatchObject({ group: 'assumption', optional: true, unit: 'age' });
		expect(spec.presets).toBeUndefined();
		expect(sliderRange(spec, { frequency: null, preservationAge: 60, cap: 32_500, room: null })).toEqual({ min: 60, max: 75, step: 1 });
	});

	it('its words (NEW)', () => {
		const words = TEXT.fields.retirementAge;
		expect(words.label).toBe('Retirement age (optional)');
		expect(words.hint).toBe("Used only to bring amounts back to today's dollars. Leave it blank to use 67, the age ASIC's rules use when none is given.");
	});

	it('the assumptions table: 67 when blank, as an assumption; the age when entered, as an input', () => {
		const row = (age: number | null) => assumptionRows(entry(age)).find((each) => each.name === 'Retirement age (optional)')!;
		expect(row(null)).toEqual({ name: 'Retirement age (optional)', value: '67 (left blank)', kind: "Modelling assumption: ASIC's default, used when the field is left blank." });
		expect(row(62)).toEqual({ name: 'Retirement age (optional)', value: '62', kind: 'Your input' });
	});
});
