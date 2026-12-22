import { describe, it, expect } from 'vitest';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';

/** Examples 1 to 4 have no cushion: two of their boxes say what one would add, and that Example 5 has it. */
describe('The optional third trail in the walk', () => {
	const { chart, payingOff } = TEXT.walk.steps;

	it('the chart box', () => {
		expect(chart.description[0]).toMatch(/ This example has no offset cushion\. With one, the chart also draws the cushion trail, from the month its cushion is full, with its own point \u25CF D, as in Example 5\.$/);
	});

	it('the box on super toward the loan no longer says it is for the super trail alone', () => {
		expect(payingOff.description[0]).toMatch(/^A part for the super trail, because only super has rules on when and how it can be taken out\. /);
		expect(payingOff.description[0]).toMatch(/ With an offset cushion, the cushion trail has a part like this of its own, as in Example 5\.$/);
	});
});
