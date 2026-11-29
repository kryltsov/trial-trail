import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Page } from 'playwright';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { luminance, ratio } from '../lib/contrast.js';
import { offlineSession, typeFirstExample, RESULTS, type OfflineSession } from '../lib/offline-page.js';

/**
 * Step 21 of the simple version (the owner's ruling, 2026-11-28): in the calculator's "Before you
 * start", while there are no results (empty, a figure still to set, or a refused run), the lawful
 * statement (ASIC Instrument 2022/603, 7(1)(f)(v)) is in the page's body colour, as the introduction's
 * box has it since step 10. It is then the one copy on the screen. The rest of the box keeps the quiet
 * look. Style only: no words change.
 *
 * Read from the colours Chromium draws, in light and dark, at the owner's 2,540 and a phone's 390.
 */
const COPY = '[data-block="before-calculator"]';

let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

/** The box's lawful statement and its first paragraph, as drawn, with the tool's body colour and the page behind. */
const drawn = (page: Page) =>
	page.evaluate((selector) => {
		const pixel = (colour: string) => {
			const canvas = document.createElement('canvas');
			canvas.width = 1;
			canvas.height = 1;
			const draw = canvas.getContext('2d')!;
			draw.fillStyle = colour;
			draw.fillRect(0, 0, 1, 1);
			return [...draw.getImageData(0, 0, 1, 1).data.slice(0, 3)] as [number, number, number];
		};
		const box = document.querySelector(selector)!;
		const paragraphs = [...box.querySelectorAll('p')];
		const lawful = paragraphs.at(-1)!;
		return {
			lawfulText: lawful.textContent ?? '',
			lawful: pixel(getComputedStyle(lawful).color),
			first: pixel(getComputedStyle(paragraphs[0]).color),
			body: pixel(getComputedStyle(document.querySelector('.tt')!).color),
			background: pixel(getComputedStyle(document.body).backgroundColor)
		};
	}, COPY);

function expectBodyColour(seen: Awaited<ReturnType<typeof drawn>>, when: string): void {
	expect(seen.lawfulText.startsWith('This calculator is not intended to be relied on'), when).toBe(true);
	expect(seen.lawful, when).toEqual(seen.body);
	// The rest of the box keeps the quiet colour.
	expect(seen.first, when).not.toEqual(seen.body);
	expect(ratio(luminance(seen.lawful), luminance(seen.background)), when).toBeGreaterThanOrEqual(4.5);
}

describe('The lawful statement in "Before you start" on #calculator is in the body colour', () => {
	for (const size of [
		{ width: 2540, height: 1275 },
		{ width: 390, height: 844 }
	]) {
		for (const colorScheme of ['light', 'dark'] as const) {
			it(`at ${size.width}, ${colorScheme}: empty, and a refused run`, async () => {
				const { context, page } = await session.open({ ...size, colorScheme });
				expectBodyColour(await drawn(page), 'empty');

				await typeFirstExample(page, TEXT.extraForm.toYear.link);
				// Refused: 99 years left on the loan is past the longest the calculator runs.
				const years = page.locator('#tt-loanYearsLeft-box');
				await years.fill('99');
				await years.blur();
				await page.locator(`${RESULTS} .tt-refused`).waitFor();
				expectBodyColour(await drawn(page), 'a refused run');
				await context.close();
			});
		}
	}
});

describe('Around it', () => {
	it('asked for nothing but the file, and nothing went wrong', () => {
		expect(session.requests.every((url) => url.startsWith('file:'))).toBe(true);
		expect(session.errors).toEqual([]);
	});
});
