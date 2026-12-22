import { RULES_2026_27 } from '../../rules/2026-27.js';
import type { Rules } from '../../rules/types.js';
import { startAgeMonths } from '../index.js';
import type { ChartMark, ChartRun, MortgageVsSuperInputs } from '../types.js';
import { chartIndex } from './chart-models.js';
import { cushionDrawn, dDrawn, hasExtra } from './drawn.js';
import { FACTS, type Facts } from './facts.js';
import { withoutDot, type PointLetter } from './point.js';
import { TEXT, type ScenarioWords } from './text.js';
import { ageAfter } from './view.js';

/**
 * The words under each chart (step 4 of the simple version, 2026-11-19): the scenario, what an
 * example shows, then a line for each of A, B and C, and the today's-dollars line. Each line is built
 * by one function from the engine's own figures for that month, in today's dollars, and every word
 * is in `text.ts` (`TEXT.charts.simple.describe`). The A and B lines are built the same way from the
 * same kind of figures, so they mirror (RG 36.24).
 *
 * Which lines a chart gets:
 * - Nothing followed (`hasExtra`): the "nothing" line, then C; or, when an extra amount was entered
 *   and the cap left no room for any of it, the "no room" line, then C (the owner, 2026-11-21).
 * - Otherwise: A when the chart draws it (at or before B); else "No A" when the super trail still
 *   owes something at B; else none (the loans are both paid off by B, and the C line says so).
 *   Then B, or "B paid off" when the offset trail's loan was paid off by its own repayments first;
 *   then "At B"; then C.
 * - With a cushion entered, before "At B": the month it is full and D (or "No D", by A's rule), and the
 *   third trail joins "At B"; or, when that trail is not drawn (`cushionDrawn`), one line that says why.
 *
 * An age is the age at the end of the mark's month, as the chart and its hover line give it
 * (`chartIndex`, `ageAfter`).
 */

const words = TEXT.charts.simple.describe;

export type LineId = 'A' | 'noA' | 'B' | 'bPaidOff' | 'atB' | 'C' | 'nothing' | 'noRoom' | 'cushionFull' | 'D' | 'noD' | 'cushionNotFull' | 'cushionFullAtB';

/**
 * The point a line under a chart is about, drawn as its bullet (step 13 of the simple version, the
 * owner, 2026-11-24): A's line, B's (and "B paid off"), "At point B", C's. The other lines ("No point
 * A", nothing followed, no room) are about no point on the chart, so they have no bullet.
 */
export function linePoint(id: LineId): PointLetter | null {
	if (id === 'A') return 'A';
	if (id === 'B' || id === 'bPaidOff' || id === 'atB') return 'B';
	if (id === 'C') return 'C';
	if (id === 'D') return 'D';
	return null;
}

/** A line as a reader sees it: its own point's dot is its bullet, not in its text. */
export function shownText(line: DescribedLine): string {
	return withoutDot(line.text, linePoint(line.id));
}

export interface DescribedLine {
	id: LineId;
	text: string;
}

export interface ChartDescription {
	scenario: string;
	/** What an example shows; null for the visitor's own chart. */
	shows: string | null;
	lines: DescribedLine[];
	todaysDollars: string;
}

/** The age at the end of a mark's month. */
function ageOf(mark: ChartMark, start: number) {
	return ageAfter(start, chartIndex(mark));
}

/**
 * The scenario line, in the second person, the same for an example and for the results (step 6):
 * "You are 50 in October 2026, ...". The age is in whole years at the start month.
 */
export function scenarioLine(inputs: MortgageVsSuperInputs): string {
	const salary = inputs.salaryBeforeTax;
	const takeHome = inputs.pay.takeHome;
	const pay: ScenarioWords['pay'] =
		salary === undefined && takeHome !== undefined ? { kind: 'takeHome', amount: takeHome, frequency: inputs.pay.frequency } : { kind: 'salary', amount: salary ?? 0 };
	return words.scenario({
		age: ageAfter(startAgeMonths(inputs), 0).years,
		start: inputs.today,
		pay,
		loanBalance: inputs.loanBalance,
		loanYearsLeft: inputs.loanYearsLeft,
		extraPerYear: inputs.extraPerYear,
		loanRate: inputs.loanRate,
		superReturn: inputs.superReturn,
		wageGrowth: inputs.wageGrowth,
		existingSacrificePerYear: inputs.existingSacrificePerYear,
		cushion: inputs.cushion ?? undefined,
		retirementAge: inputs.retirementAge ?? null
	});
}

/** Whether the chart draws A: something was added, and A comes at or before B. */
function aDrawn(run: ChartRun): ChartMark | null {
	const a = run.superCoversLoan;
	if (!hasExtra(run) || a === null) return null;
	return run.goal === null || a.row <= run.goal.row ? a : null;
}

/** A: the super from the extra amount reaches what the super trail owes. Null when the chart has no A. */
export function aLine(run: ChartRun, start: number, rules: Rules = RULES_2026_27, facts: Facts = FACTS): string | null {
	const a = aDrawn(run);
	if (a === null) return null;
	const month = run.months[a.row];
	const age = ageOf(a, start);
	return words.a(a.date, age, month.superTrail.tested.today, month.superTrail.loan.today, age.years < rules.preservationAge.value, facts);
}

/** No A: something was added, A is not drawn, and the super trail still owes something at B. */
export function noALine(run: ChartRun): string | null {
	if (!hasExtra(run) || aDrawn(run) !== null || run.goal === null) return null;
	const month = run.months[run.goal.row];
	if (month.superTrail.loan.ofTheDay <= 0) return null;
	return words.noA(month.superTrail.tested.today, month.superTrail.loan.today);
}

/** B: the money in the offset reaches what the offset trail owes, or its loan is paid off first. */
export function bLine(run: ChartRun, start: number): { id: 'B' | 'bPaidOff'; text: string } | null {
	const b = run.goal;
	if (!hasExtra(run) || b === null) return null;
	const month = run.months[b.row];
	const age = ageOf(b, start);
	return b.offsetCoversLoan ? { id: 'B', text: words.b(b.date, age, month.offsetTrail.offset.today, month.offsetTrail.loan.today) } : { id: 'bPaidOff', text: words.bPaidOff(b.date, age) };
}

/** At B: the trails side by side, the third one too when it is drawn. */
export function atBLine(run: ChartRun): string | null {
	const b = run.goal;
	if (!hasExtra(run) || b === null) return null;
	const month = run.months[b.row];
	const third = cushionDrawn(run)?.months[b.row];
	const two = words.atB(month.offsetTrail.offset.today, month.offsetTrail.loan.today, month.superTrail.tested.today, month.superTrail.loan.today);
	return third ? two + words.atBCushion(third.offset.today, third.tested.today, third.loan.today) : two;
}

/**
 * The month the cushion is full; or, when the third trail is not drawn, why: the cushion is not full by
 * B, or is full only in B's own month. Null with no cushion, or nothing followed.
 */
export function cushionLine(run: ChartRun, start: number, entered: number): DescribedLine | null {
	const trail = run.cushionTrail;
	if (!trail || !hasExtra(run)) return null;
	const drawn = cushionDrawn(run);
	if (drawn !== null) {
		const full = drawn.cushionFull;
		return { id: 'cushionFull', text: words.cushionFull(full.date, ageOf(full, start), entered, drawn.months[full.row].offset.today) };
	}
	if (run.goal === null) return null;
	if (trail.cushionFull !== null) return { id: 'cushionFullAtB', text: words.cushionFullAtB(trail.cushionFull.date) };
	const atB = trail.months[run.goal.row].offset;
	return { id: 'cushionNotFull', text: words.cushionNotFull(atB.ofTheDay, atB.today, entered) };
}

/**
 * D: the offset and the super from the extra amount together reach what the cushion trail owes. When
 * the offset would cover the loan alone it has the credit, whether or not the super would too: money
 * in the offset can be used at any time. What paying the loan off would leave is worked out from
 * the whole dollars the line shows, so a reader's own sum agrees with it.
 */
export function dLine(run: ChartRun, start: number, rules: Rules = RULES_2026_27, facts: Facts = FACTS): string | null {
	const d = dDrawn(run);
	if (d === null) return null;
	const { offset, tested, loan } = run.cushionTrail!.months[d.row];
	const age = ageOf(d, start);
	const covers = offset.ofTheDay >= loan.ofTheDay ? 'offset' : tested.ofTheDay >= loan.ofTheDay ? 'super' : 'together';
	const [inOffset, inSuper, owed] = [offset.today, tested.today, loan.today].map(Math.round);
	const left = Math.max(0, inOffset + (covers === 'together' ? inSuper : 0) - owed);
	return words.d(d.date, age, covers, inOffset, inSuper, owed, left, age.years < rules.preservationAge.value, facts);
}

/** No D: the third trail is drawn, D is not, and that trail still owes something at B. */
export function noDLine(run: ChartRun): string | null {
	const drawn = cushionDrawn(run);
	if (drawn === null || dDrawn(run) !== null || run.goal === null) return null;
	const { offset, tested, loan } = drawn.months[run.goal.row];
	return loan.ofTheDay <= 0 ? null : words.noD(offset.today, tested.today, loan.today);
}

/** C: the loan paid off by its normal repayments alone. */
export function cLine(run: ChartRun, start: number): string | null {
	const c = run.loanEnds;
	return c === null ? null : words.c(c.date, ageOf(c, start));
}

/** With nothing followed: only the loan. No extra amount entered, or no room under the cap for it. */
export function nothingLine(run: ChartRun, start: number, extraPerYear: number): { id: 'nothing' | 'noRoom'; text: string } | null {
	const c = run.loanEnds;
	if (hasExtra(run) || c === null) return null;
	const age = ageOf(c, start);
	return extraPerYear > 0 ? { id: 'noRoom', text: words.noRoom(c.date, age) } : { id: 'nothing', text: words.nothing(c.date, age) };
}

/** The today's-dollars line: the rates, and the age they switch at, 67 or the age entered. */
export function todaysDollarsLine(run: ChartRun, inputs: Pick<MortgageVsSuperInputs, 'wageGrowth' | 'priceGrowth' | 'retirementAge'>): string {
	const entered = inputs.retirementAge !== undefined && inputs.retirementAge !== null;
	return words.todaysDollars(inputs.wageGrowth, inputs.priceGrowth, run.assumedRetirementAge.age, entered);
}

/**
 * Everything under one chart. `who`: an example's place among the examples, counted from 0, or 'own'
 * for the visitor's chart.
 */
export function describeChart(run: ChartRun, inputs: MortgageVsSuperInputs, who: { example: number } | 'own', facts: Facts = FACTS): ChartDescription {
	const start = startAgeMonths(inputs);
	const lines: DescribedLine[] = [];
	const add = (id: LineId, text: string | null) => {
		if (text !== null) lines.push({ id, text });
	};
	if (!hasExtra(run)) {
		const nothing = nothingLine(run, start, inputs.extraPerYear);
		if (nothing !== null) lines.push(nothing);
	} else {
		add('A', aLine(run, start, RULES_2026_27, facts));
		add('noA', noALine(run));
		const b = bLine(run, start);
		if (b !== null) lines.push(b);
		const cushion = cushionLine(run, start, inputs.cushion ?? 0);
		if (cushion !== null) lines.push(cushion);
		add('D', dLine(run, start, RULES_2026_27, facts));
		add('noD', noDLine(run));
		add('atB', atBLine(run));
	}
	add('C', cLine(run, start));
	return {
		scenario: scenarioLine(inputs),
		shows: who === 'own' ? null : (words.shows(facts)[who.example] ?? null),
		lines,
		todaysDollars: todaysDollarsLine(run, inputs)
	};
}
