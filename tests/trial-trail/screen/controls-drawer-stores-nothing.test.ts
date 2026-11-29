import { describe, it, expect } from 'vitest';
import { screenSource } from '../lib/screen.js';

/**
 * Whether the controls drawer is open or closed is kept nowhere (step 8 of the simple version, the
 * owner, 2026-11-22): no cookie, no browser storage, nothing in the address. It lives in the
 * component's own state, so every visit starts closed (step 10 of the simple version, the owner,
 * 2026-11-23; open until then). (`two-views-markup.test.ts` holds every screen file to no storage at
 * all; this test holds the drawer's state to its buttons. Since step 10 the view opening no longer
 * writes it, so a return to the calculator finds it as it was left.)
 */

const SOURCE = screenSource('MortgageVsSuper.svelte');
const SCRIPT = /<script[^>]*>([\s\S]*?)<\/script>/.exec(SOURCE)?.[1] ?? '';

describe('The drawer stores nothing', () => {
	it('its state is a plain component state, set only by "Close", "Your figures" and a "still to set" link', () => {
		expect(SCRIPT).toContain('let drawerOpen = $state(false);');
		const writes = [...SCRIPT.matchAll(/drawerOpen = (true|false);/g)].map((m) => m[0]);
		// The declaration's own `= $state(false)` is not a write: "Close", "Your figures", a "still to set" link.
		expect(writes).toEqual(['drawerOpen = false;', 'drawerOpen = true;', 'drawerOpen = true;']);
		// Nothing reads it from anywhere but itself: it is never set from a stored or passed-in value.
		expect(SCRIPT).not.toMatch(/drawerOpen = (?!true;|false;|\$state\(false\);)/);
	});

	it('no storage, no cookie, and the address is not changed by it', () => {
		for (const kept of [/\blocalStorage\b/, /\bsessionStorage\b/, /\bindexedDB\b/, /\bdocument\s*\.\s*cookie\b/, /\bpushState\b/, /\breplaceState\b/]) {
			expect(kept.test(SOURCE), String(kept)).toBe(false);
		}
		for (const fn of ['closeDrawer', 'openDrawer']) {
			const body = new RegExp(`async function ${fn}\\(\\) \\{([\\s\\S]*?)\\n\\t\\}`).exec(SCRIPT)?.[1] ?? '';
			expect(body, fn).not.toMatch(/location|history/);
		}
	});
});
