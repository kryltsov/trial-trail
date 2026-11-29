import { describe, it, expect } from 'vitest';
import { LAWFUL_STATEMENT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { screenFiles, screenSource } from '../lib/screen.js';
import { BARRED, DASHES } from '../lib/words.js';

/**
 * Under ASIC Instrument 2022/603 a calculator that recommends stops being a calculator (the
 * plan, section 11, first row). So no word of advice may reach a visitor.
 *
 * The whole source of each plain TypeScript screen file is read, comments included, so a word
 * inside a sentence a function builds is seen as well as a word in a plain string.
 *
 * The one exception is the statement section 7(1)(f)(v) requires, which the page shows in the
 * instrument's own words: "users should consider obtaining advice from a financial services
 * licensee".
 *
 * The list of words is in `../lib/words.ts`, which the launcher's test reads as well.
 */

/** The source with the one lawful sentence taken out. */
function withoutLawfulStatement(source: string): string {
	return source.split(LAWFUL_STATEMENT).join('');
}

describe('No word of advice in anything a visitor reads', () => {
	const files = screenFiles('.ts');

	it('the screen has its plain TypeScript files, and one of them holds the sentences', () => {
		expect(files).toContain('text.ts');
		expect(files.length).toBeGreaterThanOrEqual(6);
	});

	it.each(files)('%s has no barred word', (name) => {
		const found = BARRED.exec(withoutLawfulStatement(screenSource(name)));
		expect(found?.[0], `"${found?.[0]}" is in ${name}`).toBeUndefined();
	});

	it('the lawful statement is in the instrument\'s words', () => {
		expect(LAWFUL_STATEMENT).toContain('is not intended to be relied on for the purpose of making a decision in relation to a financial product');
		expect(LAWFUL_STATEMENT).toContain('should consider obtaining advice from a financial services licensee before making any financial decisions');
	});

	it('the lawful statement is written once, in text.ts, and is the only place the word is used', () => {
		const text = screenSource('text.ts');
		expect(text.split(LAWFUL_STATEMENT)).toHaveLength(2);
		expect(/\bshould\b/i.test(LAWFUL_STATEMENT)).toBe(true);
	});

	it.each(files)('%s has no em dash or en dash', (name) => {
		expect(DASHES.test(screenSource(name))).toBe(false);
	});

	it('the checker sees a barred word', () => {
		expect(BARRED.test('the super trail wins')).toBe(true);
		expect(BARRED.test('you should add more')).toBe(true);
		expect(BARRED.test('the best trail')).toBe(true);
		expect(BARRED.test('we recommended it')).toBe(true);
		expect(BARRED.test('the highest and the lowest interest')).toBe(false);
	});
});
