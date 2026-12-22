import { RULES_2026_27 } from '../../rules/2026-27.js';
import type { Rule, Rules } from '../../rules/types.js';
import { ageInMonths, firstYearRoom, payCost, sacrificeFromPay, salaryFromTakeHome } from '../index.js';
import { paysInYear } from '../../tax/withholding.js';
import type { AsEntered, ChartRun, Flag, FlagCode, MortgageVsSuperInputs, PayFrequency, Problem, YearMonth } from '../types.js';
import { cushionDrawn } from './drawn.js';
import { FACTS, type Facts, type SuperOffsetFacts } from './facts.js';
import { FIELDS, NEEDED_FIELDS, SALARY_FIELD, SPARE_FIELD, asRate, show, type FieldId, type FieldSpec, type NumberFieldId } from './fields.js';
import { dollars, financialYear, longDate, monthYear, percentPlain } from './format.js';
import { TEXT } from './text.js';

/**
 * Turns what the visitor has entered, and what the engine returns, into what the page shows.
 *
 * It has no wording of its own: every sentence is built by `text.ts`. And it does no sum the
 * engine has done. What the charts draw is worked out the same way beside this file, in
 * `chart-models.ts`, and the words under them in `description.ts`.
 */

export { factsFrom } from './facts.js';

const MONTHS_IN_YEAR = 12;

// ---------------------------------------------------------------------------------------------
// What the visitor has entered

/**
 * The fields that hold one number, as the page holds them: a rate is 5.4 for 5.4%, and blank is
 * null. The month of birth is held beside them, in `Entry.birthMonth`.
 */
export type Values = Record<NumberFieldId, number | null>;

/** The month of birth as its two lists hold it (step 5k): each half blank until it is chosen. */
export interface BirthEntry {
	year: number | null;
	/** 1 is January. */
	month: number | null;
}

/** The month of birth, once both its halves are chosen. */
export function birthMonthOf(entry: Entry): YearMonth | null {
	const born = entry.birthMonth;
	return born && born.year !== null && born.month !== null ? { year: born.year, month: born.month } : null;
}

/** The take-home field's two forms: the take-home pay, worked back to a salary, or the salary itself. */
export type PayForm = 'takeHome' | 'salary';

export interface Entry {
	/** The month the run starts in. The page that hosts the tool hands it in. */
	today: YearMonth | null;
	values: Values;
	/** The month of birth, as its two lists hold it. Not chosen unless said. */
	birthMonth?: BirthEntry;
	frequency: PayFrequency | null;
	/** The salary before tax typed in the salary form. Used only while that form is shown. */
	salary: number | null;
	/** Which form the take-home field is in. The take-home form unless said. */
	payForm?: PayForm;
	/**
	 * Which form the extra amount is in. The year form unless said, so an entry written before the
	 * spare form existed reads as it did; the page itself opens on the spare form.
	 */
	extraForm?: ExtraForm;
	/** What the visitor could spare from each pay, typed in the spare form. Used only while that form is shown. */
	spare?: number | null;
}

/**
 * The extra amount's two forms (the plan, F61 item 14): what the visitor could spare from each
 * pay, after tax, worked back to a before-tax amount a year; or the before-tax amount a year itself.
 */
export type ExtraForm = 'spare' | 'year';

const inSalaryForm = (entry: Entry) => entry.payForm === 'salary';
export const inSpareForm = (entry: Entry) => entry.extraForm === 'spare';

/** The figure the take-home field holds in the form it is in. */
function payFigure(entry: Entry): number | null {
	return inSalaryForm(entry) ? entry.salary : entry.values.takeHome;
}

/** The figure the extra amount's field holds in the form it is in. */
function extraFigure(entry: Entry): number | null {
	return inSpareForm(entry) ? (entry.spare ?? null) : entry.values.extraPerYear;
}

/** The figure a field holds in the form it is in. The month of birth counts as set once both halves are. */
function figureOf(entry: Entry, id: FieldId): number | null {
	if (id === 'birthMonth') return birthMonthOf(entry) === null ? null : 1;
	if (id === 'takeHome') return payFigure(entry);
	if (id === 'extraPerYear') return extraFigure(entry);
	return entry.values[id];
}

/**
 * A per-pay figure as the visitor last set it, with the frequency it was set in, and the figure the
 * field shows now (step 19 of the simple version).
 */
export interface PerPayKept {
	typed: number;
	frequency: PayFrequency;
	shown: number;
}

/**
 * A per-pay figure (the take-home pay, the amount to spare) after a switch of how often pay arrives
 * (step 19 of the simple version, the owner's ruling, 2026-11-27): converted so the year stays the
 * same, x12/26 to fortnightly and x26/12 to monthly, to the cent (both boxes take cents).
 *
 * Every conversion is from the figure as typed and its frequency (`kept`), never from a figure already
 * converted, so switching back and forth with no edit between gives exactly the figure typed ($360 a
 * month is $166.15 a fortnight, and $360 again, not $359.99). A figure the field shows that is not the
 * one last converted to was set by the visitor since: it is the new figure typed. The first choice of
 * a frequency (`from` null) converts nothing, as before step 19: a figure typed then is read as typed.
 * A blank figure stays blank.
 */
export function perPayAfterSwitch(
	current: number | null,
	kept: PerPayKept | null,
	from: PayFrequency | null,
	to: PayFrequency,
	rules: Rules = RULES_2026_27
): { value: number | null; kept: PerPayKept | null } {
	if (current === null || from === null) return { value: current, kept: null };
	if (from === to) return { value: current, kept };
	const base = kept !== null && kept.shown === current ? kept : { typed: current, frequency: from };
	const value = base.frequency === to ? base.typed : Math.round(((base.typed * paysInYear(base.frequency, rules)) / paysInYear(to, rules)) * 100) / 100;
	return { value, kept: { typed: base.typed, frequency: base.frequency, shown: value } };
}

export function blankValues(): Values {
	return Object.fromEntries(FIELDS.filter((field) => field.id !== 'birthMonth').map((field) => [field.id, null])) as Values;
}

/** The entry as the engine takes it: rates as fractions of one, and anything not set left blank. */
export function toEntered(entry: Entry): AsEntered<MortgageVsSuperInputs> {
	const v = entry.values;
	const rate = (value: number | null) => (value === null ? null : asRate(value));
	// The salary form hands the engine the salary and how often pay arrives, and no take-home pay.
	const salaryForm = inSalaryForm(entry);
	const pay = entry.frequency === null ? null : salaryForm ? { frequency: entry.frequency } : v.takeHome === null ? null : { takeHome: v.takeHome, frequency: entry.frequency };
	return {
		today: entry.today,
		birthMonth: birthMonthOf(entry),
		pay,
		salaryBeforeTax: salaryForm ? (entry.salary ?? undefined) : undefined,
		existingSacrificePerYear: v.existingSacrificePerYear,
		loanBalance: v.loanBalance,
		loanYearsLeft: v.loanYearsLeft,
		// The spare form hands the engine the before-tax amount it stands for: the lowest that fits.
		// Until that is known, or when nothing fits, the engine is handed nothing for it.
		extraPerYear: inSpareForm(entry) ? spareFound(entry) : v.extraPerYear,
		// Optional: blank, or $0, and the engine runs no third trail.
		cushion: v.cushion,
		loanRate: rate(v.loanRate),
		superReturn: rate(v.superReturn),
		wageGrowth: rate(v.wageGrowth),
		priceGrowth: rate(v.priceGrowth),
		// Optional (step 4): blank hands the engine nothing, and it uses 67.
		retirementAge: v.retirementAge
	};
}

export type Missing = FieldId | 'frequency';

/**
 * What is still to set, in the order it sits on the page. How often pay arrives sits above the pay.
 * The offset cushion and the retirement age are never in it: both may stay blank.
 */
export function stillToSet(entry: Entry): Missing[] {
	const missing: Missing[] = [];
	for (const field of NEEDED_FIELDS) {
		if (field.id === 'takeHome' && entry.frequency === null) missing.push('frequency');
		if (figureOf(entry, field.id) === null) missing.push(field.id);
	}
	return missing;
}

/**
 * How many of the figures the results wait for are set (all but the two that may stay blank). The take-home
 * field counts once the figure of the form it is in and how often pay arrives are both set.
 */
export function figuresSet(entry: Entry): number {
	return NEEDED_FIELDS.filter((field) => (field.id === 'takeHome' ? payFigure(entry) !== null && entry.frequency !== null : figureOf(entry, field.id) !== null)).length;
}

export function missingName(missing: Missing, entry?: Entry): string {
	if (missing === 'frequency') return TEXT.pay.short;
	if (missing === 'takeHome' && entry && inSalaryForm(entry)) return TEXT.payForm.salary.short;
	if (missing === 'extraPerYear' && entry && inSpareForm(entry)) return TEXT.extraForm.spare.short;
	return TEXT.fields[missing].short;
}

/** The take-home field's label in the form it is in. */
export function payLabel(entry: Entry): string {
	return inSalaryForm(entry) ? TEXT.payForm.salary.label : TEXT.pay.label(entry.frequency);
}

/** The extra amount's label in the form it is in. The spare form names the pay by how often it arrives. */
export function extraLabel(entry: Entry): string {
	return inSpareForm(entry) ? TEXT.extraForm.label(entry.frequency) : TEXT.fields.extraPerYear.label;
}

/** The field the extra amount is in: the spare form or the year form. */
export function extraSpec(entry: Entry): FieldSpec {
	return inSpareForm(entry) ? SPARE_FIELD : FIELDS.find((field) => field.id === 'extraPerYear')!;
}

/**
 * The salary line under the salary sacrifice field, with the take-home form only: not yet known,
 * worked back, or not found. With the salary form it is hidden: the field shows the salary.
 */
export type SalaryLine = { state: 'notYet' } | { state: 'workedBack'; salary: number } | { state: 'notFound' } | { state: 'hidden' };

export function salaryLine(entry: Entry, rules: Rules = RULES_2026_27): SalaryLine {
	if (inSalaryForm(entry)) return { state: 'hidden' };
	const { takeHome, existingSacrificePerYear } = entry.values;
	if (takeHome === null || entry.frequency === null || existingSacrificePerYear === null) return { state: 'notYet' };
	const found = salaryFromTakeHome({ takeHome, frequency: entry.frequency, existingSacrificePerYear }, rules);
	return found === null ? { state: 'notFound' } : { state: 'workedBack', salary: found.lowest };
}

/** The salary a run would use, once it is known: the one typed, or the lowest worked back. */
function salaryKnown(entry: Entry, rules: Rules): number | null {
	if (inSalaryForm(entry)) return entry.salary !== null && entry.salary > 0 ? entry.salary : null;
	const line = salaryLine(entry, rules);
	return line.state === 'workedBack' ? line.salary : null;
}

/**
 * The room under the cap in the financial year the run starts in, from the engine, once the
 * salary, the salary sacrifice already in place and the start month are known (the plan, F61
 * item 3). The run's first year is the same sum, so the line and the run cannot differ.
 */
export function extraRoom(entry: Entry, rules: Rules = RULES_2026_27): RoomFigures | null {
	const salary = salaryKnown(entry, rules);
	const existing = entry.values.existingSacrificePerYear;
	if (entry.today === null || salary === null || existing === null || existing < 0) return null;
	const wageGrowth = entry.values.wageGrowth === null ? null : asRate(entry.values.wageGrowth);
	const room = firstYearRoom({ today: entry.today, salary, existingSacrificePerYear: existing, wageGrowth }, rules);
	return room === null ? null : { ...room, existing };
}

export interface RoomFigures {
	financialYear: number;
	cap: number;
	room: number;
	/** The salary sacrifice already in place, a year. With none, the line names the employer alone. */
	existing?: number;
}

/**
 * The room line's words. A room that shows as $0 (under 50 cents) takes the "no room" form. With
 * no salary sacrifice in place, the line names the employer's contributions alone (F62 item 3).
 */
export function roomSentence(room: RoomFigures, facts: Facts = FACTS): string {
	const employerOnly = room.existing === 0;
	if (dollars(room.room) === '$0') return employerOnly ? TEXT.room.noneEmployerOnly(room.financialYear, room.cap, facts) : TEXT.room.none(room.financialYear, room.cap, facts);
	return employerOnly ? TEXT.room.leftEmployerOnly(room.financialYear, room.cap, room.room, facts) : TEXT.room.left(room.financialYear, room.cap, room.room, facts);
}

// ---------------------------------------------------------------------------------------------
// The extra amount's two forms (the plan, F61 item 14)

/** What the pay is, once it is known: the salary the run uses, the salary sacrifice in place, and how often pay arrives. */
function payKnown(entry: Entry, rules: Rules): { salary: number; existingSacrificePerYear: number; frequency: PayFrequency } | null {
	const salary = salaryKnown(entry, rules);
	const existing = entry.values.existingSacrificePerYear;
	if (salary === null || existing === null || existing < 0 || entry.frequency === null) return null;
	return { salary, existingSacrificePerYear: existing, frequency: entry.frequency };
}

/**
 * The amount spared each pay, worked back by the engine to the before-tax amounts a year that
 * take that much out of each pay. Not yet known until the pay is; too much when no salary
 * sacrifice smaller than the pay could take that much out.
 */
export type SpareWorkedBack = { state: 'notYet' } | { state: 'found'; lowest: number; highest: number; matches: number } | { state: 'tooMuch' };

export function spareWorkedBack(entry: Entry, rules: Rules = RULES_2026_27): SpareWorkedBack {
	const spare = entry.spare ?? null;
	const pay = payKnown(entry, rules);
	if (spare === null || pay === null) return { state: 'notYet' };
	const found = sacrificeFromPay({ ...pay, sparedPerPay: spare }, rules);
	if (found === null) return { state: 'tooMuch' };
	return { state: 'found', lowest: found.lowest, highest: found.highest, matches: found.matches.length };
}

/** The before-tax amount a year the spare form hands the engine, or null while there is none. */
function spareFound(entry: Entry, rules: Rules = RULES_2026_27): number | null {
	const back = spareWorkedBack(entry, rules);
	return back.state === 'found' ? back.lowest : null;
}

/** What a before-tax amount a year takes out of each pay, to the cent: the run's own sum. */
function costEachPay(entry: Entry, sacrificePerYear: number, rules: Rules): number | null {
	const pay = payKnown(entry, rules);
	if (pay === null) return null;
	return Math.round(payCost({ ...pay, sacrificePerYear }, rules) * 100) / 100;
}

/** What the room under the cap takes out of each pay, once the room and the pay are known. The spare form's slider ends there. */
export function roomPerPay(entry: Entry, rules: Rules = RULES_2026_27): number | null {
	const room = extraRoom(entry, rules);
	return room === null ? null : costEachPay(entry, room.room, rules);
}

/** Whether a room shows as more than $0. With no room, the room line says so and no other line repeats it. */
const roomShown = (room: RoomFigures | null): room is RoomFigures => room !== null && dollars(room.room) !== '$0';

/**
 * The line that says what the field's figure is in the other form: the before-tax amount a
 * spare stands for, or what a before-tax amount takes out of each pay. Null when the field is blank,
 * and, in the year form, when the amount is more than the pay can give (the results say so).
 */
export function extraConversion(entry: Entry, rules: Rules = RULES_2026_27): string | null {
	const lines = TEXT.extraForm.lines;
	const room = extraRoom(entry, rules);
	const frequency = entry.frequency;
	if (inSpareForm(entry)) {
		if ((entry.spare ?? null) === null) return null;
		const back = spareWorkedBack(entry, rules);
		if (back.state === 'notYet') return lines.spareNotYet;
		if (back.state === 'tooMuch') return lines.spareTooMuch;
		const over = roomShown(room) && back.lowest > room.room;
		if (over && frequency !== null) return lines.spareOverRoom(back.lowest, room.room, costEachPay(entry, room.room, rules)!, frequency);
		// Step 19 (the owner, 2026-11-27): a fortnight's share when paid fortnightly, a month's when paid
		// monthly, as the field's label names the pay. A figure worked back always has its frequency.
		const paid = frequency ?? 'monthly';
		const standsFor = lines.spareStandsFor(back.lowest / paysInYear(paid, rules), back.lowest, paid);
		return back.matches > 1 ? `${standsFor} ${lines.spareBand(back.lowest, back.highest)}` : standsFor;
	}
	const year = entry.values.extraPerYear;
	if (year === null) return null;
	const pay = payKnown(entry, rules);
	if (pay === null || frequency === null) return lines.yearNotYet;
	if (year < 0 || pay.existingSacrificePerYear + year >= pay.salary) return null;
	if (roomShown(room) && year > room.room) return lines.yearOverRoom(costEachPay(entry, room.room, rules)!, frequency);
	return lines.yearTakes(costEachPay(entry, year, rules)!, frequency);
}

/** The lines under the extra amount's hint: the room under the cap, then what the figure is in the other form. */
export function extraLines(entry: Entry, rules: Rules = RULES_2026_27): string[] {
	const room = extraRoom(entry, rules);
	const conversion = extraConversion(entry, rules);
	return [...(room === null ? [] : [roomSentence(room)]), ...(conversion === null ? [] : [conversion])];
}

/**
 * The line printed under the extra amount in its spare form, so a sheet shows the before-tax
 * amount the run used. Only once that amount is known; the year form needs none.
 */
export function extraOnPaper(entry: Entry, rules: Rules = RULES_2026_27): string | null {
	if (!inSpareForm(entry) || spareWorkedBack(entry, rules).state !== 'found') return null;
	return extraConversion(entry, rules);
}

/**
 * The line under the title that is on paper only: what this printed page is a record of. Null
 * until the page has handed the tool its start month.
 */
export function paperRecord(today: YearMonth | null, workedOut: boolean, facts: Facts = FACTS): string | null {
	if (today === null) return null;
	return workedOut ? TEXT.paper.record(today, facts) : TEXT.paper.noResult(today, facts);
}

// ---------------------------------------------------------------------------------------------
// A run that was refused

/**
 * Why the engine refused a month of birth (step 5k): after this month, under the youngest age
 * this month, or reaching the age super can be reached this month or before. The engine gives
 * all three one code; the two months tell them apart. A month or year that is not a whole number
 * cannot come from the two lists, and is read as under the youngest age.
 */
export type BirthMonthProblem = 'afterToday' | 'under' | 'over';

export function birthMonthProblem(entered: AsEntered<MortgageVsSuperInputs>, rules: Rules = RULES_2026_27): BirthMonthProblem {
	const born = entered.birthMonth;
	const today = entered.today;
	if (!born || !today || typeof born.year !== 'number' || typeof born.month !== 'number' || typeof today.year !== 'number' || typeof today.month !== 'number') return 'under';
	const age = ageInMonths({ year: born.year, month: born.month }, { year: today.year, month: today.month });
	if (age < 0) return 'afterToday';
	return age >= rules.preservationAge.value * MONTHS_IN_YEAR ? 'over' : 'under';
}

/**
 * A sentence for each problem that is not a blank field, in the order the engine found them.
 * Handed the entry, it first says when the amount spared each pay is more than any salary
 * sacrifice could take out: the engine is then handed no extra amount, so it has no problem of
 * its own to report.
 */
export function problemSentences(problems: Problem[], entered: AsEntered<MortgageVsSuperInputs>, facts: Facts = FACTS, entry?: Entry): string[] {
	const sentences: string[] = [];
	if (entry && inSpareForm(entry) && spareWorkedBack(entry).state === 'tooMuch') sentences.push(TEXT.extraForm.lines.spareTooMuch);
	for (const problem of problems) {
		if (problem.code === 'INPUT_OUT_OF_RANGE' && problem.field === 'birthMonth') {
			sentences.push(TEXT.birthMonth.refused[birthMonthProblem(entered)](facts));
		} else if (problem.code === 'INPUT_OUT_OF_RANGE') {
			const sentence = TEXT.problems.INPUT_OUT_OF_RANGE[problem.field ?? ''];
			if (sentence) sentences.push(sentence(facts));
		} else if (problem.code === 'SALARY_NOT_FOUND') {
			if (entered.pay && typeof entered.pay.takeHome === 'number') sentences.push(TEXT.problems.SALARY_NOT_FOUND(entered.pay.takeHome, entered.pay.frequency, facts));
		} else if (problem.code === 'START_BEFORE_RULES') {
			sentences.push(TEXT.problems.START_BEFORE_RULES(facts));
		}
	}
	return sentences;
}

// ---------------------------------------------------------------------------------------------
// Flags and ages

export const flagged = (flags: Flag[], code: FlagCode) => flags.find((flag) => flag.code === code);

/**
 * The age at the end of the first `months` months of the run, for a run that starts at an age of
 * `startMonths` months (`startAgeMonths`, from the month of birth): the age a chart's mark names
 * there.
 */
export function ageAfter(startMonths: number, months: number): { years: number; months: number } {
	const total = startMonths + months;
	return { years: Math.floor(total / MONTHS_IN_YEAR), months: total % MONTHS_IN_YEAR };
}

// ---------------------------------------------------------------------------------------------
// What it takes out of pay

/**
 * From each $1,000 of the amount tested in the first year, what reaches super and what reaches the
 * offset. Null when the first year tests nothing. The sentence and chart 1 both read it here, so
 * the two cannot differ.
 */
export function headStartPerThousand(run: Pick<ChartRun, 'years'>): { financialYear: number; intoSuper: number; intoOffset: number } | null {
	const first = run.years[0];
	if (first.extraUsed === 0) return null;
	return {
		financialYear: first.financialYear,
		intoSuper: (first.superContribution / first.extraUsed) * 1000,
		intoOffset: (first.offsetDeposit / first.extraUsed) * 1000
	};
}

/** With an offset cushion, one sentence more on the cushion trail, and the others count three trails. */
export function payChange(run: ChartRun, inputs: MortgageVsSuperInputs): string[] {
	const words = TEXT.results.pay;
	const first = run.years[0];
	const change = run.takeHomeChange;
	const cushion = run.cushionTrail !== undefined;
	const repayment = words.repayment(run.repayment, cushion);
	const perThousand = headStartPerThousand(run);
	if (perThousand === null) return [repayment];
	const full = cushionDrawn(run)?.cushionFull;
	return [
		words.headStart(perThousand.intoSuper, perThousand.intoOffset),
		...(cushion ? [full ? words.cushionDrawn(full.date) : words.cushionNotFull] : []),
		words.payslip(first.extraUsed, change.perPay, inputs.pay.frequency, change.perYearByWithholding),
		words.yearEnd(change.perYearAtYearEnd, change.perYearAtYearEnd / MONTHS_IN_YEAR, Math.abs(change.perYearByWithholding - change.perYearAtYearEnd), cushion),
		repayment
	];
}

// ---------------------------------------------------------------------------------------------
// "About this run": a sentence for each flag

/** The offset's figures in force for a financial year: the latest entry that has started by then. */
function superOffsetIn(year: number, facts: Facts): SuperOffsetFacts | undefined {
	const started = facts.superOffset.filter((entry) => entry.fromFinancialYear <= year);
	return started[started.length - 1];
}

/**
 * The low income super tax offset's figures for the flag's year, and the run's other figures when
 * the run crosses a change in them: a later change inside the run, or else the figures before the
 * flag's year's figures started, when the run began under them.
 */
function superOffsetWords(flagYear: number, years: ChartRun['years'], facts: Facts) {
	const now = superOffsetIn(flagYear, facts);
	if (!now) return null;
	const first = years[0].financialYear;
	const last = years[years.length - 1].financialYear;
	const later = facts.superOffset.find((entry) => entry.fromFinancialYear > now.fromFinancialYear && entry.fromFinancialYear <= last);
	if (later) return { now, other: { when: 'from' as const, year: later.fromFinancialYear, figures: later } };
	const previous = first < now.fromFinancialYear ? superOffsetIn(now.fromFinancialYear - 1, facts) : undefined;
	if (previous) return { now, other: { when: 'before' as const, year: now.fromFinancialYear, figures: previous } };
	return { now, other: null };
}

/** One sentence for each flag, in the engine's order. */
export function aboutThisRun(flags: Flag[], run: ChartRun, facts: Facts = FACTS): string[] {
	const sentences: string[] = [];
	const cushion = run.cushionTrail !== undefined;
	const yearOf = (flag: Flag) => run.years.find((year) => year.financialYear === flag.financialYear) ?? run.years[0];

	for (const flag of flags) {
		const year = yearOf(flag);
		switch (flag.code) {
			case 'SALARY_BAND':
				sentences.push(TEXT.flags.SALARY_BAND(run.salary.lowest ?? run.salary.used, run.salary.highest ?? run.salary.used));
				break;
			case 'CAP_REACHED':
				sentences.push(TEXT.flags.CAP_REACHED(year.financialYear, year.extraUsed, year.extraAsked, cushion));
				break;
			case 'NO_CAP_ROOM':
				sentences.push(TEXT.flags.NO_CAP_ROOM(year.financialYear, year.cap));
				break;
			case 'EXISTING_OVER_CAP':
				sentences.push(TEXT.flags.EXISTING_OVER_CAP(year.financialYear, year.cap));
				break;
			case 'EMPLOYER_CEILING':
				sentences.push(TEXT.flags.EMPLOYER_CEILING(year.financialYear, year.employerCeiling, facts));
				break;
			case 'DIVISION_293':
				sentences.push(TEXT.flags.DIVISION_293(year.financialYear, facts, cushion));
				break;
			case 'LOW_INCOME_SUPER_OFFSET_NOT_COUNTED': {
				const offset = superOffsetWords(year.financialYear, run.years, facts);
				if (offset && flag.amount !== undefined) sentences.push(TEXT.flags.LOW_INCOME_SUPER_OFFSET_NOT_COUNTED(year.financialYear, flag.amount, offset.now, offset.other, cushion));
				break;
			}
			case 'LOW_INCOME_LEVY_NOT_MODELLED':
				sentences.push(TEXT.flags.LOW_INCOME_LEVY_NOT_MODELLED(year.financialYear, facts, cushion));
				break;
			case 'RULES_OUT_OF_DATE':
				sentences.push(TEXT.flags.RULES_OUT_OF_DATE(facts));
				break;
		}
	}
	return sentences;
}

// ---------------------------------------------------------------------------------------------
// The assumptions and the rules, as tables

export interface AssumptionRow {
	name: string;
	value: string;
	kind: string;
}

/**
 * The figures with what the visitor has set, each with its kind, then what was measured. The offset
 * cushion has a row only when it is more than $0: with none there is no third trail to record.
 */
export function assumptionRows(entry: Entry): AssumptionRow[] {
	const words = TEXT.statements.assumptions;
	const kindOf = (spec: FieldSpec, value: number | null): string => {
		if (spec.group === 'yours' || value === null) return words.classes.input;
		const button = spec.presets?.find((preset) => preset.value === value);
		if (!button) return words.classes.input;
		return spec.id === 'loanRate' || spec.id === 'superReturn' ? words.fromButton(button.name) : words.fromAsic;
	};
	const born = birthMonthOf(entry);
	const rows = FIELDS.filter((field) => field.id !== 'cushion' || (entry.values.cushion ?? 0) !== 0).map((field) => {
		const pay = field.id === 'takeHome';
		const extra = field.id === 'extraPerYear';
		const spec = pay && inSalaryForm(entry) ? SALARY_FIELD : extra ? extraSpec(entry) : field;
		const value = figureOf(entry, field.id);
		// The retirement age left blank (step 4): ASIC's 67, the rules' assumed retirement age.
		if (field.id === 'retirementAge' && value === null) {
			return { name: TEXT.fields.retirementAge.label, value: words.retirementBlank(FACTS.assumedRetirementAge), kind: words.retirementBlankKind };
		}
		// In the spare form the row also gives the before-tax amount the run used, once it is known.
		const standsFor = extra && inSpareForm(entry) ? spareFound(entry) : null;
		// The month of birth is no number: `figureOf` says only that it is set.
		const shown = value === null ? TEXT.common.notSet : field.id === 'birthMonth' && born ? monthYear(born) : show(value, spec);
		return {
			name: pay ? payLabel(entry) : extra ? extraLabel(entry) : TEXT.fields[field.id].label,
			value: standsFor === null ? shown : words.spareValue(shown, standsFor),
			kind: kindOf(spec, value)
		};
	});
	return [...rows, ...words.history.map((row) => ({ ...row, kind: words.classes.historical }))];
}

export interface RuleRow {
	key: string;
	name: string;
	value: string;
	source: string;
	checked: string;
}

/** Every rule in the dated rules file, with its plain name, as it was read and when. */
export function ruleRows(rules: Rules = RULES_2026_27, facts: Facts = FACTS): RuleRow[] {
	const words = TEXT.statements.rules;
	const scales = rules.residentTaxScales.value
		.map((scale, n) => {
			const brackets = scale.brackets.map((bracket) => words.values.bracket(percentPlain(bracket.rate), dollars(bracket.over))).join(', ');
			const year = financialYear(scale.fromFinancialYear);
			return n === 0 ? words.values.scaleFor(year, brackets) : words.values.scaleFrom(year, brackets);
		})
		.join(' ');
	const lito = rules.lowIncomeTaxOffset.value;
	const superOffsets = rules.lowIncomeSuperTaxOffset.value;
	const superOffset = [
		words.values.superOffsetRate(percentPlain(superOffsets[0].rate)),
		...superOffsets.map((entry, n) =>
			(n === 0 ? words.values.superOffsetFor : words.values.superOffsetFrom)(financialYear(entry.fromFinancialYear), dollars(entry.maximum), dollars(entry.incomeLimit))
		)
	].join(' ');
	const values: Record<keyof typeof words.names, string> = {
		concessionalCap: facts.cap,
		concessionalCapStep: facts.capStep,
		superGuaranteeRate: facts.superGuarantee,
		maximumContributionBase: facts.employerCeiling,
		maximumContributionBaseStep: dollars(rules.maximumContributionBaseStep.value),
		contributionsTax: facts.contributionsTax,
		residentTaxScales: scales,
		medicareLevy: facts.levy,
		medicareLevyFullFrom: facts.levyFullFrom,
		lowIncomeTaxOffset: words.values.lowIncomeTaxOffset(dollars(lito.full), dollars(lito.firstTaperAbove), dollars(lito.secondTaperAmount), dollars(lito.secondTaperAbove), dollars(lito.nilFrom)),
		division293Threshold: facts.division293,
		lowIncomeSuperTaxOffset: superOffset,
		preservationAge: facts.preservationAge,
		ttrMaximumDraw: facts.ttrMaximum,
		ttrMinimumDraw: facts.ttrMinimum,
		unrestrictedAccessAge: facts.unrestrictedAge,
		assumedRetirementAge: facts.assumedRetirementAge,
		withholdingScale: words.values.bands(rules.withholdingScale.value.length),
		paysPerYear: `${TEXT.pay.options.monthly} ${rules.paysPerYear.value.monthly}, ${TEXT.pay.options.fortnightly} ${rules.paysPerYear.value.fortnightly}`
	};
	return (Object.keys(words.names) as (keyof typeof words.names)[]).map((key) => {
		const rule = rules[key] as Rule<unknown>;
		return { key, name: words.names[key], value: values[key], source: rule.source, checked: longDate(rule.checked) };
	});
}
