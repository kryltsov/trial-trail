import { describe, it, expect } from 'vitest';
import { aboutThisRun } from '$lib/trial-trail/mortgage-vs-super/screen/view.js';
import { LOW_PAY_RUN, ran } from '../lib/screen.js';

/** The Medicare levy note: the cushion trail's money in the offset can be out just as the offset trail's can. */
describe('The Medicare levy note, with a cushion', () => {
	const note = (cushion?: number) => {
		const { flags, chart } = ran({ ...LOW_PAY_RUN, cushion });
		return aboutThisRun(flags, chart).find((sentence) => sentence.includes('Medicare levy is reduced'))!;
	};

	it('names both, and is otherwise the note with no cushion', () => {
		const said = note(5_000);
		expect(said).toContain('so what the offset trail and the cushion trail put in the offset, and the change in pay, can be out by a small amount, in either direction.');
		expect(said.replace('what the offset trail and the cushion trail put in the offset, and the change in pay,', "the offset trail's deposit and the change in pay")).toBe(note());
	});
});
