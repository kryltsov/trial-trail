import type { ChartOutcome, ChartRun, MortgageVsSuperInputs } from '../types.js';
import { cushionDrawn, hasExtra } from './drawn.js';
import type { LineId } from './description.js';
import { FACTS } from './facts.js';
import type { HintParagraph, HintPart } from './hint.js';
import { TEXT } from './text.js';
import { aboutThisRun } from './view.js';

/**
 * The walk through the results (step 5 of the simple version, 2026-11-22): a drawer on the
 * introduction that shows, for each of the examples, the results the calculator gives, one part
 * at a time, in the order the results show them. Each part is drawn by the calculator's own code
 * (`Results.svelte`, `part="one"`), so what the walk shows is what the calculator will show.
 *
 * Rebuilt on the old walk's mechanism: its drawer, tabs and hints. The old walk's
 * opening table, its lines for a step only one example had and its grey hint boxes are not used:
 * each step names its part in its own title and description (the owner's rule of 2026-11-15), and
 * the teaching is in hints on the part's own words (`walkHints`).
 *
 * Step 13 (the owner, 2026-11-24): no steps. Each tab shows the example's whole result in one scroll
 * (`part="walk"`), and each name below is the part a box sits just above, in the results' order; the
 * names are kept from the steps. `walkSteps` says which boxes an example shows, `walkBoxes` what they
 * say, and `LINES_ON_STEP` which lines sit under which box.
 *
 * With an offset cushion (Example 5) two parts more: the cushion trail's own lines, between A and B and
 * "At point B" as the results have them, and paying off its loan, after the super trail's.
 */

/** The parts the walk's boxes sit above (the steps until step 13), in the order the results show them. */
// Step 17 (F97 item 3): 'payingOff', the box above "Paying off the super trail's loan".
export const WALK_STEPS = ['scenario', 'chart', 'marks', 'cushion', 'later', 'statements', 'payingOff', 'payingOffCushion', 'pay', 'about'] as const;
export type WalkStep = (typeof WALK_STEPS)[number];

/**
 * Which lines under the chart each of the three lines steps shows (`describeChart`'s ids): A and B, or
 * the lines that stand in their place; the cushion trail's; then At B and C.
 */
export const LINES_ON_STEP: Record<'marks' | 'cushion' | 'later', LineId[]> = {
	marks: ['A', 'noA', 'B', 'bPaidOff', 'nothing', 'noRoom'],
	cushion: ['cushionFull', 'D', 'noD', 'cushionNotFull', 'cushionFullAtB'],
	later: ['atB', 'C']
};

/** Whether the results show a step's part for this run: the same test `Results.svelte` uses. */
export function partShown(step: WalkStep, outcome: ChartOutcome): boolean {
	if (!outcome.ok) return false;
	if (step === 'payingOff') return hasExtra(outcome.chart);
	if (step === 'cushion' || step === 'payingOffCushion') return cushionDrawn(outcome.chart) !== null;
	return step === 'about' ? aboutThisRun(outcome.flags, outcome.chart, FACTS).length > 0 : true;
}

/** The steps for one example: each part its results show, in their order. */
export function walkSteps(outcome: ChartOutcome): WalkStep[] {
	return WALK_STEPS.filter((step) => partShown(step, outcome));
}

/** A box: its title and its paragraphs. */
export interface WalkBox {
	title: string;
	description: string[];
}

/**
 * The boxes of one example, by the part each sits above: the ones every example shares, and, where the
 * chart draws the cushion trail, the words that differ and the two boxes only that trail needs.
 */
export function walkBoxes(run: ChartRun): Partial<Record<WalkStep, WalkBox>> {
	return cushionDrawn(run) ? { ...TEXT.walk.steps, ...TEXT.walk.cushionSteps } : TEXT.walk.steps;
}

/** A hint on some words of a line: the words, which lines it may sit on, and what its box holds. */
export interface LineHint {
	term: string;
	paragraphs: HintParagraph[];
}
export interface ChartLineHint extends LineHint {
	lines: LineId[];
}

/** The hints for one example's results, shown in the walk only. The page never makes them. */
export interface WalkHints {
	/** On the lines under the chart. */
	lines: ChartLineHint[];
	/** On the today's-dollars line. */
	todaysDollars: LineHint;
}

/**
 * The hints for one example: on "reaches" in A and B, on A's "Before 60, ..." (only where A has it),
 * on B's "Money in the offset ...", on "At B", and on "today's dollars (present values)", whose box
 * carries the example's own money in the offset at B in today's dollars and in the dollars of B's
 * month, read from the run. With the cushion trail drawn, "At B" also says why it is set beside the
 * other two there, and today's dollars says whose money in the offset it is. Null when the run has no B.
 */
export function walkHints(run: ChartRun): WalkHints | null {
	const b = run.goal;
	if (b === null) return null;
	const hints = TEXT.walk.hints;
	const atB = run.months[b.row].offsetTrail.offset;
	const three = cushionDrawn(run) !== null;
	return {
		lines: [
			{ ...hints.reaches, lines: ['A', 'B'] },
			{ ...hints.access, lines: ['A'] },
			{ ...hints.offset, lines: ['B'] },
			{ ...hints.atB, paragraphs: three ? [...hints.atB.paragraphs, hints.atBCushion] : hints.atB.paragraphs, lines: ['atB'] }
		],
		todaysDollars: hints.todaysDollars(atB.today, atB.ofTheDay, b.date, three)
	};
}

/**
 * A line split at the first place of each hint's words, for `HintLine.svelte`. Words not in the line
 * give no hint; the plain words, put back together, are the line unchanged.
 */
export function hintParts(text: string, hints: LineHint[]): HintPart[] {
	const found = hints
		.map((hint) => ({ hint, at: text.indexOf(hint.term) }))
		.filter((entry) => entry.at >= 0)
		.sort((a, b) => a.at - b.at);
	const parts: HintPart[] = [];
	let from = 0;
	for (const { hint, at } of found) {
		if (at < from) continue;
		if (at > from) parts.push({ text: text.slice(from, at) });
		parts.push({ term: hint.term, paragraphs: hint.paragraphs });
		from = at + hint.term.length;
	}
	if (from < text.length) parts.push({ text: text.slice(from) });
	return parts;
}

/** The text of a line split by `hintParts`, put back together: the words a reader sees. */
export function partsText(parts: HintPart[]): string {
	return parts.map((part) => ('term' in part ? part.term : part.text)).join('');
}

/** An example's inputs and run, as the walk draws them. */
export interface WalkExample {
	inputs: MortgageVsSuperInputs;
	outcome: ChartOutcome;
}
