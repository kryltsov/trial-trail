/**
 * The result held beside the open drawer on a wide screen (step 12 of the simple version, the
 * owner's option D, 2026-11-23): the sums the calculator's script does for it, kept here with no
 * browser in them so they can be tested on their own.
 *
 * - `holdMode`: how much of the result fits the window, measured, in place of fixed window heights
 *   (the owner, 2026-11-24).
 * - `isHeld`: whether the held part is pinned, for its shadow.
 * - `unhide`: how far to scroll so a focused element is not under the site's header, the drawer's
 *   band or the held part (WCAG 2.4.11, the owner, 2026-11-24).
 * - `resultsBeside` (step 14, the owner, 2026-11-25) and `twoColumns` (step 18c, 2026-11-26): whether
 *   the drawer is in two columns, "Your own figures" and "Assumptions" side by side, nothing in the
 *   results held beside it; by the window alone. `wholeHeld` (step 18b): whether it is then held at
 *   the window's top or, too tall, moves with the page.
 * - `heldChartHeight` and `keptChartHeight` (step 15, the owner, 2026-11-25): how tall the chart is
 *   drawn while all of the result is held in one column, so the held part fills the window, less
 *   one spare line of the point lines.
 */

import { simpleChartHeight } from './chart-models.js';

export type HoldMode = 'all' | 'chart' | 'none';

/**
 * What is held: the chart and all its lines (`all`) if they and the header fit the window; failing
 * that the chart alone (`chart`); failing that nothing (`none`). Every figure is in CSS pixels: the
 * window's height, the header's, the chart's (its key, drawing and readout, with its margin), and the
 * chart's with its lines and the today's-dollars line under it. The lines pass under a chart held
 * alone, so it is held only while the window leaves `reading` below it, room to read them in.
 */
export function holdMode({ window, header, chart, all, reading = 0 }: { window: number; header: number; chart: number; all: number; reading?: number }): HoldMode {
	if (chart <= 0 || all <= 0) return 'none';
	if (all + header <= window) return 'all';
	if (chart + header + reading <= window) return 'chart';
	return 'none';
}

/** How many of the point lines' rows a chart held alone leaves in view below it, at the least. */
export const READING_ROWS = 3;

/**
 * The held part is pinned while its top is at the header's foot and the line above it (the scenario
 * line) has gone under it. At the page's top it sits in its own place, and once it has let go its top
 * is above the header: neither is held.
 */
export function isHeld(top: number, header: number, lineAboveBottom: number): boolean {
	return Math.abs(top - header) < 1 && lineAboveBottom <= header + 0.5;
}

/** A box on the screen, top and bottom, in CSS pixels from the window's top. */
export interface Span {
	top: number;
	bottom: number;
}

/**
 * How far to scroll the page (positive: down, negative: up) so `box` rests wholly between `clear`
 * (the lowest foot of whatever is held over its column: the header, the drawer's band, the held
 * part) and the window's foot. A box already wholly there is left where it is (0); one that is not
 * is moved so it rests `gap` clear of the edge. A box taller than the room shows its top.
 */
export function unhide(box: Span, clear: number, windowHeight: number, gap = 8): number {
	if (box.top < clear - 0.5) return box.top - (clear + gap);
	if (box.bottom > windowHeight + 0.5) return Math.min(box.bottom - (windowHeight - gap), box.top - (clear + gap));
	return 0;
}

/**
 * The results' width beside the drawer in two columns: the frame's width, less the gap between the
 * columns and the drawer's column. In two columns each half is as wide as the one-column drawer, so
 * the drawer is twice its width; its column is that less the part reaching over the host's right
 * margin (`gutter`). Every figure is in CSS pixels, measured from the page.
 */
export function resultsBeside({ frame, gap, drawer, gutter }: { frame: number; gap: number; drawer: number; gutter: number }): number {
	return frame - gap - (2 * drawer - gutter);
}

/**
 * How much of the window below the header two columns need: 75rem, 1,200 px at the browser's usual
 * text size (step 18c, the owner, 2026-11-26). Just above the tallest two-column drawer measured on
 * the site in any form and frequency (1,194 px, take-home pay and the spare form with $20,000 of
 * salary sacrifice), and just below the owner's 1,211 px (2540 x 1275, a 64 px header). In rem, so it
 * grows with a reader's larger text, as the drawer does.
 *
 * With the offset cushion's field the tallest is over this (1,357 px, as `WHOLE_HELD_ROOM_REM` says).
 * The limit stays: in a window between the two the drawer keeps its two columns and moves with the
 * page (`wholeHeld`), rather than fall to one.
 */
export const TWO_COLUMN_ROOM_REM = 75;

/**
 * Whether the drawer is in two columns (step 18c, the owner, 2026-11-26): by the window alone, never
 * by the drawer's content. The results beside it keep the column of text (`text`, 46rem), and the
 * window has `TWO_COLUMN_ROOM_REM` below the header (`rem` is the root's font size in pixels). A
 * frequency or form switch, a figure typed or dragged, a note appearing: none of them changes it.
 * Step 14 measured the drawer's halves instead (`drawerWhole`), and the drawer switched to one column
 * whenever they grew past the window: with a slider being dragged it flickered (step 18b), and a
 * frequency switch with a large salary sacrifice put it in one column for no reason the visitor
 * could see. Nothing measured (no column of text) is no.
 */
export function twoColumns({ window, header, rem, results, text }: { window: number; header: number; rem: number; results: number; text: number }): boolean {
	if (!(text > 0) || !(rem > 0)) return false;
	return results >= text - 0.5 && window - header >= TWO_COLUMN_ROOM_REM * rem - 0.5;
}

/**
 * How much of the window below the header a two-column drawer needs to be held at the window's top:
 * 85rem, 1,360 px at the browser's usual text size. Just above the tallest measured in any form and
 * frequency (1,357 px, take-home pay and the spare form with $20,000 of salary sacrifice).
 */
export const WHOLE_HELD_ROOM_REM = 85;

/**
 * Whether a two-column drawer is held at the window's top (step 18b): by the window, as its columns are
 * (`twoColumns`), so that switching a form or a frequency never changes whether it is held. In a
 * shorter window it moves with the page instead, so its last lines can be scrolled to. A drawer grown
 * taller than even that window (a half over the room below the header, its foot's padding being
 * allowed to go under the window's edge) moves with the page too, for the same reason. Nothing
 * measured goes by the window alone.
 */
export function wholeHeld({ window, header, rem, halves }: { window: number; header: number; rem: number; halves: number[] }): boolean {
	if (!(window - header >= WHOLE_HELD_ROOM_REM * rem - 0.5)) return false;
	if (halves.length !== 2 || halves.some((half) => !(half > 0))) return true;
	return Math.max(...halves) + header <= window + 0.5;
}

/** The held chart is at most this many times as tall as it is wide (4/5, the owner, 2026-11-25). */
export const HELD_CHART_RATIO = 0.8;

/**
 * The chart's drawing height while all of the result is held in one column (step 15), worked out
 * afresh: what the window leaves below the header after everything else in the held part (`around`:
 * the chart's key and readout, its point lines and the today's-dollars line) and one spare line of
 * the point lines (`reserve`, so a line that wraps while a field is dragged needs no change); never
 * less than the width's own height (F100's rule), never more than 4/5 of the width. Whole pixels.
 * Every figure is a size, never a place on the page, so scrolling cannot change it.
 */
export function heldChartHeight({ window, header, around, reserve, width }: { window: number; header: number; around: number; reserve: number; width: number }): number {
	return Math.max(simpleChartHeight(width), Math.min(Math.floor(width * HELD_CHART_RATIO), Math.floor(window - header - around - reserve)));
}

/**
 * The chart's drawing height between the events that work it out afresh (a new window size, the
 * drawer opened or closed, another hold mode, another chart width): kept while the held part fits
 * the window, so it does not move while a field is dragged; when the lines have grown past the
 * spare line, made just short enough to fit again, never shorter than the width's own height; never
 * made taller when the lines shrink back.
 */
export function keptChartHeight({ current, window, header, around, width }: { current: number; window: number; header: number; around: number; width: number }): number {
	const room = Math.floor(window - header - around);
	return current <= room ? current : Math.max(simpleChartHeight(width), room);
}
