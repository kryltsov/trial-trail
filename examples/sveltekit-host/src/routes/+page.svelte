<script lang="ts">
	// The smallest host: today's month from the host's own clock, and the five colour names.
	import { onMount } from 'svelte';
	import { MortgageVsSuper, type YearMonth } from 'trial-trail';

	let today = $state<YearMonth | null>(null);
	onMount(() => {
		const now = new Date();
		today = { year: now.getFullYear(), month: now.getMonth() + 1 };
	});
</script>

<main class="host">
	<MortgageVsSuper {today} />
</main>

<style>
	:global(:root) {
		--background: #ffffff;
		--foreground: #1a1a1a;
		--muted: #f4f4f4;
		--muted-foreground: #595959;
		--border: #d9d9d9;
	}
	:global(body) {
		margin: 0;
		background: var(--background);
		color: var(--foreground);
		font-family: system-ui, sans-serif;
	}
	.host {
		padding: 2rem 1.5rem;
	}
</style>
