import { LOAN_RATE_PRESETS, PRICE_GROWTH_PRESET, SUPER_RETURN_PRESETS, WAGE_GROWTH_PRESET, type Preset } from '../presets.js';
import type { PayFrequency, YearMonth } from '../types.js';
import { typedFigure, wholeNumber } from './format.js';

/**
 * The twelve fields of the Mortgage vs Super screen (the offset cushion and the retirement age may be
 * left blank; the super balance went in step 4, the owner, 2026-11-21): what each holds, what its slider covers and
 * which button figures its drawer offers. No wording is here: every label, hint and drawer is in
 * `text.ts`, under the field's id.
 *
 * A rate is held by the screen as the visitor types it, 5.4 for 5.4%, and handed to the engine as
 * a fraction of one.
 */

export type FieldId =
	| 'birthMonth'
	| 'takeHome'
	| 'existingSacrificePerYear'
	| 'loanBalance'
	| 'loanYearsLeft'
	| 'extraPerYear'
	| 'cushion'
	| 'loanRate'
	| 'superReturn'
	| 'wageGrowth'
	| 'priceGrowth'
	| 'retirementAge';

/** The fields that hold one number. The month of birth holds a month and a year (step 5k). */
export type NumberFieldId = Exclude<FieldId, 'birthMonth'>;

/** `month`: a month and a year, chosen from two lists, with no slider (the month of birth). */
export type Unit = 'dollars' | 'percent' | 'years' | 'age' | 'month';
export type PresetName = 'low' | 'baseline' | 'high';

export interface PresetButton {
	name: PresetName;
	/** In the field's own unit: 5.4 for 5.4%. */
	value: number;
}

export interface Range {
	min: number;
	max: number;
	step: number;
}

export interface FieldSpec extends Range {
	id: FieldId;
	group: 'yours' | 'assumption';
	unit: Unit;
	/** Whether the number box takes cents. */
	cents?: boolean;
	/** Whether the number box takes a figure under zero. */
	signed?: boolean;
	presets?: PresetButton[];
	/** The take-home field in its salary form: a salary before tax, a year. */
	salaryForm?: true;
	/** The extra amount in its spare form: what the visitor could spare from each pay, after tax. */
	spareForm?: true;
	/**
	 * A field the results do not wait for. The retirement age (step 4 of the simple version, the
	 * owner, 2026-11-19): blank is the law's 67. The offset cushion: blank is no third trail.
	 */
	optional?: true;
}

/**
 * What the engine will run, as the sentences in `text.ts` state it. The engine keeps its own
 * copy (`check-inputs.ts`); `out-of-range-sentences-match-engine.test.ts` holds the two together.
 * Rates are per cent.
 */
export const LIMITS = {
	youngestAge: 18,
	oldestRetirementAge: 100,
	longestLoanYears: 50,
	highestRate: 100,
	lowestSuperReturn: -90,
	lowestGrowth: -50
};

/** A rate held as a fraction of one, as the figure a field holds: 0.054 is 5.4. */
export function asPercent(rate: number): number {
	return Math.round(rate * 100_000) / 1000;
}

/** The figure a field holds, as the fraction of one the engine takes: 5.4 is 0.054. */
export function asRate(percent: number): number {
	return Math.round(percent * 1000) / 100_000;
}

const button = (name: PresetName, preset: Preset): PresetButton => ({ name, value: asPercent(preset.value) });

export const FIELDS: FieldSpec[] = [
	// The month of birth has no slider: a month and a year, from two lists (`birthYears`).
	{ id: 'birthMonth', group: 'yours', unit: 'month', min: 0, max: 0, step: 1 },
	{ id: 'takeHome', group: 'yours', unit: 'dollars', cents: true, min: 1000, max: 15000, step: 50 },
	{ id: 'existingSacrificePerYear', group: 'yours', unit: 'dollars', min: 0, max: 20000, step: 500 },
	{ id: 'loanBalance', group: 'yours', unit: 'dollars', min: 10_000, max: 1_500_000, step: 5000 },
	{ id: 'loanYearsLeft', group: 'yours', unit: 'years', min: 1, max: 30, step: 1 },
	// The slider ends at the cap until the room under it is known: see `sliderRange`.
	{ id: 'extraPerYear', group: 'yours', unit: 'dollars', min: 0, max: 0, step: 500 },
	// Optional: blank, or $0, is no third trail. Signed, so a figure under $0 reaches the engine and is
	// refused with its own sentence, where an unsigned box would read it as blank and say nothing.
	{ id: 'cushion', group: 'yours', unit: 'dollars', signed: true, optional: true, min: 0, max: 200_000, step: 1000 },
	{
		id: 'loanRate',
		group: 'assumption',
		unit: 'percent',
		min: 2,
		max: 10,
		step: 0.1,
		presets: [button('low', LOAN_RATE_PRESETS.low), button('baseline', LOAN_RATE_PRESETS.baseline), button('high', LOAN_RATE_PRESETS.high)]
	},
	{
		id: 'superReturn',
		group: 'assumption',
		unit: 'percent',
		signed: true,
		min: 2,
		max: 12,
		step: 0.1,
		presets: [button('low', SUPER_RETURN_PRESETS.low), button('baseline', SUPER_RETURN_PRESETS.baseline), button('high', SUPER_RETURN_PRESETS.high)]
	},
	{ id: 'wageGrowth', group: 'assumption', unit: 'percent', signed: true, min: 0, max: 8, step: 0.1, presets: [button('baseline', WAGE_GROWTH_PRESET)] },
	{ id: 'priceGrowth', group: 'assumption', unit: 'percent', signed: true, min: 0, max: 8, step: 0.1, presets: [button('baseline', PRICE_GROWTH_PRESET)] },
	// Optional: blank is 67. Its slider starts at the age super can be reached, which is a rule: see `sliderRange`.
	{ id: 'retirementAge', group: 'assumption', unit: 'age', optional: true, min: 0, max: 0, step: 1 }
];

/** The fields the results wait for: every one but the offset cushion and the retirement age. */
export const NEEDED_FIELDS: FieldSpec[] = FIELDS.filter((field) => !field.optional);

/**
 * The take-home field in its other form: the visitor's salary before tax, a year, typed in place
 * of the take-home pay (the plan, F61 item 12). It keeps the field's place and id among the twelve.
 */
export const SALARY_FIELD: FieldSpec = { id: 'takeHome', group: 'yours', unit: 'dollars', cents: true, min: 10_000, max: 300_000, step: 1000, salaryForm: true };

/**
 * The extra amount in its main form: what the visitor could spare from each pay, after tax, by
 * the frequency already chosen (the plan, F61 item 14). It keeps the field's place and id; the
 * page works it back to the before-tax amount a year the engine takes. Its slider is set by
 * `sliderRange`: these are the monthly ends until the room under the cap is known.
 */
export const SPARE_FIELD: FieldSpec = { id: 'extraPerYear', group: 'yours', unit: 'dollars', cents: true, min: 0, max: 2000, step: 10, spareForm: true };

export const FIELD_IDS: FieldId[] = FIELDS.map((field) => field.id);

export function fieldSpec(id: FieldId): FieldSpec {
	return FIELDS.find((field) => field.id === id)!;
}

/** The engine's name for a field's input. Take-home pay is half of the engine's `pay`. */
export function engineName(id: FieldId): string {
	return id === 'takeHome' ? 'pay' : id;
}

/** Fortnightly pay is a little under half of monthly pay, so its slider covers half the range. */
const FORTNIGHTLY_TAKE_HOME: Range = { min: 500, max: 7000, step: 25 };
/** The same for the amount spared from each pay. */
const FORTNIGHTLY_SPARE: Range = { min: 0, max: 1000, step: 5 };

/** How many years past the age super can be reached the retirement age's slider runs. The box takes more. */
const RETIREMENT_AGE_YEARS = 15;

export interface RangeFacts {
	frequency: PayFrequency | null;
	/** The age from which super can be reached, from the rules file. */
	preservationAge: number;
	/** This year's cap, from the rules file. */
	cap: number;
	/** The first year's room under the cap, once the salary and the salary sacrifice already in place are known. */
	room: number | null;
	/** What that room takes out of each pay, once how often pay arrives is known too. */
	roomPerPay?: number | null;
}

/**
 * What a field's slider covers. Four fields take theirs from somewhere else: the retirement age starts
 * at the age super can be reached; take-home pay moves with how often it is paid; and the extra
 * amount ends at the cap until the first year's room under it is known, and at the room after
 * that. In its spare form the extra amount moves with how often pay arrives, and ends at what the
 * room takes out of each pay.
 */
export function sliderRange(spec: FieldSpec, facts: RangeFacts): Range {
	const { frequency, preservationAge, cap, room } = facts;
	if (spec.salaryForm) return { min: spec.min, max: spec.max, step: spec.step };
	// The amount spared each pay ends where the room under the cap does, once that is known in
	// pay: the room's own cost each pay, rounded down to a step.
	if (spec.spareForm) {
		const base = frequency === 'fortnightly' ? FORTNIGHTLY_SPARE : { min: spec.min, max: spec.max, step: spec.step };
		const roomPerPay = facts.roomPerPay ?? null;
		if (roomPerPay === null) return base;
		return { ...base, max: Math.max(base.step, Math.floor(roomPerPay / base.step) * base.step) };
	}
	if (spec.id === 'retirementAge') return { min: preservationAge, max: preservationAge + RETIREMENT_AGE_YEARS, step: spec.step };
	if (spec.id === 'takeHome' && frequency === 'fortnightly') return FORTNIGHTLY_TAKE_HOME;
	if (spec.id === 'extraPerYear') {
		const end = room === null ? cap : Math.floor(room / spec.step) * spec.step;
		// A slider needs somewhere to go: with no room at all it keeps one step.
		return { min: spec.min, max: Math.max(spec.step, end), step: spec.step };
	}
	return { min: spec.min, max: spec.max, step: spec.step };
}

/**
 * The years the month of birth's year list offers in a month (step 5k), latest first: from the
 * year someone turning the youngest age this month was born, back to the year someone reaching
 * the age super can be reached was born. Ends of the list can still make a month and year the
 * engine refuses (born later in the latest year, or before the month allowed in the first): its check says so.
 */
export function birthYears(today: YearMonth, preservationAge: number): number[] {
	const years: number[] = [];
	for (let year = today.year - LIMITS.youngestAge; year >= today.year - preservationAge; year--) years.push(year);
	return years;
}

/** A figure as the page shows it beside its slider: $500,000, $6,452.33, 5.4%, 5.25%, 25 years, 45. */
export function show(value: number, spec: FieldSpec): string {
	if (spec.unit === 'dollars') {
		const hasCents = Math.round(value * 100) % 100 !== 0;
		return hasCents ? `$${wholeNumber(Math.floor(value))}.${String(Math.round(value * 100) % 100).padStart(2, '0')}` : `$${wholeNumber(value)}`;
	}
	if (spec.unit === 'percent') return `${typedFigure(value)}%`;
	return `${value}`;
}

/** A figure as it sits in the number box when the box is not being typed in. */
export function inBox(value: number, spec: FieldSpec): string {
	const shown = show(value, spec);
	return shown.replace(/[$%]/g, '');
}

/** What was typed, as a number. Null for a blank box or anything that is not a figure. */
export function parseBox(text: string, spec: Pick<FieldSpec, 'signed'>): number | null {
	const cleaned = text.replace(/[$,%\s]/g, '');
	const pattern = spec.signed ? /^-?\d*\.?\d*$/ : /^\d*\.?\d*$/;
	if (cleaned === '' || cleaned === '.' || cleaned === '-' || cleaned === '-.' || !pattern.test(cleaned)) return null;
	const value = Number(cleaned);
	return Number.isFinite(value) ? value : null;
}

/** A slider's figure, kept to its steps and its ends. */
export function onStep(value: number, range: Range): number {
	const stepped = Math.round((value - range.min) / range.step) * range.step + range.min;
	return Math.min(range.max, Math.max(range.min, Math.round(stepped * 1000) / 1000));
}
