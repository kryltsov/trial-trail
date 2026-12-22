import { describe, it, expect } from 'vitest';
import { aboutThisRun } from '$lib/trial-trail/mortgage-vs-super/screen/view.js';
import { LOW_PAY_RUN, ran } from '../lib/screen.js';

/**
 * The low income super tax offset note with a cushion. The engine's amount is the super trail's: the
 * cushion trail puts less into super, and nothing before its cushion is full, so the note says whose
 * the amount is and that the cushion trail's can differ.
 */
describe('The low income super tax offset note, with a cushion', () => {
	it('every word', () => {
		const { flags, chart } = ran({ ...LOW_PAY_RUN, cushion: 5_000 });
		expect(aboutThisRun(flags, chart).filter((sentence) => sentence.includes('low income super tax offset'))).toEqual([
			"From 2026-27, the low income super tax offset is not counted. After a year ends, the government pays into super 15% of that year's before-tax contributions, up to $500, for a person whose income is $37,000 or less. The contributions that are in all three trails already bring in part of it. The extra amount would bring in more in a trail that puts it into super: $176 for 2026-27 in the super trail. The cushion trail puts the extra amount into super only once its cushion is full, so its amount for a year can be the same, smaller or nothing. The calculator leaves that payment out, so from that year the super trail's figure is lower than it would be with it, and so is the cushion trail's from the first year it would have had an amount. The calculator goes by your salary alone: other income, deductions and the offset's other conditions are not checked. From 2027-28 the limits are $45,000 and $810."
		]);
	});

	it('true of this run: in 2026-27 nothing of the extra amount goes into super in the cushion trail', () => {
		const trail = ran({ ...LOW_PAY_RUN, cushion: 5_000 }).chart.cushionTrail!;
		const inYear = trail.months.filter(({ date }) => date.year === 2026 || (date.year === 2027 && date.month < 7));
		expect(inYear.length).toBeGreaterThan(0);
		for (const month of inYear) expect(month.tested.ofTheDay).toBe(0);
	});
});
