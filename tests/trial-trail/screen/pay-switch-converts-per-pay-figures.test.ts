import { describe, it, expect } from 'vitest';
import { perPayAfterSwitch, type PerPayKept } from '$lib/trial-trail/mortgage-vs-super/screen/view.js';
import type { PayFrequency } from '$lib/trial-trail/mortgage-vs-super/types.js';

/**
 * A switch of how often pay arrives converts the figures that are per pay, so the year stays the same
 * (step 19 of the simple version, the owner's ruling, 2026-11-27). Until step 19, $6,452.33 a month
 * became $6,452.33 a fortnight, and the worked-back salary jumped from $99,940 to $252,209.
 *
 * - To fortnightly: x12/26; to monthly: x26/12; to the cent (the take-home box and the spare box both
 *   take cents).
 * - Switching back and forth with no edit between gives exactly the figure typed: the figure as typed
 *   and its frequency are kept, and every conversion is from them, never from a figure already
 *   converted ($360 would otherwise come back as $359.99).
 * - A figure edited after a switch is the new figure typed: the next switch converts from it.
 * - The first choice of a frequency converts nothing: a figure typed before it is read as typed.
 * - A blank figure stays blank.
 */
const OTHER: Record<PayFrequency, PayFrequency> = { monthly: 'fortnightly', fortnightly: 'monthly' };

/** Switches `times` times from `start`, with no edit between, and returns each figure the field shows. */
function switches(typed: number, start: PayFrequency, times: number): number[] {
	let value: number | null = typed;
	let kept: PerPayKept | null = null;
	let from = start;
	const shown: number[] = [];
	for (let n = 0; n < times; n++) {
		const to = OTHER[from];
		({ value, kept } = perPayAfterSwitch(value, kept, from, to));
		shown.push(value!);
		from = to;
	}
	return shown;
}

describe('A switch of pay frequency converts the per-pay figures', () => {
	it('the first example: $6,452.33 a month is $2,978.00 a fortnight, and back exactly $6,452.33', () => {
		expect(switches(6452.33, 'monthly', 2)).toEqual([2978, 6452.33]);
	});

	it('$360 a month to spare is $166.15 a fortnight, and back exactly $360, not $359.99', () => {
		expect(switches(360, 'monthly', 2)).toEqual([166.15, 360]);
		// What a conversion of the converted figure would give.
		expect(Math.round(((166.15 * 26) / 12) * 100) / 100).toBe(359.99);
	});

	it('a figure typed fortnightly: $1,000 is $2,166.67 a month, and back exactly $1,000', () => {
		expect(switches(1000, 'fortnightly', 2)).toEqual([2166.67, 1000]);
	});

	it('ten switches with no edit between: every second one is exactly the figure typed', () => {
		const shown = switches(6452.33, 'monthly', 10);
		expect(shown.filter((_, n) => n % 2 === 1)).toEqual(Array(5).fill(6452.33));
		expect(shown.filter((_, n) => n % 2 === 0)).toEqual(Array(5).fill(2978));
	});

	it('to the cent: the year stays the same within half a cent a pay', () => {
		for (const typed of [6452.33, 360, 1234.56, 15000, 0.01, 99.99]) {
			const [fortnight] = switches(typed, 'monthly', 1);
			expect(Number(fortnight.toFixed(2))).toBe(fortnight);
			expect(Math.abs(fortnight * 26 - typed * 12)).toBeLessThanOrEqual(0.005 * 26 + 1e-9);
		}
	});

	it('a figure edited after a switch is converted from the edited figure', () => {
		let { value, kept } = perPayAfterSwitch(6452.33, null, 'monthly', 'fortnightly');
		expect(value).toBe(2978);
		// The visitor types $3,000 a fortnight.
		({ value, kept } = perPayAfterSwitch(3000, kept, 'fortnightly', 'monthly'));
		expect(value).toBe(6500);
		({ value, kept } = perPayAfterSwitch(value, kept, 'monthly', 'fortnightly'));
		expect(value).toBe(3000);
	});

	it('the first choice of a frequency converts nothing', () => {
		expect(perPayAfterSwitch(3000, null, null, 'fortnightly')).toEqual({ value: 3000, kept: null });
		expect(perPayAfterSwitch(3000, null, null, 'monthly')).toEqual({ value: 3000, kept: null });
	});

	it('a blank figure stays blank, and the same frequency again changes nothing', () => {
		expect(perPayAfterSwitch(null, null, 'monthly', 'fortnightly')).toEqual({ value: null, kept: null });
		expect(perPayAfterSwitch(6452.33, null, 'monthly', 'monthly').value).toBe(6452.33);
	});
});
