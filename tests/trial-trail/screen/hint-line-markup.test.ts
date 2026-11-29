import { describe, it, expect } from 'vitest';
import { hintParts, partsText } from '$lib/trial-trail/mortgage-vs-super/screen/explainer.js';
import { screenSource } from '../lib/screen.js';

/**
 * A teaching hint (the owner, 2026-11-15; recovered in step 5 of the simple version):
 * the term is a button with a dotted underline inside its sentence, whose state a screen reader
 * hears; pressing it opens its explanation in a bordered box under the whole line, with the term's
 * words in bold there, and pressing it again closes it. It sets no style attribute and needs no
 * positioning script, so it runs in the offline file, whose policy refuses inline styles. Since
 * step 5 a box holds one paragraph or more. Since step 6 every piece of words is drawn by
 * `PointWords`, so a mark it names reads "point ● B".
 */
describe('A hint line', () => {
	const line = screenSource('HintLine.svelte').replace(/\s+/g, ' ');
	const boxes = screenSource('HintBoxes.svelte').replace(/\s+/g, ' ');

	it('a term is a button, in the line, that names its box and says whether it is open', () => {
		// An inline element with the button role (step 5 of the simple version), so a whole-sentence
		// term wraps inside its line; Enter and Space press it, as they press a button.
		expect(line).toContain(
			'<span role="button" tabindex="0" class="tt-hint-term" aria-expanded={open[n] === true} aria-controls="{id}-hint-{n}" data-hint-term onclick={() => toggle(n)} onkeydown={(event) => pressed(event, n)}><PointWords text={part.term} {bare} /></span >'
		);
		expect(screenSource('HintLine.svelte')).toMatch(/if \(event\.key !== 'Enter' && event\.key !== ' '\) return;\s*event\.preventDefault\(\);\s*toggle\(n\);/);
		expect(line).toContain('text-decoration: underline dotted;');
	});

	it('the boxes come after the whole line, each a note, hidden until its term is pressed', () => {
		// Since step 13 the line's own words take `bare` (a point line's own mark without its dot); the
		// boxes do not, so they keep their dots.
		expect(line).toMatch(/\{:else\}<PointWords text=\{part\.text\} \{bare\} \/>\{\/if\}\{\/each\}\{#if boxes\}<HintBoxes \{parts\} \{id\} \{open\} \/>\{\/if\}/);
		expect(boxes).toContain('id="{id}-hint-{n}" role="note" hidden={open[n] !== true} data-hint-text');
		expect(boxes).toContain('{#each paragraphs as p, k (k)}{@render paragraph(p)}{/each}');
		expect(boxes).toContain('<strong><PointWords text={p.strong} /></strong>');
	});

	it('pressing again closes it', () => {
		expect(screenSource('HintLine.svelte')).toContain('next[n] = !open[n];');
	});

	it('sets no style attribute', () => {
		expect(line).not.toMatch(/\sstyle=/);
		expect(boxes).not.toMatch(/\sstyle=/);
	});

	it('splitting a line at its terms keeps its words', () => {
		const hint = { term: 'reaches', paragraphs: [{ text: 'x' }] };
		const parts = hintParts('A: it reaches the loan.', [hint, { term: 'absent', paragraphs: [] }]);
		expect(parts).toEqual([{ text: 'A: it ' }, { term: 'reaches', paragraphs: hint.paragraphs }, { text: ' the loan.' }]);
		expect(partsText(parts)).toBe('A: it reaches the loan.');
	});
});
