import { describe, it, expect } from 'vitest';
import { screenSource } from '../lib/screen.js';

/**
 * No sentence counts two trails where there can be three. The phrases left are listed: the ones about
 * the first four examples, which have no cushion, and the ones used only when none is entered.
 */
const STILL_TRUE = [
	// The first four examples, the walk through them and the worked example.
	'down two trails, and in ${exampleName(5)} down a third, the cushion trail',
	'The two trails are set side by side at',
	'the extra amount goes into neither trail',
	'the extra amount down both trails, month by month',
	'both trails side by side at',
	'the loan repayment both trails make',
	'It is the same in both trails and never changes',
	'Run both trails, a month at a time',
	'is owed in both trails. Then',
	'added in neither trail, and the run goes on',
	'so it follows two trails. With one',
	// Used only with no cushion.
	'through one trail or the other',
	"? 'all three trails' : 'both trails'"
];

describe('No sentence counts two trails where there can be three', () => {
	it.each(['text.ts', 'page-text.ts'])('%s', (file) => {
		let words = screenSource(file).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
		for (const phrase of STILL_TRUE) words = words.replace(phrase, '');
		expect(words.match(/.{0,60}(both trails|neither trail|(?:the )?two trails|the same in both|one trail or the other).{0,40}/gi) ?? []).toEqual([]);
	});

	it('every phrase in the list is still there, once', () => {
		const all = screenSource('text.ts') + screenSource('page-text.ts');
		for (const phrase of STILL_TRUE) expect(all.split(phrase).length - 1, phrase).toBe(1);
	});
});
