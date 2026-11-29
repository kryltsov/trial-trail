import { describe, it, expect } from 'vitest';
import { FIELD_IDS } from '$lib/trial-trail/mortgage-vs-super/screen/fields.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { allTags } from '../lib/markup.js';
import { screenFiles, screenSource, stringsIn } from '../lib/screen.js';

/**
 * There is no target age (step 4 of the simple version, the owner, 2026-11-19). No field holds one,
 * no input of the engine names one, and no word a visitor reads speaks of one. The words are read
 * from the two files that hold them, `text.ts` and `page-text.ts`, with the code's own comments
 * taken out (a comment may still say what a sentence replaced).
 */
const withoutComments = (source: string) => source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');

describe('No target age', () => {
	it('no field is the target age; the retirement age is the last field', () => {
		expect(FIELD_IDS).not.toContain('targetAge');
		expect(FIELD_IDS.at(-1)).toBe('retirementAge');
		expect('targetAge' in TEXT.fields).toBe(false);
	});

	it('no component draws a target age field', () => {
		for (const name of screenFiles('.svelte')) {
			const ids = allTags(screenSource(name)).map((tag) => String(tag.attributes.id ?? ''));
			expect(ids.some((id) => /target/i.test(id)), name).toBe(false);
			expect(screenSource(name), name).not.toMatch(/targetAge/);
		}
	});

	it('no word in text.ts or page-text.ts speaks of a target age', () => {
		for (const name of ['text.ts', 'page-text.ts']) expect(withoutComments(screenSource(name)), name).not.toMatch(/target age|targetAge/i);
		expect(stringsIn(TEXT).some((text) => /target age/i.test(text))).toBe(false);
	});

	it('the engine takes no target age', () => {
		const types = screenSource('../types.ts');
		expect(types).not.toMatch(/targetAge/);
		expect(types).toMatch(/retirementAge\?: number;/);
	});
});
