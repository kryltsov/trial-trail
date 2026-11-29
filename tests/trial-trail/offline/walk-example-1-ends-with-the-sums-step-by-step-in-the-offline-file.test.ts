import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { Page } from 'playwright';
import { FACTS } from '$lib/trial-trail/mortgage-vs-super/screen/facts.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { theWorkedExample } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { offlineSession, refusedOn, type OfflineSession } from '../lib/offline-page.js';

/**
 * Step 20 of the simple version (the owner, 2026-11-28): "How this calculator works" leaves the
 * results and becomes the last part of the walk's Example 1 tab, whose figures are already the
 * example's (the first example is the worked example). Like every other part of the walk it has a
 * sand box just above it, its title and words NEW and approved by the owner (the title revised the
 * same day so it does not repeat the assumptions' "How the sums are done"). The section's own heading
 * and words are unchanged, and it keeps its last line, "Rules for 2026-27, last checked [date]."
 * (the owner, 2026-11-28).
 */
const BOX_TITLE = 'The sums, step by step';
const BOX_TEXT =
	"The sums behind every part above, in the order they are done, with this example's figures carried through. They are shown once, here: the other examples use the same sums with their own figures.";

let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

const flat = (text: string) => text.replace(/\s+/g, ' ').trim();

async function openWalk(page: Page) {
	await page.getByRole('button', { name: TEXT.walk.button, exact: true }).click();
	const walk = page.locator('.tt-drawer.tt-explainer');
	await walk.waitFor();
	return walk;
}

/** The Example 1 tab's last part, as a reader sees it, from the drawer's markup. */
const lastPart = (page: Page) =>
	page.evaluate(() => {
		const panel = document.querySelector('.tt-explainer [data-panel="1"]')!;
		// The last element in the tab's scroll, wherever it is nested.
		const all = [...panel.querySelectorAll('*')];
		const last = all.at(-1)!;
		const section = panel.querySelector('section[data-block="how"]');
		const note = section?.previousElementSibling ?? null;
		const box = note?.getBoundingClientRect();
		const head = section?.getBoundingClientRect();
		const bg = note ? getComputedStyle(note).backgroundColor : '';
		return {
			lastInSection: section !== null && section.contains(last),
			lastText: last.closest('p')?.textContent ?? '',
			sectionIsLastBlock: section !== null && [...panel.querySelectorAll('[data-block]')].filter((el) => !section.contains(el)).every((el) => el.compareDocumentPosition(section) & Node.DOCUMENT_POSITION_FOLLOWING || el.contains(section)),
			note: note ? { kind: note.getAttribute('data-note'), role: note.getAttribute('role'), title: note.querySelector('.tt-walk-note-title')?.textContent ?? '', text: [...note.querySelectorAll('.tt-walk-note-text')].map((p) => p.textContent ?? '') } : null,
			gap: box && head ? Math.round(head.top - box.bottom) : null,
			fill: bg,
			heading: section?.querySelector('h2, h3')?.textContent ?? '',
			paragraphs: section ? [...section.querySelectorAll('p')].map((p) => ({ text: p.textContent ?? '', lead: p.querySelector('strong')?.textContent ?? null })) : [],
			visible: section !== null && section.getClientRects().length > 0
		};
	});

describe("The walk's Example 1 tab ends with its box and the sums, step by step", () => {
	for (const size of [
		{ width: 1280, height: 800 },
		{ width: 390, height: 844 }
	]) {
		it(`at ${size.width}: the box, then "How this calculator works" with its words and its rules line last`, async () => {
			const { context, page } = await session.open({ ...size, view: 'intro' });
			const walk = await openWalk(page);
			expect(await walk.getByRole('tab', { name: TEXT.walk.tab(1), exact: true }).getAttribute('aria-selected')).toBe('true');
			const seen = await lastPart(page);
			expect(seen.visible).toBe(true);
			// Nothing comes after the section in the tab.
			expect(seen.lastInSection).toBe(true);
			expect(seen.sectionIsLastBlock).toBe(true);
			// The box just above it: a note like the walk's others, 12 px above the heading.
			expect(seen.note).toEqual({ kind: 'how', role: 'note', title: BOX_TITLE, text: [BOX_TEXT] });
			expect(seen.gap).toBe(12);
			expect(seen.fill).not.toBe('rgba(0, 0, 0, 0)');
			// The section's heading and words, unchanged.
			expect(seen.heading).toBe(TEXT.how.heading);
			const steps = TEXT.how.steps(theWorkedExample(), FACTS);
			expect(seen.paragraphs.map((p) => flat(p.text))).toEqual([TEXT.how.intro, ...steps.map((step) => `${step.lead} ${step.text}`), TEXT.how.foot(FACTS)].map(flat));
			expect(seen.paragraphs.slice(1, -1).map((p) => p.lead)).toEqual(steps.map((step) => step.lead));
			// The rules line is the section's last line.
			expect(flat(seen.lastText)).toBe(`Rules for ${FACTS.rulesYear}, last checked ${FACTS.rulesChecked}.`);
			expect(await page.locator('.tt-explainer [style]').count()).toBe(0);
			expect(await refusedOn(page)).toEqual([]);
			await context.close();
		});
	}
});

describe('Around it', () => {
	it('asked for nothing but the file, and nothing went wrong', () => {
		expect(session.requests.every((url) => url.startsWith('file:'))).toBe(true);
		expect(session.errors).toEqual([]);
	});
});
