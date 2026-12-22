import { describe, it, expect } from 'vitest';
import { shownText } from '$lib/trial-trail/mortgage-vs-super/screen/description.js';
import { exampleWith, onScreen } from '../lib/cushion-screen.js';

/**
 * The words under the chart for the first example with a $50,000 cushion, whole and in order: A and B
 * as before, the month the cushion fills, point D, the three trails at point B, and C.
 *
 * The cushion is $50,000 in the account and $39,363 in today's dollars. The line says the balance stays
 * at $50,000, because its amount in today's dollars goes on falling ($28,043 at D, $26,961 at B).
 * $28,043 and $93,311 less $119,547 leave $1,807.
 */
describe('The first example with a $50,000 cushion', () => {
	const { said, line, ids } = onScreen(exampleWith(1, { cushion: 50_000 }));

	it('the lines and their order', () => {
		expect(ids).toEqual(['A', 'B', 'cushionFull', 'D', 'atB', 'C']);
	});

	it("A, B and C read as they do with no cushion", () => {
		const { cushion: _none, ...plain } = exampleWith(1, {});
		const before = onScreen(plain);
		for (const id of ['A', 'B', 'C'] as const) expect(line(id)).toBe(before.line(id));
	});

	it('the month the cushion fills', () => {
		expect(line('cushionFull')).toBe(
			"Cushion full, April 2033, at 51 and 7 months: the new money in the offset reaches the $50,000 you entered, $39,363 in today's dollars. From then on the extra amount goes into super, and the balance in the offset stays at $50,000. Until then the cushion trail is the same as the offset trail."
		);
	});

	it('point D', () => {
		expect(line('D')).toBe(
			'Point \u25CF D, August 2042, at 60 and 11 months: the money in the offset, $28,043, and the super from the extra amount, $93,311, together reach what the cushion trail still owes, $119,547. The loan is not paid off yet: paying it off then would use the cushion as well as the super, and leave $1,807.'
		);
	});

	it('the three trails at point B', () => {
		expect(line('atB')).toBe(
			'At point \u25CF B: the offset trail has $81,156 in the offset and owes $80,763. The super trail has $196,896 in super from the extra amount and owes $127,580. The cushion trail has $26,961 in the offset and $106,306 in super from the extra amount, and owes $98,321.'
		);
	});

	it("D's own line is shown with its dot as the bullet", () => {
		expect(shownText(said.lines.find((one) => one.id === 'D')!).startsWith('Point D, August 2042,')).toBe(true);
	});
});
