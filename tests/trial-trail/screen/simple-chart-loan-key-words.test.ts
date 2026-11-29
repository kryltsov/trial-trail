import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';

/**
 * The key's two new lines (step 3c, NEW for the owner to judge from the pictures) are typed once, in
 * `TEXT.charts.simple` in `text.ts`. Neither is a word of advice or ranks a trail, and neither has an
 * em dash.
 */
const BARRED = /\b(recommend\w*|should|better|best|wins?|better off|earlier|sooner)\b/i;
const EM_DASH = String.fromCharCode(0x2014);
const NEW = ['Super trail: still owed (dashes)', 'Offset trail: still owed (dots)'];

describe("The key's two new lines", () => {
	const source = readFileSync('src/lib/trial-trail/mortgage-vs-super/screen/text.ts', 'utf8');

	it('are in TEXT.charts.simple', () => {
		expect([TEXT.charts.simple.key.superLoan, TEXT.charts.simple.key.offsetLoan]).toEqual(NEW);
	});

	it('are typed once, in text.ts', () => {
		for (const text of NEW) expect(source.split(`'${text}'`).length - 1, text).toBe(1);
	});

	it('carry no barred word', () => {
		for (const text of NEW) expect(BARRED.exec(text)?.[0], text).toBeUndefined();
	});

	it('carry no em dash', () => {
		for (const text of NEW) expect(text.includes(EM_DASH), text).toBe(false);
	});
});
