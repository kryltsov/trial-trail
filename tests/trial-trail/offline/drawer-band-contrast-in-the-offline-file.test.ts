import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Page } from 'playwright';
import { luminance, ratio } from '../lib/contrast.js';
import { CONTROLS, offlineSession, type OfflineSession } from '../lib/offline-page.js';

/**
 * The drawer's colours (step 8b of the simple version, the owner, 2026-11-22). The band pinned at
 * its top ("Close" and the heading of the part being scrolled through) is on the site's muted
 * surface; the body of the drawer stays on the page's background, so every line in it reads as it
 * did: the muted text on the muted surface would be about 4.34:1 in light, under 4.5:1. So:
 * - the band's heading and "Close" against the band: at least 4.5:1, in light and in dark;
 * - the drawer's body is the page's background, and its muted notes keep at least 4.5:1 on it.
 *
 * Measured from the pixels Chromium draws for each colour, in the offline file at 1600 wide.
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

/** The colours Chromium draws for an element's text and for a background, as RGB. */
const drawn = (page: Page, text: string, background: string) =>
	page.evaluate(
		([text, background]) => {
			const pixel = (colour: string) => {
				const canvas = document.createElement('canvas');
				canvas.width = 1;
				canvas.height = 1;
				const draw = canvas.getContext('2d')!;
				draw.fillStyle = colour;
				draw.fillRect(0, 0, 1, 1);
				return [...draw.getImageData(0, 0, 1, 1).data.slice(0, 3)] as [number, number, number];
			};
			return {
				text: pixel(getComputedStyle(document.querySelector(text)!).color),
				background: pixel(getComputedStyle(document.querySelector(background)!).backgroundColor)
			};
		},
		[text, background]
	);

const contrast = (pair: { text: [number, number, number]; background: [number, number, number] }) => ratio(luminance(pair.text), luminance(pair.background));

describe('The drawer\'s band and body', () => {
	for (const colorScheme of ['light', 'dark'] as const) {
		it(`in ${colorScheme}: the band's heading and "Close" at least 4.5:1 on the band; the body on the page's background, its notes at least 4.5:1`, async () => {
			const { context, page } = await session.open({ width: 1600, colorScheme });
			const heading = await drawn(page, '#tt-yours-heading', '#tt-yours-heading');
			expect(contrast(heading)).toBeGreaterThanOrEqual(4.5);
			const close = await drawn(page, '[data-block="drawer-close"]', '[data-block="drawer-close"]');
			expect(close.background).toEqual(heading.background);
			expect(contrast(close)).toBeGreaterThanOrEqual(4.5);

			const body = await drawn(page, CONTROLS, CONTROLS);
			const pageBackground = await drawn(page, 'body', 'body');
			expect(body.background).toEqual(pageBackground.background);
			expect(body.background).not.toEqual(heading.background);
			const note = await drawn(page, '#tt-loanRate-hint', CONTROLS);
			expect(contrast(note)).toBeGreaterThanOrEqual(4.5);
			await context.close();
		});
	}
});
