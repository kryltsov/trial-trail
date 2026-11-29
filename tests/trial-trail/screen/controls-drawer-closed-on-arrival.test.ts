import { describe, it, expect } from 'vitest';
import { screenSource } from '../lib/screen.js';

/**
 * The controls drawer is closed when the visitor first arrives at the calculator (step 10 of the
 * simple version, the owner, 2026-11-23; it was open on every arrival from step 8). After that it
 * stays as the visitor left it: going to the introduction and back keeps it open if it was open and
 * closed if it was closed, because nothing on the way between the views writes it. A reload starts
 * closed again: it is the component's own state, kept nowhere (`controls-drawer-stores-nothing`).
 * Only "Your figures" and a "still to set" link open it; only "Close" closes it.
 * `drawer-closed-on-arrival-in-the-offline-file.test.ts` checks the same in a browser.
 */

const SOURCE = screenSource('MortgageVsSuper.svelte');
const SCRIPT = /<script[^>]*>([\s\S]*?)<\/script>/.exec(SOURCE)?.[1] ?? '';

describe('The controls drawer is closed on the first arrival, then kept as left', () => {
	it('starts closed', () => {
		expect(SCRIPT).toContain('let drawerOpen = $state(false);');
	});

	it('moving between the views does not open or close it, so a return finds it as it was left', () => {
		const handler = /const changed = \(\) => \{([\s\S]*?)\n\t\t\};/.exec(SCRIPT)?.[1] ?? '';
		expect(handler).toContain('view = next;');
		expect(handler).not.toContain('drawerOpen');
		const toTop = /async function toTop\(\) \{([\s\S]*?)\n\t\}/.exec(SCRIPT)?.[1] ?? '';
		expect(toTop).not.toContain('drawerOpen');
	});

	it('is closed in one place only, by "Close"', () => {
		const closings = [...SCRIPT.matchAll(/drawerOpen = false;/g)];
		expect(closings).toHaveLength(1);
		const close = /async function closeDrawer\(\) \{([\s\S]*?)\n\t\}/.exec(SCRIPT)?.[1] ?? '';
		expect(close).toContain('drawerOpen = false;');
		expect(SOURCE).toContain('onclick={closeDrawer}');
	});
});
