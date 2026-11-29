<script lang="ts">
	// "How this calculator works": the sums in the order the engine does them, with one example
	// carried through. The example's figures come from running it through the engine here, as the
	// page loads, so the words cannot drift from the sums.
	//
	// Step 20 of the simple version (the owner, 2026-11-28): it left the results. On screen it is the
	// last part of the walk's Example 1 tab, the example it carries through (`place="walk"`), under its
	// own box. The calculator keeps a copy for paper only (`place="paper"`), where it always printed,
	// after the rules. The heading and the words are unchanged. Its last line, "Rules for ..., last
	// checked ...", is in the walk only: on paper it would repeat the rules section's own sentence
	// (bold since this step) and the record line on the same page (the owner, 2026-11-28).
	import { FACTS } from './facts.js';
	import PointWords from './PointWords.svelte';
	import { TEXT } from './text.js';
	import { theWorkedExample } from './worked-example.js';

	let {
		place
	}: {
		/** In the walk (a part of the drawer, under its box), or the calculator's copy for paper. */
		place: 'walk' | 'paper';
	} = $props();

	const steps = TEXT.how.steps(theWorkedExample(), FACTS);
	// Each place its own id, so the two never share one while the walk is open over the calculator.
	const headingId = $derived(place === 'walk' ? 'tt-how-walk-heading' : 'tt-how-heading');
</script>

<section class="tt-how" class:tt-paper={place === 'paper'} class:tt-how-walk={place === 'walk'} aria-labelledby={headingId} data-block="how">
	<!-- In the walk the drawer's title is the page's h2 and every part's heading an h3. -->
	{#if place === 'walk'}
		<h3 id={headingId}>{TEXT.how.heading}</h3>
	{:else}
		<h2 id={headingId}>{TEXT.how.heading}</h2>
	{/if}
	<p>{TEXT.how.intro}</p>
	{#each steps as step (step.lead)}
		<p><strong>{step.lead}</strong> <PointWords text={step.text} /></p>
	{/each}
	{#if place === 'walk'}<p class="tt-foot">{TEXT.how.foot(FACTS)}</p>{/if}
</section>

<style>
	.tt-how {
		margin-top: 2.5rem;
		padding-top: 1.5rem;
		border-top: 2px solid var(--tt-fg);
	}
	/* In the walk the part's rule and room are its wrapper's, as for the walk's other parts, and the
	   heading sits 0.75rem under its box, as every part does. */
	.tt-how-walk {
		margin-top: 0;
		padding-top: 0;
		border-top: 0;
	}
	h2 {
		margin: 0;
		font-size: 1.25rem;
		font-weight: 700;
	}
	/* The walk's part headings (`Results.svelte`'s h3). */
	h3 {
		margin: 0;
		font-size: 1rem;
		font-weight: 700;
	}
	p {
		margin: 0.75rem 0 0;
		font-variant-numeric: tabular-nums;
	}
	.tt-foot {
		margin-top: 1.5rem;
		color: var(--tt-muted);
		font-size: 0.875rem;
	}
</style>
