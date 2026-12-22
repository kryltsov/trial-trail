import { describe, it, expect } from 'vitest';
import { aboutThisRun } from '$lib/trial-trail/mortgage-vs-super/screen/view.js';
import { exampleWith } from '../lib/cushion-screen.js';
import { ran } from '../lib/screen.js';

/** The second example is over the cap from 2027-28: with a cushion the room is used in all three trails. */
describe('The cap note, with a cushion', () => {
	const note = (inputs: Parameters<typeof ran>[0]) => {
		const { flags, chart } = ran(inputs);
		return aboutThisRun(flags, chart).find((sentence) => sentence.includes('the room left under the cap'))!;
	};

	it('says all three trails, and is otherwise the note with no cushion', () => {
		const said = note(exampleWith(2, { cushion: 20_000 }));
		expect(said).toContain('In those years the calculator uses the room, in all three trails.');
		expect(said.replace('all three trails', 'both trails')).toBe(note(exampleWith(2, {})));
	});
});
