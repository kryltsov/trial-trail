import { describe, it, expect } from 'vitest';
import { BARRED } from '../lib/words.js';

/**
 * Step 21 of the simple version (the ASIC check, approved by the owner 2026-11-28): a page
 * that says one trail pays the loan off "earlier" or "sooner", gets "ahead" or "beats" the other,
 * ranks them as surely as "better" does. So the barred list, read by every barred-word test and the
 * launcher's, takes those words too. The old words stay.
 */
describe('The barred words include earlier, sooner, ahead and beat', () => {
	it.each(['earlier', 'sooner', 'ahead', 'beat', 'beats', 'beaten', 'beating', 'Earlier'])('"%s" is barred', (word) => {
		expect(BARRED.test(`the super trail is ${word} here`)).toBe(true);
	});

	it.each(['recommend', 'should', 'better', 'better off', 'best', 'wins'])('"%s" is still barred', (word) => {
		expect(BARRED.test(`the super trail ${word} here`)).toBe(true);
	});

	it('only whole words: a heartbeat or a beater is not barred', () => {
		expect(BARRED.test('a heartbeat')).toBe(false);
		expect(BARRED.test('an egg beater')).toBe(false);
		expect(BARRED.test('the earliest month')).toBe(false);
	});
});
