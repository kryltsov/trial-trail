import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { PAGE_TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/page-text.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';

/**
 * The tool's name is "Mortgage Offset vs Super" (step 5r, the owner, 2026-11-14; was "Mortgage vs
 * Super"). It is typed once, as `PAGE_TEXT.heading`, and every title and sentence a visitor reads
 * that names the tool is built from it: the heading, the tool's own title,
 * the offline copy's title and its "This is the offline copy of" sentence, and the launcher.
 * The web address, folder and file names and the code's own names keep "mortgage-vs-super".
 */
const NAME = PAGE_TEXT.heading;
const SRC = join(process.cwd(), 'src');

function walk(dir: string): string[] {
	const out: string[] = [];
	for (const name of readdirSync(dir)) {
		const path = join(dir, name);
		if (statSync(path).isDirectory()) out.push(...walk(path));
		else out.push(path);
	}
	return out;
}

/** Every string in a nested object of words, functions left out. */
function strings(value: unknown): string[] {
	if (typeof value === 'string') return [value];
	if (Array.isArray(value)) return value.flatMap(strings);
	if (value && typeof value === 'object') return Object.values(value).flatMap(strings);
	return [];
}

describe("The tool's name is typed once and read everywhere else", () => {
	it('is "Mortgage Offset vs Super"', () => {
		expect(NAME).toBe('Mortgage Offset vs Super');
	});

	it("the tool's own title is the name and the project's", () => {
		expect(PAGE_TEXT.docTitle).toBe(`${NAME} - Trial Trail`);
	});

	it("the offline copy's title and its sentence are built from the name", () => {
		expect(TEXT.local.docTitle).toBe(`${NAME} - Trial Trail - Local mode`);
		expect(TEXT.local.about.startsWith(`This is the offline copy of ${NAME}: `)).toBe(true);
	});

	it('no file under src/ but page-text.ts types the name', () => {
		const typed = walk(SRC)
			.filter((path) => readFileSync(path, 'utf8').includes(NAME))
			.map((path) => relative(SRC, path).split('\\').join('/'));
		expect(typed).toEqual(['lib/trial-trail/mortgage-vs-super/screen/page-text.ts']);
	});

	it('no word a visitor reads holds the old name', () => {
		const old = strings(TEXT).filter((text) => text.includes('Mortgage vs Super'));
		expect(old).toEqual([]);
	});

	it('the titles use a spaced hyphen, never a dash', () => {
		for (const title of [PAGE_TEXT.docTitle, TEXT.local.docTitle]) {
			expect(title).toContain(' - Trial Trail');
			expect(/[\u2013\u2014]/.test(title)).toBe(false);
		}
	});
});
