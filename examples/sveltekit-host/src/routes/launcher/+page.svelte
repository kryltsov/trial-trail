<script lang="ts">
	// A launcher page: the calculator's name and what it is for, from the package's second entry,
	// which loads none of the calculator (`npm run test:host` checks this page's files hold none of it).
	import { PAGE_TEXT } from 'trial-trail/page-text';

	const purpose = PAGE_TEXT.before.items[0];
</script>

<main class="launcher">
	<h1>{PAGE_TEXT.heading}</h1>
	<p><strong>{purpose.lead}</strong> {purpose.text}</p>
	<a href="/">Open the calculator</a>
</main>

<style>
	.launcher {
		padding: 2rem 1.5rem;
		font-family: system-ui, sans-serif;
	}
</style>
