import { describe, it, expect } from 'vitest';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';

/** The walk shows the four examples, which have no cushion: two boxes say what a cushion would add. */
describe('The optional third trail in the walk', () => {
	const { chart, payingOff } = TEXT.walk.steps;

	it('the chart box', () => {
		expect(chart.description[0]).toMatch(/ The examples have no offset cushion\. With one, the calculator's chart also draws the cushion trail, from the month its cushion is full, with its own point \u25CF D\.$/);
	});

	it('the box on super toward the loan no longer says it is for the super trail alone', () => {
		expect(payingOff.description[0]).toMatch(/^A part for the super trail, because only super has rules on when and how it can be taken out\. /);
		expect(payingOff.description[0]).toMatch(/ With an offset cushion entered in the calculator, the cushion trail has a part like this of its own\.$/);
	});
});
