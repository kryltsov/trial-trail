<script lang="ts">
	// One line with teaching hints on some of its words (the owner, 2026-11-15; several terms since
	// step 5u, 2026-11-16; recovered for the simple version's walk, step 5). Each term
	// is a button, underlined with dots, inside the words around it; pressing it opens its
	// explanation in a box under the whole line, not in the middle of the sentence, and pressing it
	// again closes it. With more than one term, each has its own box, in the order of the terms. It
	// works by touch, mouse and keyboard, and a screen reader hears each button's state. It needs no
	// positioning script and no style attribute, so it runs in the offline file, whose policy refuses
	// inline styles. The words are the caller's, read from `text.ts`.
	//
	// Since step 5 of the simple version an explanation is a list of paragraphs, so one box can hold
	// several sentences, each with its own bold words and stories. And a term is an inline element
	// with the button role, pressed by Enter or Space as a button is: a term may now be a whole
	// sentence ("Before 60, ..."), and a `<button>` cannot wrap inside a line, so it jumped to a line
	// of its own.
	import HintBoxes from './HintBoxes.svelte';
	import PointWords from './PointWords.svelte';
	import type { HintPart } from './hint.js';
	import type { PointLetter } from './point.js';

	// Step 13 of the simple version: `bare`, a letter whose marks the line draws without their dot (a
	// point line under a chart, whose bullet is the dot). Only the line's own words take it; the boxes
	// keep their dots.
	let {
		parts,
		id: given = undefined,
		open = $bindable([]),
		boxes = true,
		bare = null
	}: { parts: HintPart[]; id?: string; open?: boolean[]; boxes?: boolean; bare?: PointLetter | null } = $props();
	const own = $props.id();
	const id = $derived(given ?? own);

	/** Opens or closes a term's box: a new array, so a caller bound to `open` sees it too. */
	function toggle(n: number) {
		const next = [...open];
		next[n] = !open[n];
		open = next;
	}

	/** Enter and Space press a term, as they press a button. Space would otherwise scroll. */
	function pressed(event: KeyboardEvent, n: number) {
		if (event.key !== 'Enter' && event.key !== ' ') return;
		event.preventDefault();
		toggle(n);
	}
</script>

{#each parts as part, n (n)}{#if 'term' in part}<span
			role="button"
			tabindex="0"
			class="tt-hint-term"
			aria-expanded={open[n] === true}
			aria-controls="{id}-hint-{n}"
			data-hint-term
			onclick={() => toggle(n)}
			onkeydown={(event) => pressed(event, n)}><PointWords text={part.term} {bare} /></span
		>{:else}<PointWords text={part.text} {bare} />{/if}{/each}{#if boxes}<HintBoxes {parts} {id} {open} />{/if}

<style>
	.tt-hint-term {
		text-decoration: underline dotted;
		text-decoration-thickness: 1.5px;
		text-underline-offset: 0.2em;
		cursor: pointer;
	}
	/* Hover only where the pointer hovers (step 11, as step 10 did for the tool's other buttons): on a
	   touch screen a tap would leave the solid line behind. */
	@media (hover: hover) {
		.tt-hint-term:hover {
			text-decoration-style: solid;
		}
	}
	/* Pressed (step 10 of the simple version): a light fill around the words, as the tool's other
	   link-like buttons have. */
	.tt-hint-term:active {
		border-radius: 2px;
		background: var(--tt-hover);
		box-shadow: 0 0 0 2px var(--tt-hover);
	}
	.tt-hint-term:focus-visible {
		outline: 2px solid var(--tt-fg, #111);
		outline-offset: 2px;
		border-radius: 2px;
	}
</style>
