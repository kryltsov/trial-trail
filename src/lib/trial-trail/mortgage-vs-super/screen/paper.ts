import { getContext, setContext } from 'svelte';

/**
 * What the tool does for a printed page that a style rule cannot do (step 3c's plan, section B).
 *
 * The style rules do the rest, and they are the only thing that decides what is on paper: the
 * class `tt-screen` is left off it and the class `tt-paper` is on it only, by one rule each in the
 * tool's outer component. Nothing here hides or shows anything.
 *
 * Two things need the browser to say it is about to print:
 *
 * - a chart is drawn again at a width that fits a sheet, because a chart measures the screen it
 *   is on and paper is not that wide;
 * - a closed fold is opened, and put back afterwards.
 *
 * A browser that never says so still prints a page that fits: a style rule shrinks any picture
 * wider than the sheet. Only the folds stay as they were.
 */

/**
 * How wide a chart is drawn for paper, in pixels, whatever the screen's width was. A browser lays
 * paper out at 96 pixels to the inch, so an A4 sheet with half an inch of margin each side has 697
 * pixels and a US Letter sheet has 720.
 */
export const PAPER_WIDTH = 640;

const PRINTING = Symbol('trial-trail-printing');

/** The tool's outer component says whether the browser is printing. Called once, as it is set up. */
export function setPaper(printing: () => boolean): void {
	setContext(PRINTING, printing);
}

/** Whether the browser is printing, for a chart to size itself by. False outside the tool. */
export function onPaper(): () => boolean {
	return getContext<(() => boolean) | undefined>(PRINTING) ?? (() => false);
}

/** The part of a `<details>` element this file uses, and the part of the window. */
type Fold = { open: boolean };
type Announcer = Pick<EventTarget, 'addEventListener' | 'removeEventListener'>;

/**
 * Opens a fold while the browser prints and puts it back afterwards (the owner, 2026-10-12: every
 * fold is opened for printing). A fold the visitor had open stays open.
 *
 * Used on a `<details>` element as `use:openOnPaper`. It sets the element itself, in the same
 * step the browser announces the print in, so the fold is open before the sheet is laid out.
 */
export function openOnPaper(node: Fold, announcer: Announcer | undefined = typeof window === 'undefined' ? undefined : window): { destroy: () => void } {
	let printing = false;
	let was = false;

	function before() {
		// A browser can announce one print twice. The fold's own state is the one from before the first.
		if (printing) return;
		printing = true;
		was = node.open;
		node.open = true;
	}
	function after() {
		if (!printing) return;
		printing = false;
		node.open = was;
	}

	announcer?.addEventListener('beforeprint', before);
	announcer?.addEventListener('afterprint', after);
	return {
		destroy() {
			announcer?.removeEventListener('beforeprint', before);
			announcer?.removeEventListener('afterprint', after);
		}
	};
}
