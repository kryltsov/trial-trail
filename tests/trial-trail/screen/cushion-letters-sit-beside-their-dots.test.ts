import { describe, it, expect } from 'vitest';
import { layoutSimpleChart } from '$lib/trial-trail/mortgage-vs-super/screen/chart-models.js';
import { exampleWith, onScreen } from '../lib/cushion-screen.js';

/**
 * With point D drawn, up to three points crowd together, so each letter sits beside its own dot: A
 * above, D to the right, B below. C keeps its place above. Letters set in a row, as they are with no D, would
 * not say which dot is whose. The three examples of the pictures, on a phone and on a wide screen.
 */
describe('Each letter sits beside its own dot when D is drawn', () => {
	for (const [n, cushion] of [
		[1, 50_000],
		[2, 20_000],
		[3, 100_000]
	] as const) {
		for (const width of [342, 796]) {
			it(`example ${n}, ${width} wide`, () => {
				const { model } = onScreen(exampleWith(n, { cushion }));
				const placed = Object.fromEntries(layoutSimpleChart(model, width).letters.map((letter) => [letter.letter, letter]));
				expect(placed.D.x).toBeGreaterThan(placed.D.dotX + placed.D.r);
				expect(Math.abs(placed.D.y - placed.D.dotY)).toBeLessThanOrEqual(5);
				expect(placed.B.x).toBe(placed.B.dotX);
				expect(placed.B.y).toBeGreaterThan(placed.B.dotY + placed.B.r + 8);
				if (placed.A) {
					expect(placed.A.x).toBe(placed.A.dotX);
					expect(placed.A.y).toBeLessThan(placed.A.dotY - placed.A.r);
				}
				// No two letters on top of each other: a letter is about 9 wide and 9 tall.
				const all = Object.values(placed);
				for (const one of all) for (const other of all) if (one !== other) expect(Math.abs(one.x - other.x) >= 9 || Math.abs(one.y - other.y) >= 9, `${one.letter} and ${other.letter}`).toBe(true);
			});
		}
	}

	it('with no D the letters are placed as they were', () => {
		const { cushion: _none, ...plain } = exampleWith(3, {});
		const before = layoutSimpleChart(onScreen(plain).model, 342).letters;
		expect(layoutSimpleChart(onScreen(exampleWith(3, { cushion: 20_000 })).model, 342).letters).toEqual(before);
	});
});
