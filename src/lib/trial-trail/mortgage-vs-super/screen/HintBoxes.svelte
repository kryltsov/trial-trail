<script lang="ts">
	// The boxes of a line's teaching hints (step 5u, the owner, 2026-11-16; recovered
	// for the simple version's walk, step 5): one bordered box per term, in the order of the terms,
	// each shown while its term is open. `HintLine.svelte` draws them under its own line. No style
	// attribute and no positioning script, so it runs in the offline file. `id` and `open` are the
	// line's: a term's button names its box by the same id.
	//
	// Since step 5 of the simple version a box holds one paragraph or more, each with its own bold
	// words and stories.
	import type { HintParagraph, HintPart } from './hint.js';
	import PointWords from './PointWords.svelte';

	let { parts, id, open }: { parts: HintPart[]; id: string; open: boolean[] } = $props();

	/** The terms, with their place among the parts, in order. */
	const terms = $derived(parts.flatMap((part, n) => ('term' in part ? [{ n, paragraphs: part.paragraphs }] : [])));
	/** Where the bold words start in a paragraph, or -1. */
	const boldAt = (text: string, strong: string | undefined) => (strong ? text.indexOf(strong) : -1);
</script>

{#snippet paragraph(p: HintParagraph)}{@const at = boldAt(p.text, p.strong)}<span class="tt-hint-paragraph" data-hint-paragraph
		>{#if at < 0 || !p.strong}<PointWords text={p.text} />{:else}<PointWords text={p.text.slice(0, at)} /><strong><PointWords text={p.strong} /></strong><PointWords text={p.text.slice(at + p.strong.length)} />{/if}</span
	>{#each p.stories ?? [] as story (story.name)}{@const name = boldAt(story.text, story.name)}<span class="tt-hint-story" data-hint-story
			>{#if name < 0}{story.text}{:else}{story.text.slice(0, name)}<strong>{story.name}</strong>{story.text.slice(name + story.name.length)}{/if}</span
		>{/each}{/snippet}

{#each terms as { n, paragraphs } (n)}<span class="tt-hint-text" id="{id}-hint-{n}" role="note" hidden={open[n] !== true} data-hint-text
		>{#each paragraphs as p, k (k)}{@render paragraph(p)}{/each}</span
	>{/each}

<style>
	.tt-hint-text {
		display: block;
		margin: 0.4rem 0;
		padding: 0.5rem 0.75rem;
		border: 1px solid var(--tt-fg, #111);
		border-radius: 0.375rem;
		background: var(--tt-bg, #fff);
		font-size: 0.875rem;
		font-weight: 400;
		line-height: 1.45;
	}
	/* Each paragraph and each story is a paragraph of its own inside the same box. */
	.tt-hint-paragraph,
	.tt-hint-story {
		display: block;
	}
	.tt-hint-paragraph + .tt-hint-paragraph,
	.tt-hint-paragraph + .tt-hint-story,
	.tt-hint-story + .tt-hint-story,
	.tt-hint-story + .tt-hint-paragraph {
		margin-top: 0.4rem;
	}
	.tt-hint-text[hidden] {
		display: none;
	}
</style>
