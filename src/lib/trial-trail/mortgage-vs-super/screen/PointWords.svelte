<script lang="ts">
	// A sentence that may name a mark on the chart (step 6 of the simple version, the owner,
	// 2026-11-22): each "● A" in bold, kept on one line, its dot hidden from screen readers, so they
	// hear "point A". The words are the caller's, built with `point.ts`. Inline, with no element of
	// its own around the sentence, so it sits inside any paragraph, title or button. No style
	// attribute, so it draws in the offline file.
	//
	// Step 11 (the owner, 2026-11-23): the dot takes the colour of the mark on the chart, A the super
	// trail's blue and B the offset trail's orange; C's stays the text colour, and the letters too.
	// And the mark is set one step bolder than the words around it, not at a fixed bold, so in a bold
	// title (the walk's "Points ● A and ● B") it is still heavier than the title.
	//
	// Step 13 (the owner, 2026-11-24): `bare` names a letter whose marks are drawn without their dot,
	// the letter still bold. A point line under a chart passes its own point: its bullet is the dot
	// (`ChartWords.svelte`), so the line reads "Point A, ..." and not "Point ● A, ...". Nowhere else
	// passes it. The space after the dot is written `{' '}`: a plain space at the end of the `{#if}`
	// would be trimmed, and "● A" would read "●A".
	import { pointPieces, type PointLetter } from './point.js';

	let { text, bare = null }: { text: string; bare?: PointLetter | null } = $props();
</script>

{#each pointPieces(text) as piece, n (n)}{#if 'letter' in piece}<strong class="tt-point" data-point={piece.letter}>{#if piece.letter !== bare}<span class="tt-point-dot" aria-hidden="true">{piece.dot}</span>{' '}{/if}{piece.letter}</strong>{:else}{piece.text}{/if}{/each}

<style>
	.tt-point {
		font-weight: bolder;
		white-space: nowrap;
	}
	/* The trails' colours, as the chart's marks have them; a host's own set them too. */
	.tt-point[data-point='A'] .tt-point-dot {
		color: var(--tt-super, #2a78d6);
	}
	.tt-point[data-point='B'] .tt-point-dot {
		color: var(--tt-offset, #d95926);
	}
	.tt-point[data-point='D'] .tt-point-dot {
		color: var(--tt-cushion, #a23a78);
	}
</style>
