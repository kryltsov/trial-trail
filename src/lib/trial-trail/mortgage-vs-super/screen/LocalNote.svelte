<script lang="ts">
	// The "Local mode" badge and the note under it, shown only in the offline copy: one file opened
	// from the visitor's own computer (step 4's plan, section A). The badge is a label, not a button:
	// it does nothing when pressed or pointed at, because what it means is written out under it.
	//
	// On paper the badge, what the copy is and where it came from are printed, so a printed record
	// says it came from the offline copy and which build. The line about disconnecting is not.
	import { TEXT } from './text.js';

	let { release }: { release: string | null } = $props();

	const words = TEXT.local;
</script>

<div class="tt-local" data-block="local">
	<p class="tt-local-badge">{words.badge}</p>
	<p data-local="about">{words.about}</p>
	<p class="tt-screen" data-local="disconnect">{words.disconnect}</p>
	<p data-local="from">{words.from(release)}</p>
</div>

<style>
	.tt-local {
		max-width: 46rem;
		margin: 0 0 1.5rem;
		padding: 0.75rem 1rem 1rem;
		border: 1px solid var(--tt-line);
		border-radius: 0.5rem;
		font-size: 0.9375rem;
	}
	p {
		margin: 0.5rem 0 0;
	}
	.tt-local-badge {
		display: inline-block;
		margin: 0;
		padding: 0.1rem 0.6rem;
		border: 1.5px solid var(--tt-fg);
		border-radius: 999px;
		font-size: 0.8125rem;
		font-weight: 700;
		letter-spacing: 0.02em;
	}
	@media print {
		.tt-local {
			break-inside: avoid;
		}
	}
</style>
