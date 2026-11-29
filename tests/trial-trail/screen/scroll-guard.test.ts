import { describe, it, expect } from 'vitest';
import { scrollGuard } from '$lib/trial-trail/mortgage-vs-super/screen/scroll-guard.js';

/**
 * A page scroll that starts on a slider must not change its figure (the plan, F41).
 *
 * bits-ui's slider moves its thumb the moment a finger lands. When the browser then decides the
 * finger is scrolling the page, it cancels the press, and the slider does not undo the move. The
 * guard remembers the figure when the finger lands and hands it back when the press is cancelled.
 *
 * In the step 2x lab a swipe up from the super-balance slider left it at $600,000, from "not set"
 * and from $150,000 alike. With the guard the field reads the same afterwards.
 */
describe('The scroll guard', () => {
	it('a cancelled press hands back the figure the field had: not set', () => {
		const guard = scrollGuard<number | null>();
		guard.press(null);
		expect(guard.cancel()).toEqual({ restore: true, value: null });
	});

	it('a cancelled press hands back the figure the field had: $150,000', () => {
		const guard = scrollGuard<number | null>();
		guard.press(150_000);
		expect(guard.cancel()).toEqual({ restore: true, value: 150_000 });
	});

	it('a press that ends normally keeps the new figure: nothing is handed back afterwards', () => {
		const guard = scrollGuard<number | null>();
		guard.press(150_000);
		guard.release();
		expect(guard.cancel()).toEqual({ restore: false });
	});

	it('a cancel with no press before it hands back nothing', () => {
		expect(scrollGuard<number | null>().cancel()).toEqual({ restore: false });
	});

	it('the figure is handed back once: a second cancel does nothing', () => {
		const guard = scrollGuard<number | null>();
		guard.press(42);
		expect(guard.cancel()).toEqual({ restore: true, value: 42 });
		expect(guard.cancel()).toEqual({ restore: false });
	});

	it('each press remembers its own figure', () => {
		const guard = scrollGuard<number | null>();
		guard.press(1);
		guard.release();
		guard.press(2);
		expect(guard.cancel()).toEqual({ restore: true, value: 2 });
	});
});
