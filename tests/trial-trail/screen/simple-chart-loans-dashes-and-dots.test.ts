import { describe, it, expect } from 'vitest';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { drawn } from '../lib/simple-chart.js';

/**
 * The two loans' lines are told apart by pattern as well as colour (step 3c, the owner,
 * 2026-11-17), so where the two loans are nearly equal one is never hidden under the other: the
 * super trail's loan in dashes, the offset trail's in round dots, each in its own trail's colour.
 * The first example, no target age entered. The chart colours a line by its `trail` (the
 * component's `data-trail`) and patterns it by its `pattern` (`data-pattern`); the offline file's
 * test reads the colour and the pattern the browser draws.
 *
 * The two solid lines are unchanged.
 */
describe("The simple chart's two loans, the first example", () => {
	const { model } = drawn(WORKED_EXAMPLE);
	const line = (id: string) => model.series.find((series) => series.id === id)!;

	it("the super trail's loan is drawn in dashes, in the super trail's colour", () => {
		expect([line('superLoan').trail, line('superLoan').pattern]).toEqual(['super', 'dashes']);
	});

	it("the offset trail's loan is drawn in dots, in the offset trail's colour", () => {
		expect([line('offsetLoan').trail, line('offsetLoan').pattern]).toEqual(['offset', 'dots']);
	});

	it('the two solid lines stay solid, each in its own trail', () => {
		expect([line('superTested').trail, line('superTested').pattern, line('offset').trail, line('offset').pattern]).toEqual(['super', 'solid', 'offset', 'solid']);
	});

	it('no two lines share a trail and a pattern', () => {
		const drawnAs = model.series.map((series) => `${series.trail} ${series.pattern}`);
		expect(new Set(drawnAs).size).toBe(model.series.length);
	});
});
