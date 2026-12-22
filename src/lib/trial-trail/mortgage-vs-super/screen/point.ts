/**
 * The one way the page's words name a mark on the chart (step 6 of the simple version, the owner,
 * 2026-11-22): "point ● A". "Point" takes a capital only at the start of a sentence; "● A" is drawn
 * in bold and "point" is not; the dot is hidden from screen readers, which hear "point A". The
 * letters drawn on the chart itself are not written this way: they are the chart's, not words.
 *
 * Every sentence that names A, B, C or D builds the name here, and every place that draws such a
 * sentence draws it through `PointWords.svelte`, which reads the marks back out with `pointPieces`.
 * The dot is used for nothing else on the page, so finding it finds a mark.
 */

/** A mark on the chart. D is the cushion trail's, drawn only with a cushion. */
export type PointLetter = 'A' | 'B' | 'C' | 'D';

/** The dot before a mark's letter: U+25CF, BLACK CIRCLE. */
export const POINT_DOT = '●';

/** The bullet of the line on the month the cushion is full: U+25C6, BLACK DIAMOND, as the chart marks it. */
export const CUSHION_DIAMOND = '◆';

/** A mark alone, "● A", for a second letter after "points": "points ● A and ● B". */
export const mark = (letter: PointLetter): string => `${POINT_DOT} ${letter}`;

/** "point ● A", or at the start of a sentence "Point ● A". */
export const point = (letter: PointLetter, start = false): string => `${start ? 'Point' : 'point'} ${mark(letter)}`;

/** "points ● A and ● B", or at the start of a sentence "Points ● A and ● B". */
export const points = (first: PointLetter, second: PointLetter, start = false): string => `${start ? 'Points' : 'points'} ${mark(first)} and ${mark(second)}`;

/** A piece of a sentence: plain words, or a mark, whose dot is drawn hidden from screen readers. */
export type PointPiece = { text: string } | { dot: string; letter: PointLetter };

const MARK = new RegExp(`${POINT_DOT} ([ABCD])`, 'g');

/** A sentence split at its marks, for drawing. The pieces put back together are the sentence. */
export function pointPieces(text: string): PointPiece[] {
	const pieces: PointPiece[] = [];
	let from = 0;
	for (const found of text.matchAll(MARK)) {
		const at = found.index ?? 0;
		if (at > from) pieces.push({ text: text.slice(from, at) });
		pieces.push({ dot: POINT_DOT, letter: found[1] as PointLetter });
		from = at + found[0].length;
	}
	if (from < text.length) pieces.push({ text: text.slice(from) });
	return pieces;
}

/**
 * A sentence with the dot taken out of every mark of one letter: "Point ● A, ..." reads "Point A, ...".
 * What a point line under a chart shows beside its bullet (step 13 of the simple version, the owner,
 * 2026-11-24): the line's own point is its bullet, so its text has no dot. The line's words are kept
 * whole elsewhere (its stored text, the hint terms, the chart's spoken value); only its drawing drops
 * the dot, by `PointWords.svelte`'s `bare`.
 */
export function withoutDot(text: string, letter: PointLetter | null): string {
	return letter === null ? text : text.replaceAll(mark(letter), letter);
}

/**
 * A sentence as a screen reader hears it: "point A". For a sentence that goes into an attribute,
 * such as the chart's spoken value, where no part of it can be hidden.
 */
export function spoken(text: string): string {
	return text.replace(MARK, '$1');
}
