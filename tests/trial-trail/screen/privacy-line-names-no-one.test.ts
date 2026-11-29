import { describe, it, expect } from 'vitest';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { screenSource } from '../lib/screen.js';

/**
 * The tool's own words go into the public repo, where anyone can host the code. So its privacy
 * line and its page title name no one: a line that names a site would speak for a server that may
 * not be the host's (the plan, F61 item 10, approved 2026-11-04; the title on approving step 5a's
 * plan). A host website hands the tool its own two lines, the way the offline host hands it its own.
 */

describe("The tool's privacy line and title name no one", () => {
	it('the privacy line is the approved one', () => {
		expect(TEXT.page.privacy).toBe(
			'Your figures stay in this browser. They are worked out on your device, and this calculator sends them nowhere and stores none of them. Nothing is saved: reload the page and every field is blank again.'
		);
	});

	it('the title is the tool\'s and the project\'s only', () => {
		expect(TEXT.page.docTitle).toBe('Mortgage Offset vs Super - Trial Trail');
	});

	it('neither the privacy line nor the title names YEETF', () => {
		expect(TEXT.page.privacy).not.toContain('YEETF');
		expect(TEXT.page.docTitle).not.toContain('YEETF');
		expect(TEXT.local.privacy).not.toContain('YEETF');
	});

	it('a host can hand the tool its own privacy line and title', () => {
		const tool = screenSource('MortgageVsSuper.svelte');
		expect(tool).toMatch(/privacy\??:\s*string/);
		expect(tool).toMatch(/title\??:\s*string/);
	});
});
