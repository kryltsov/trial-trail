import { getContext, setContext } from 'svelte';

/**
 * The page's two views (step 5n, the owner, 2026-11-12): the introduction, shown first, and the
 * calculator. Both are in the page the whole time, so moving between them keeps every field and
 * result as it was; the one not open is hidden on screen only (`tt-view-off`), never on paper.
 *
 * The calculator has its own address, the part after `#`, so the browser's Back and Forward move
 * between the views and an address ending `#calculator` opens straight onto it. Nothing else is
 * kept: the address holds the view's name, never a figure, and nothing is stored.
 */

export type View = 'intro' | 'calculator';

/** The part of the address after `#` that opens the calculator. No element has this id. */
export const CALCULATOR_HASH = 'calculator';

/** The view an address's `#` part opens: `#calculator` the calculator, anything else the introduction. */
export function viewOf(hash: string): View {
	return hash.replace(/^#/, '') === CALCULATOR_HASH ? 'calculator' : 'intro';
}

const SWITCHES = Symbol('trial-trail-view-switches');

/** The tool's outer component counts the times the visitor moves between views. Called once, as it is set up. */
export function setViewSwitches(count: () => number): void {
	setContext(SWITCHES, count);
}

/**
 * How many times the view has changed, for a drawer to close on: a drawer left open when the
 * visitor presses Back would sit over a view it does not belong to. Always 0 outside the tool.
 */
export function onViewSwitch(): () => number {
	return getContext<(() => number) | undefined>(SWITCHES) ?? (() => 0);
}
