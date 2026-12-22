import { describe, it, expect } from 'vitest';
import { layoutSimpleChart, simpleFigures } from '$lib/trial-trail/mortgage-vs-super/screen/chart-models.js';
import { exampleWith, onScreen } from '../lib/cushion-screen.js';

/**
 * Only the offset trail is drawn until the cushion is full. The third trail's two lines start in that
 * month, at the diamond, and stop at point B as the offset trail's do. The first example with $50,000:
 * full in April 2033 (month 79), B in September 2043 (month 204), D in August 2042 (month 191).
 */
describe("The third trail's lines start at the diamond", () => {
	const { model } = onScreen(exampleWith(1, { cushion: 50_000 }));
	const line = (id: string) => model.series.find((series) => series.id === id)!;

	it('the diamond: April 2033, at what the trail has built, in the dollars of today', () => {
		expect(model.cushion).toMatchObject({ index: 79, date: { year: 2033, month: 4 } });
		expect(Math.round(model.cushion!.value)).toBe(39_474);
	});

	it('both lines start there and stop at B', () => {
		for (const id of ['cushionBuilt', 'cushionLoan']) {
			expect(line(id).from, id).toBe(79);
			expect(line(id).values, id).toHaveLength(204 - 79 + 1);
		}
		expect(line('cushionBuilt').values[0]).toBe(model.cushion!.value);
		// The trail has built and owes at D what its line says.
		expect(Math.round(line('cushionBuilt').values[191 - 79])).toBe(121_354);
		expect(Math.round(line('cushionLoan').values[191 - 79])).toBe(119_547);
	});

	it('built is solid, owed is dash-dots, and no two lines share a trail and a pattern', () => {
		expect([line('cushionBuilt').trail, line('cushionBuilt').pattern]).toEqual(['cushion', 'solid']);
		expect([line('cushionLoan').trail, line('cushionLoan').pattern]).toEqual(['cushion', 'dashdots']);
		expect(new Set(model.series.map((series) => `${series.trail} ${series.pattern}`)).size).toBe(6);
	});

	it('the other four lines are as they were', () => {
		const { cushion: _none, ...plain } = exampleWith(1, {});
		expect(model.series.slice(0, 4)).toEqual(onScreen(plain).model.series);
	});

	it('D sits on what the trail owes, between A and B in time', () => {
		expect(model.markers.map((marker) => [marker.letter, marker.index])).toEqual([
			['A', 179],
			['D', 191],
			['B', 204],
			['C', 300]
		]);
		expect(model.markers[1].value).toBe(line('cushionLoan').values[191 - 79]);
	});

	it('a month before the diamond has no figure of the third trail; one after it has two', () => {
		expect(simpleFigures(model, 78).map((figure) => figure.id)).not.toContain('cushionBuilt');
		expect(simpleFigures(model, 79).map((figure) => figure.id)).toEqual(['superTested', 'superLoan', 'offset', 'offsetLoan', 'cushionBuilt', 'cushionLoan']);
		expect(simpleFigures(model, 205).map((figure) => figure.id)).toEqual(['superLoan']);
	});

	it.each([358, 390, 736, 796, 1100])('at %i wide the diamond and its label stay inside the chart', (width) => {
		const layout = layoutSimpleChart(model, width);
		const { x, y, labelX, labelY, anchor } = layout.cushion!;
		expect(x).toBeGreaterThan(layout.plot.left);
		expect(y).toBeLessThan(layout.plot.bottom);
		expect(labelY).toBeLessThanOrEqual(layout.plot.bottom - 3);
		if (anchor === 'start') expect(labelX + 70).toBeLessThanOrEqual(width);
		else expect(labelX - 70).toBeGreaterThanOrEqual(layout.plot.left);
	});
});
