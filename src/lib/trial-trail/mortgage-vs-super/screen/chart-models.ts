import { RULES_2026_27 } from '../../rules/2026-27.js';
import type { Rules } from '../../rules/types.js';
import { startAgeMonths } from '../index.js';
import type { ChartMark, ChartRun, MortgageVsSuperInputs, TrailName, YearMonth } from '../types.js';
import { ageTicks, linear, roundTicks } from './chart-scale.js';
import { FOUR_EXAMPLES } from './examples.js';
import { dollars } from './format.js';
import { TEXT } from './text.js';
import { ageAfter, headStartPerThousand } from './view.js';

/**
 * Turns a run into what the two charts draw, and into the words on them: the $1,000 chart under
 * "What it takes out of your pay", and the simple version's chart (since step 4 of the simple
 * version the only chart of the run; the old time, clearing and range charts are gone).
 *
 * Like `view.ts`, it has no wording of its own: every word is built by `text.ts`. And it does no
 * sum the engine has done. A figure on a chart is the engine's own figure for that thing, in
 * today's dollars, written by the same `dollars()` the sentences use, so a chart and the sentence
 * about the same thing cannot differ. What it works out for itself is where a month sits on an age
 * axis, and where a line between two of the engine's figures is drawn.
 */

const MONTHS_IN_YEAR = 12;
const THOUSAND = 1000;

export interface TableWords {
	caption: string;
	columns: string[];
	/** The first cell of a row is its heading. */
	rows: string[][];
}

/**
 * An age `index` months after a run that starts at an age of `startAgeMonths` months, in whole years and months. The same
 * sum the words under the chart name the marks' ages by (`ageAfter`).
 */
export function ageAt(startAgeMonths: number, index: number): { years: number; months: number } {
	return ageAfter(startAgeMonths, index);
}

// ---------------------------------------------------------------------------------------------
// Chart 1: the head start

export interface HeadStartChart {
	financialYear: number;
	/** Whole dollars of each $1,000 tested. What arrives and the tax on it add up to the $1,000. */
	intoSuper: number;
	superTax: number;
	intoOffset: number;
	offsetTax: number;
}

/** Null when the first year tests nothing. */
export function headStartChart(run: Pick<ChartRun, 'years'>): HeadStartChart | null {
	const perThousand = headStartPerThousand(run);
	if (perThousand === null) return null;
	const intoSuper = Math.round(perThousand.intoSuper);
	const intoOffset = Math.round(perThousand.intoOffset);
	return { financialYear: perThousand.financialYear, intoSuper, superTax: THOUSAND - intoSuper, intoOffset, offsetTax: THOUSAND - intoOffset };
}

export interface HeadStartWords {
	title: string;
	rows: { trail: TrailName; name: string; reaches: string; tax: string }[];
	spoken: string;
	fold: string;
	table: TableWords;
}

export function headStartWords(chart: HeadStartChart): HeadStartWords {
	const words = TEXT.charts.headStart;
	const title = words.title(chart.financialYear);
	const parts: { trail: TrailName; arrives: number; tax: number }[] = [
		{ trail: 'super', arrives: chart.intoSuper, tax: chart.superTax },
		{ trail: 'offset', arrives: chart.intoOffset, tax: chart.offsetTax }
	];
	return {
		title,
		rows: parts.map((part) => ({ trail: part.trail, name: words.rows[part.trail], reaches: words.reaches(part.trail, part.arrives), tax: words.tax(part.trail, part.tax) })),
		spoken: words.spoken(chart.financialYear, chart.intoSuper, chart.superTax, chart.intoOffset, chart.offsetTax),
		fold: TEXT.charts.common.tableFold,
		table: {
			caption: title,
			columns: words.columns,
			rows: parts.map((part) => [words.tableRows[part.trail], dollars(THOUSAND), dollars(part.tax), dollars(part.arrives)])
		}
	};
}

// ---------------------------------------------------------------------------------------------
// The simple version's chart (the design log, "The chart")

/**
 * The four lines: the super from the extra amount and the money in the offset (solid), and what
 * each trail still owes: the super trail's in dashes, the offset trail's in dots (step 3c, the
 * owner, 2026-11-17), so where the two loans are nearly equal neither hides the other.
 */
export type SimpleSeriesId = 'superTested' | 'superLoan' | 'offset' | 'offsetLoan';
export type SimpleLetter = 'A' | 'B' | 'C';
/** How a line is drawn. Solid: what the extra amount built. Dashes or dots: what a trail still owes. */
export type SimplePattern = 'solid' | 'dashes' | 'dots';

/** Each trail's pattern for what it still owes. */
const OWED_PATTERN: Record<TrailName, SimplePattern> = { super: 'dashes', offset: 'dots' };

export interface SimpleSeries {
	id: SimpleSeriesId;
	trail: TrailName;
	/** Solid, or the trail's own pattern for what it still owes (`OWED_PATTERN`). */
	pattern: SimplePattern;
	/** The start, then the end of each month, up to where the line stops. */
	values: number[];
}

export interface SimpleMark {
	letter: SimpleLetter;
	/** Months from the start of the run to the end of the mark's month (`chartIndex`). */
	index: number;
	/** The height the mark is drawn at: A on the super trail's loan, B on the offset trail's, C on $0. */
	value: number;
	date: YearMonth;
}

export interface SimpleChartModel {
	/** The age the run starts at, in months, from the month of birth. */
	startAgeMonths: number;
	/** The months drawn: the run's length. */
	months: number;
	series: SimpleSeries[];
	/** The lettered marks, in time order. */
	markers: SimpleMark[];
	/** 60 to 65, cut at the chart's end; null when the chart ends at or before 60. */
	band: { from: number; to: number } | null;
}

/**
 * The one place a chart run's row becomes a place on the chart. `ChartRun` counts its months from
 * row 0; the chart's index 0 is the start and index n is the end of the nth month, so a mark's
 * index is its row plus 1 (the plan, F91).
 */
export function chartIndex(mark: ChartMark): number {
	return mark.row + 1;
}

/**
 * Whether anything was added in any month: with no extra amount (or no room under the cap for it)
 * there is nothing to follow. The chart and the words under it both ask here, so they agree.
 */
export function hasExtra(run: ChartRun): boolean {
	return run.months.some((month) => month.superTrail.tested.ofTheDay !== 0 || month.offsetTrail.offset.ofTheDay !== 0);
}

/**
 * The chart, from a chart run. Every height is the engine's own figure in today's dollars. The
 * start is $0 for the two solid lines and the loan as entered for the two loans, as chart 3 starts.
 *
 * - Nothing tested (no extra amount): only the super trail's loan and C. No B and no solid lines.
 * - B is the goal month, also when the loan was paid off by its own repayments first. Both solid
 *   lines and the offset trail's loan stop at B. The super trail's loan goes on to the chart's end:
 *   after C it is the engine's own $0.
 * - A is drawn only when it is at or before B (the owner, 2026-11-17).
 * - The band runs from the preservation age to the age super can be taken in any amount, cut at the
 *   chart's end.
 */
export function simpleChart(run: ChartRun, inputs: Pick<MortgageVsSuperInputs, 'birthMonth' | 'today' | 'loanBalance'>, rules: Rules = RULES_2026_27): SimpleChartModel {
	const months = run.months.length;
	const start = startAgeMonths(inputs);
	const tested = hasExtra(run);
	const goal = tested && run.goal !== null ? chartIndex(run.goal) : null;
	const stop = goal ?? months;

	type Month = ChartRun['months'][number];
	const line = (id: SimpleSeriesId, trail: TrailName, owed: boolean, first: number, until: number, figure: (month: Month) => number): SimpleSeries => ({
		id,
		trail,
		pattern: owed ? OWED_PATTERN[trail] : 'solid',
		values: [first, ...run.months.slice(0, until).map(figure)]
	});
	const superLoan = line('superLoan', 'super', true, inputs.loanBalance, months, (month) => month.superTrail.loan.today);
	const offsetLoan = line('offsetLoan', 'offset', true, inputs.loanBalance, stop, (month) => month.offsetTrail.loan.today);
	const series: SimpleSeries[] = tested
		? [
				line('superTested', 'super', false, 0, stop, (month) => month.superTrail.tested.today),
				superLoan,
				line('offset', 'offset', false, 0, stop, (month) => month.offsetTrail.offset.today),
				offsetLoan
			]
		: [superLoan];

	const markers: SimpleMark[] = [];
	const a = run.superCoversLoan;
	if (tested && a !== null && (run.goal === null || a.row <= run.goal.row)) markers.push({ letter: 'A', index: chartIndex(a), value: superLoan.values[chartIndex(a)], date: a.date });
	if (goal !== null && run.goal !== null) markers.push({ letter: 'B', index: goal, value: offsetLoan.values[goal], date: run.goal.date });
	if (run.loanEnds !== null) markers.push({ letter: 'C', index: chartIndex(run.loanEnds), value: 0, date: run.loanEnds.date });

	const from = rules.preservationAge.value * MONTHS_IN_YEAR - start;
	const to = Math.min(rules.unrestrictedAccessAge.value * MONTHS_IN_YEAR - start, months);
	return { startAgeMonths: start, months, series, markers, band: from < months ? { from: Math.max(0, from), to } : null };
}

/** The figures a month is read as: each line still drawn at that month, in the order of the lines. */
export function simpleFigures(model: SimpleChartModel, index: number): { id: SimpleSeriesId; value: number }[] {
	return model.series.filter((series) => index < series.values.length).map((series) => ({ id: series.id, value: series.values[index] }));
}

/** The hover line: the age, then each line's figure that month, then the mark there, if any. */
export function simpleReadoutAt(model: SimpleChartModel, index: number): string {
	const common = TEXT.charts.common;
	const words = TEXT.charts.simple;
	const { years, months } = ageAt(model.startAgeMonths, index);
	const figures = simpleFigures(model, index).map((figure) => ({ name: words.lines[figure.id], value: figure.value }));
	const marked = model.markers.filter((marker) => marker.index === index).map((marker) => common.atMarker(marker.letter));
	return [words.readout(common.ageSaid(years, months, index === 0), figures), ...marked].join(' ');
}

export interface SimpleChartWords {
	/** One entry for each line drawn, with its sample drawn in the line's own trail and pattern. */
	key: { id: SimpleSeriesId; trail: TrailName; pattern: SimplePattern; label: string }[];
	yAxis: string;
	xAxis: string;
	readName: string;
	hint: string;
}

/**
 * The words on a chart. `example`: an example's place among the four, counted from 0, or null for
 * the visitor's own chart. The table under each chart is gone (step 4): the words under it carry
 * every marked figure.
 */
export function simpleChartWords(model: SimpleChartModel, example: number | null): SimpleChartWords {
	const common = TEXT.charts.common;
	const words = TEXT.charts.simple;
	// The two solid lines first, then the two loans, each loan with its own pattern and colour.
	const solidFirst = [...model.series].sort((a, b) => Number(a.pattern !== 'solid') - Number(b.pattern !== 'solid'));
	const key: SimpleChartWords['key'] = solidFirst.map((series) => ({ id: series.id, trail: series.trail, pattern: series.pattern, label: words.key[series.id] }));
	return {
		key,
		yAxis: common.todaysDollars,
		xAxis: example === null ? common.yourAge : words.age,
		readName: example === null ? words.readName : words.exampleReadName(example + 1, FOUR_EXAMPLES.length),
		hint: common.readHint
	};
}

/**
 * A mark's place: its dot, and its letter above it, moved sideways when it would sit on another
 * letter. Where marks overlap, the latest keeps the filled dot and each one before it is a ring around
 * it, centred on that dot (step 3c, the owner, 2026-11-17).
 */
export interface PlacedLetter {
	letter: SimpleLetter;
	dotX: number;
	dotY: number;
	/** 0: the filled dot. 1 or more: a ring, 1 just outside the dot, 2 outside that. */
	ring: number;
	/** The dot's or the ring's radius. */
	r: number;
	x: number;
	y: number;
}

export interface SimpleChartLayout {
	width: number;
	height: number;
	plot: { left: number; right: number; top: number; bottom: number };
	yTicks: number[];
	xTicks: { index: number; age: number }[];
	letters: PlacedLetter[];
}

/** How wide one character of a tick is drawn, in pixels. */
const TICK_CHARACTER = 6.4;

/** A mark's dot. Two dots closer than its width, centre to centre, overlap. */
export const DOT_RADIUS = 4;
/** How much wider each ring is than the dot or ring inside it. */
export const RING_STEP = 3.5;
/** From a mark's dot to its letter's baseline, and how close two letters may be before they are moved apart. */
const LETTER_ABOVE = 8;
const LETTER_CLOSE = 14;
/** Letters moved apart are set this far from each other. */
const LETTER_STEP = 12;
/** Room right of the plot for the last letter and dot: there are no figures at the line ends. */
const SIMPLE_RIGHT = 14;

/**
 * The tallest the chart is drawn for its width (step 8b of the simple version): the chart and its
 * point lines fit a window 900 pixels tall. The calculator's own chart can be drawn taller while its
 * result is held in one column, to fill the window (step 15, `heldChartHeight` in `hold.ts`).
 */
export const SIMPLE_CHART_TALLEST = 420;
/** How tall the chart grows for each pixel of width, past 736 (46rem). */
const SIMPLE_CHART_RATIO = 0.38;

/**
 * How tall the chart is drawn, for a chart `width` pixels wide: the old time charts' heights up to
 * 46rem (240, then 280), so the four examples, the walk and paper are as they were; wider, as the
 * results chart is on a wide screen since step 8b, it grows with its width up to its tallest.
 */
export function simpleChartHeight(width: number): number {
	if (width < 480) return 240;
	return Math.min(SIMPLE_CHART_TALLEST, Math.max(280, Math.round(width * SIMPLE_CHART_RATIO)));
}

/**
 * Where everything on the chart goes, for a chart `width` pixels wide. It follows the chart's own
 * width, not the window's (the plan, F43). `tall`, when given, is a taller height asked for by the
 * calculator while its result is held (step 15); never less than the width's own height.
 */
export function layoutSimpleChart(model: SimpleChartModel, width: number, tall: number | null = null): SimpleChartLayout {
	const height = Math.max(simpleChartHeight(width), tall ?? 0);
	const highest = Math.max(...model.series.flatMap((series) => series.values));
	const yTicks = roundTicks(highest, 5);
	const top = 24;
	const bottom = height - 40;
	const left = Math.ceil(Math.max(...yTicks.map((tick) => dollars(tick).length)) * TICK_CHARACTER + 10);
	const right = Math.max(left + 1, Math.floor(width - SIMPLE_RIGHT));
	const x = linear([0, model.months], [left, right]);
	const y = linear([0, yTicks[yTicks.length - 1]], [bottom, top]);

	// Dots closer than one dot's width overlap. In each run of overlapping marks, in time order, the
	// latest keeps its filled dot and the ones before it become rings around it, the first outermost.
	const dots = model.markers.map((marker) => ({ x: x(marker.index), y: y(marker.value) }));
	const heaps: number[][] = [];
	dots.forEach((dot, n) => {
		const last = heaps[heaps.length - 1];
		if (last && last.some((other) => Math.hypot(dots[other].x - dot.x, dots[other].y - dot.y) < 2 * DOT_RADIUS)) last.push(n);
		else heaps.push([n]);
	});
	const drawnAs = heaps.flatMap((heap) => {
		const latest = dots[heap[heap.length - 1]];
		const outer = DOT_RADIUS + (heap.length - 1) * RING_STEP;
		return heap.map((_, k) => {
			const ring = heap.length - 1 - k;
			return { dotX: latest.x, dotY: latest.y, ring, r: DOT_RADIUS + ring * RING_STEP, outer };
		});
	});

	// Letters closer than a letter's size, across and down, are set in a row, in time order,
	// centred on their marks and kept inside the chart. Over rings, the letters sit above the
	// outermost ring.
	const wanted: PlacedLetter[] = model.markers.map((marker, n) => {
		const { outer, ...at } = drawnAs[n];
		return { letter: marker.letter, ...at, x: at.dotX, y: at.dotY - LETTER_ABOVE - (outer - DOT_RADIUS) };
	});
	const groups: PlacedLetter[][] = [];
	for (const letter of wanted) {
		const last = groups[groups.length - 1];
		if (last && last.some((other) => Math.abs(other.x - letter.x) < LETTER_CLOSE && Math.abs(other.y - letter.y) < LETTER_CLOSE)) last.push(letter);
		else groups.push([letter]);
	}
	const letters = groups.flatMap((group) => {
		if (group.length === 1) return group;
		const span = (group.length - 1) * LETTER_STEP;
		const centre = group.reduce((sum, letter) => sum + letter.x, 0) / group.length;
		const first = Math.max(left, Math.min(centre - span / 2, width - LETTER_STEP / 2 - span));
		const row = Math.min(...group.map((letter) => letter.y));
		return group.map((letter, n) => ({ ...letter, x: first + n * LETTER_STEP, y: row }));
	});

	return { width, height, plot: { left, right, top, bottom }, yTicks, xTicks: ageTicks(model.months, model.startAgeMonths), letters };
}
