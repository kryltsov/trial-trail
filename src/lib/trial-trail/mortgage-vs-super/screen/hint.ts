/**
 * The shape of a line with teaching hints (`HintLine.svelte`, `HintBoxes.svelte`), in a file of its
 * own so plain TypeScript can build one without importing a component.
 */

/** One paragraph of a term's explanation: its words, the words in it set in bold, and short stories under it. */
export interface HintParagraph {
	text: string;
	/** Words in the paragraph set in bold, the first time they appear: the term it explains (the owner, 2026-11-15). */
	strong?: string;
	/** Short examples under the paragraph, each with its person's name in bold (step 5u, the owner, 2026-11-16). */
	stories?: { name: string; text: string }[];
}

/** A piece of the line: plain words, or a term with its explanation, one paragraph or more. */
export type HintPart = { text: string } | { term: string; paragraphs: HintParagraph[] };
