import type { ChartMark, ChartRun, CushionTrail } from '../types.js';

/**
 * What a run gives the chart to draw. The chart (`chart-models.ts`), the words under it
 * (`description.ts`), the pay part (`view.ts`) and paying off (`paying-off.ts`) all ask here, so they agree.
 */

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
