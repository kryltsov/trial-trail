import { describe, it, expect } from 'vitest';
import { STILL, stillPress } from '$lib/trial-trail/mortgage-vs-super/screen/press.js';

/**
 * How a slider tells a drag from a plain click (step 18 of the simple version, the owner, 2026-11-26).
 *
 * A press on the thumb holds the figure until the pointer has travelled 4 pixels from where it
 * landed; from then on it is a drag and bits-ui's moves are taken. A press elsewhere on the track is
 * never held: it sets a new figure at once. The field uses `holds()` to decide whether to take
 * bits-ui's figure.
 */
describe('A press on a slider', () => {
	it('the distance that makes a drag is 4 pixels', () => {
		expect(STILL).toBe(4);
	});

	it('a press on the thumb holds the figure while it has not moved', () => {
		const press = stillPress();
		press.down(100, 50, true);
		expect(press.holds()).toBe(true);
	});

	it('a press on the thumb that wobbles under 4 pixels still holds', () => {
		const press = stillPress();
		press.down(100, 50, true);
		expect(press.move(103, 50)).toBe(false);
		expect(press.move(97, 52)).toBe(false);
		expect(press.move(102.8, 52.8)).toBe(false);
		expect(press.holds()).toBe(true);
	});

	it('4 pixels from where it landed, a press on the thumb is a drag and holds no more', () => {
		const press = stillPress();
		press.down(100, 50, true);
		expect(press.move(104, 50)).toBe(true);
		expect(press.holds()).toBe(false);
	});

	it('the distance is measured both ways: 3 across and 3 down is more than 4', () => {
		const press = stillPress();
		press.down(100, 50, true);
		expect(press.move(103, 53)).toBe(true);
	});

	it('once a drag, a press stays a drag when the pointer comes back', () => {
		const press = stillPress();
		press.down(100, 50, true);
		press.move(110, 50);
		expect(press.move(100, 50)).toBe(true);
		expect(press.holds()).toBe(false);
	});

	it('a press elsewhere on the track never holds', () => {
		const press = stillPress();
		press.down(100, 50, false);
		expect(press.holds()).toBe(false);
		press.move(101, 50);
		expect(press.holds()).toBe(false);
	});

	it('nothing holds before a press or after it ends', () => {
		const press = stillPress();
		expect(press.holds()).toBe(false);
		expect(press.move(10, 10)).toBe(false);
		press.down(100, 50, true);
		press.end();
		expect(press.holds()).toBe(false);
	});

	it('each press starts afresh: a drag before does not make the next press a drag', () => {
		const press = stillPress();
		press.down(100, 50, true);
		press.move(150, 50);
		press.end();
		press.down(150, 50, true);
		expect(press.holds()).toBe(true);
	});
});
