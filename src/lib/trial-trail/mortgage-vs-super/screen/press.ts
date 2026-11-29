/**
 * A press on a slider's thumb that has not moved yet (step 18 of the simple version, the owner,
 * 2026-11-26).
 *
 * bits-ui's slider moves its figure the moment a press lands, to the step nearest the pointer. On
 * the thumb that is a step or two off the figure, and for a figure typed beyond the slider it is the
 * slider's end: with $360 typed and a slider that stops at $10, a plain click made the figure $10.
 * Putting the old figure back on release (as the field did before) failed when the page moved under
 * the pointer: the figure's shorter text let its label fit one line, the slider rose 24 pixels, and
 * the release landed off it.
 *
 * So a press on the thumb holds the figure as it is, and lets bits-ui move it only once the pointer
 * has travelled `STILL` pixels or more from where it landed: a real drag. A press anywhere else on
 * the track is not held, so it sets a new figure at once, as before.
 */

/** How far, in pixels, a pointer must travel from where it landed before a press is a drag. */
export const STILL = 4;

export interface StillPress {
	/** A press lands at (x, y), on the thumb or elsewhere on the slider. */
	down: (x: number, y: number, onThumb: boolean) => void;
	/** The pointer is at (x, y). True once the press is a drag. */
	move: (x: number, y: number) => boolean;
	/** Whether the figure is held: a press on the thumb that has not yet travelled `STILL` pixels. */
	holds: () => boolean;
	/** The press is over: released, cancelled, or left open and cleared by a key. */
	end: () => void;
}

export function stillPress(): StillPress {
	let press: { x: number; y: number; onThumb: boolean; dragged: boolean } | null = null;
	return {
		down(x, y, onThumb) {
			press = { x, y, onThumb, dragged: false };
		},
		move(x, y) {
			if (press === null) return false;
			if (!press.dragged && Math.hypot(x - press.x, y - press.y) >= STILL) press.dragged = true;
			return press.dragged;
		},
		holds: () => press !== null && press.onThumb && !press.dragged,
		end() {
			press = null;
		}
	};
}
