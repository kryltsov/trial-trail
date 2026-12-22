import { describe, it, expect } from 'vitest';
import { aboutThisRun } from '$lib/trial-trail/mortgage-vs-super/screen/view.js';
import { example, ran } from '../lib/screen.js';

/** A salary of $240,000: Division 293 lifts both trails that put money in super, each from when it does. */
describe('The Division 293 note, with a cushion', () => {
	const inputs = example({ salaryBeforeTax: 240_000, extraPerYear: 3_000 });
	const note = (cushion?: number) => {
		const { flags, chart } = ran({ ...inputs, cushion });
		return aboutThisRun(flags, chart).find((sentence) => sentence.includes('(Division 293)'))!;
	};

	it('adds the cushion trail, and is otherwise the note with no cushion', () => {
		const plain = note();
		expect(plain).toMatch(/so from that year the super trail's figure is higher than it would be after that tax\.$/);
		expect(note(5_000)).toBe(plain.replace(/\.$/, ", and so is the cushion trail's once its extra amount goes into super."));
	});
});
