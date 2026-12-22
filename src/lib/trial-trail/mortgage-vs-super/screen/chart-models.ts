import { RULES_2026_27 } from '../../rules/2026-27.js';
import type { Rules } from '../../rules/types.js';
import { startAgeMonths } from '../index.js';
import type { ChartMark, ChartRun, CushionTrail, MortgageVsSuperInputs, TrailName, YearMonth } from '../types.js';
import { ageTicks, linear, roundTicks } from './chart-scale.js';
import { FOUR_EXAMPLES } from './examples.js';
import { dollars } from './format.js';
import type { PointLetter } from './point.js';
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
 * owner, 2026-11-17), so where the two loans are nearly equal neither hides the other. With a cushion,
 * two more from the month it is full: what the third trail has built (solid) and still owes (dash-dots).
 */
export type SimpleSeriesId = 'superTested' | 'superLoan' | 'offset' | 'offsetLoan' | 'cushionBuilt' | 'cushionLoan';
/** The trails the chart can draw: the engine's two, and the third, with a cushion. */
export type ChartTrail = TrailName | 'cushion';
export type SimpleLetter = PointLetter;
/** How a line is drawn. Solid: what the extra amount built. Dashes, dots or dash-dots: what a trail still owes. */
export type SimplePattern = 'solid' | 'dashes' | 'dots' | 'dashdots';

/** Each trail's pattern for what it still owes. */
const OWED_PATTERN: Record<ChartTrail, SimplePattern> = { super: 'dashes', offset: 'dots', cushion: 'dashdots' };

export interface SimpleSeries {
	id: SimpleSeriesId;
	trail: ChartTrail;
	/** Solid, or the trail's own pattern for what it still owes (`OWED_PATTERN`). */
	pattern: SimplePattern;
	/** The start, then the end of each month, up to where the line stops. */
	values: number[];
	/** The chart index `values` starts at, for a line that starts later than the run: the third trail's two. */
	from?: number;
}

export interface SimpleMark {
	letter: SimpleLetter;
	/** Months from the start of the run to the end of the mark's month (`chartIndex`). */
	index: number;
	/** The height the mark is drawn at: A on the super trail's loan, B on the offset trail's, D on the cushion trail's, C on $0. */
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
	/** The month the cushion is full, at what the third trail has built by then. Only there when that trail is drawn. */
	cushion?: { index: number; value: number; date: YearMonth };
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
 * The third trail when the chart draws it, or null. It is drawn when its cushion is full before B:
 * until then it is the offset trail, and one that is full only in B's own month, or not by B, has no
 * line of its own. The chart and the words under it both ask here, so they agree.
 */
export function cushionDrawn(run: ChartRun): (CushionTrail & { cushionFull: ChartMark }) | null {
	const trail = run.cushionTrail;
	if (!trail || !hasExtra(run) || trail.cushionFull === null) return null;
	if (run.goal !== null && trail.cushionFull.row >= run.goal.row) return null;
	return { ...trail, cushionFull: trail.cushionFull };
}

/** The third trail's goal month when the chart marks it, D: at or before B, as A is. */
export function dDrawn(run: ChartRun): ChartMark | null {
	const d = cushionDrawn(run)?.goal ?? null;
	return d !== null && (run.goal === null || d.row <= run.goal.row) ? d : null;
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
 * - With a cushion that is full before B (`cushionDrawn`), the third trail's two lines run from that month
 *   to B, and D is drawn by A's rule. What that trail has built is its offset and its super together.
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

	const third = cushionDrawn(run);
	let cushion: SimpleChartModel['cushion'];
	if (third !== null) {
		const full = chartIndex(third.cushionFull);
		const drawn = third.months.slice(full - 1, stop);
		const built = drawn.map((month) => month.offset.today + month.tested.today);
		const owed = drawn.map((month) => month.loan.today);
		series.push(
			{ id: 'cushionBuilt', trail: 'cushion', pattern: 'solid', values: built, from: full },
			{ id: 'cushionLoan', trail: 'cushion', pattern: OWED_PATTERN.cushion, values: owed, from: full }
		);
		cushion = { index: full, value: built[0], date: third.cushionFull.date };
		const d = dDrawn(run);
		if (d !== null) {
			// In time order; in a month of its own with another mark, after A and before B.
			const index = chartIndex(d);
			const place = markers.findIndex((marker) => marker.index > index || (marker.index === index && marker.letter !== 'A'));
			markers.splice(place === -1 ? markers.length : place, 0, { letter: 'D', index, value: owed[index - full], date: d.date });
		}
	}

	const from = rules.preservationAge.value * MONTHS_IN_YEAR - start;
	const to = Math.min(rules.unrestrictedAccessAge.value * MONTHS_IN_YEAR - start, months);
	return { startAgeMonths: start, months, series, markers, ...(cushion ? { cushion } : {}), band: from < months ? { from: Math.max(0, from), to } : null };
}

/** The figures a month is read as: each line still drawn at that month, in the order of the lines. */
export function simpleFigures(model: SimpleChartModel, index: number): { id: SimpleSeriesId; value: number }[] {
	return model.series
		.map((series) => ({ id: series.id, value: series.values[index - (series.from ?? 0)] }))
		.filter((figure) => figure.value !== undefined);
}

/**
 * Each trail with what it has built and still owes that month, for the hover line with three trails.
 * Null when the third trail is not drawn, and after B, when only one line is left. Before the
 * cushion is full the offset trail and the cushion trail are one entry.
 */
function threeTrails(model: SimpleChartModel, index: number): { name: string; built: number; owed: number }[] | null {
	if (!model.cushion) return null;
	const names = TEXT.charts.simple.withCushion.names;
	const at = new Map(simpleFigures(model, index).map((figure) => [figure.id, figure.value]));
	const trail = (name: string, built: SimpleSeriesId, owed: SimpleSeriesId) => ({ name, built: at.get(built)!, owed: at.get(owed)! });
	if (!at.has('offset')) return null;
	const ofSuper = trail(names.super, 'superTested', 'superLoan');
	if (!at.has('cushionBuilt')) return [ofSuper, trail(names.same, 'offset', 'offsetLoan')];
	return [ofSuper, trail(names.offset, 'offset', 'offsetLoan'), trail(names.cushion, 'cushionBuilt', 'cushionLoan')];
}

/**
 * The hover line: the age, then each line's figure that month, then the mark there, if any. With the
 * third trail drawn, up to B, a shorter form by trail, and the month the cushion is full is said.
 */
export function simpleReadoutAt(model: SimpleChartModel, index: number): string {
	const common = TEXT.charts.common;
	const words = TEXT.charts.simple;
	const { years, months } = ageAt(model.startAgeMonths, index);
	const age = common.ageSaid(years, months, index === 0);
	const marked = model.markers.filter((marker) => marker.index === index).map((marker) => common.atMarker(marker.letter));
	const three = threeTrails(model, index);
	if (three !== null) return [words.withCushion.readout(age, three), ...(index === model.cushion?.index ? [words.withCushion.atFull] : []), ...marked].join(' ');
	const figures = simpleFigures(model, index).map((figure) => ({ name: words.lines[figure.id as keyof typeof words.lines], value: figure.value }));
	return [words.readout(age, figures), ...marked].join(' ');
}

export interface SimpleChartWords {
	/** One entry for each line drawn, with its sample drawn in the line's own trail and pattern. Empty with three trails. */
	key: { id: SimpleSeriesId; trail: ChartTrail; pattern: SimplePattern; label: string }[];
	/** With the third trail drawn, in place of `key`: a row for each trail with its two samples, a line on what they mean, and the diamond's label. */
	trails?: { rows: { trail: ChartTrail; patterns: SimplePattern[]; label: string }[]; note: string; full: string };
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
	const key: SimpleChartWords['key'] = model.cushion
		? []
		: solidFirst.map((series) => ({ id: series.id, trail: series.trail, pattern: series.pattern, label: words.key[series.id as keyof typeof words.key] }));
	const three = words.withCushion;
	const rows = (['super', 'offset', 'cushion'] as const).map((trail) => ({ trail, patterns: ['solid', OWED_PATTERN[trail]] as SimplePattern[], label: three.key[trail] }));
	return {
		key,
		...(model.cushion ? { trails: { rows, note: three.keyNote, full: three.full } } : {}),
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
	/** The diamond where the cushion is full, and where its label starts or ends. Only there with the third trail. */
	cushion?: { x: number; y: number; labelX: number; labelY: number; anchor: 'start' | 'end' };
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
/** With D drawn: from a dot across to D's letter and down to its baseline, and from a dot down to B's. */
const LETTER_BESIDE = { x: 12, y: 4 };
const LETTER_BELOW = 18;
/** From the diamond to its label, and about how wide the label is drawn. */
const DIAMOND_LABEL = { x: 7, y: 16, width: 70 };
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
	//
	// With D drawn, three marks can crowd together and a row of letters would not say whose dot is
	// whose: each letter sits beside its own dot instead, A above, D to the right, B below.
	const beside = model.markers.some((marker) => marker.letter === 'D');
	const wanted: PlacedLetter[] = model.markers.map((marker, n) => {
		const { outer, ...at } = drawnAs[n];
		const out = outer - DOT_RADIUS;
		if (beside && marker.letter === 'D') return { letter: marker.letter, ...at, x: at.dotX + LETTER_BESIDE.x + out, y: at.dotY + LETTER_BESIDE.y };
		if (beside && marker.letter === 'B') return { letter: marker.letter, ...at, x: at.dotX, y: at.dotY + LETTER_BELOW + out };
		return { letter: marker.letter, ...at, x: at.dotX, y: at.dotY - LETTER_ABOVE - (outer - DOT_RADIUS) };
	});
	const groups: PlacedLetter[][] = [];
	for (const letter of wanted) {
		const last = groups[groups.length - 1];
		if (!beside && last && last.some((other) => Math.abs(other.x - letter.x) < LETTER_CLOSE && Math.abs(other.y - letter.y) < LETTER_CLOSE)) last.push(letter);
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

	const full = model.cushion;
	let cushion: SimpleChartLayout['cushion'];
	if (full) {
		const at = { x: x(full.index), y: y(full.value) };
		const anchor = at.x + DIAMOND_LABEL.x + DIAMOND_LABEL.width <= width ? 'start' : 'end';
		cushion = { ...at, labelX: at.x + (anchor === 'start' ? DIAMOND_LABEL.x : -DIAMOND_LABEL.x), labelY: Math.min(at.y + DIAMOND_LABEL.y, bottom - 3), anchor };
	}

	return { width, height, plot: { left, right, top, bottom }, yTicks, xTicks: ageTicks(model.months, model.startAgeMonths), letters, ...(cushion ? { cushion } : {}) };
}
