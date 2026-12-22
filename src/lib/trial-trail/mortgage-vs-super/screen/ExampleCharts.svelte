<script lang="ts">
	// "Five examples" in the introduction (step 4 of the simple version, 2026-11-19; the fifth, with an
	// offset cushion, since): the heading, the
	// paragraphs on how to read the charts, and each example's chart with its words: the scenario,
	// what it shows, then A, B and C (and, with a cushion, the month it is full and D). The same chart the results draw, one per example, from the
	// examples' own engine runs (`exampleCharts`, worked out once). Screen only, as the old pictures
	// were: a printed page is the record of the visitor's own run (F76).
	//
	// Step 6 of the simple version (the owner, 2026-11-22): each example has a heading, "Example 1" to
	// "Example 5", larger and centred, the same words as the walk's tabs; the paragraphs and what each
	// example shows name the marks "point ● A" (`PointWords`).
	import ChartWords from './ChartWords.svelte';
	import { exampleCharts } from './example-charts.js';
	import { FACTS } from './facts.js';
	import PointWords from './PointWords.svelte';
	import SimpleChart from './SimpleChart.svelte';
	import { TEXT } from './text.js';

	const words = TEXT.charts.simple.describe;
	const charts = exampleCharts();
</script>

<section class="tt-examples tt-screen" aria-labelledby="tt-examples-heading" data-block="example-charts">
	<h2 id="tt-examples-heading">{words.heading}</h2>
	{#each words.intro(FACTS) as paragraph (paragraph)}
		<p data-examples="intro"><PointWords text={paragraph} /></p>
	{/each}
	<!-- The examples share their rates and have no retirement age, so one line serves them all. -->
	<p data-examples="todays-dollars">{charts[0].description.todaysDollars}</p>
	<ol class="tt-examples-list">
		{#each charts as chart, n (n)}
			<li data-example={n + 1}>
				<h3 class="tt-example-heading">{words.example(n + 1)}</h3>
				<p class="tt-scenario" data-line="scenario">{chart.description.scenario}</p>
				{#if chart.description.shows}<p data-line="shows"><PointWords text={chart.description.shows} /></p>{/if}
				<SimpleChart model={chart.model} example={n} />
				<ChartWords lines={chart.description.lines} />
			</li>
		{/each}
	</ol>
</section>

<style>
	.tt-examples {
		margin-top: 2rem;
	}
	h2 {
		margin: 0;
		font-size: 1.25rem;
		font-weight: 700;
	}
	p {
		margin: 0.5rem 0 0;
	}
	.tt-examples-list {
		list-style: none;
		margin: 0;
		padding: 0;
	}
	.tt-examples-list li {
		margin-top: 2rem;
		padding-top: 1rem;
		border-top: 1px solid var(--tt-line);
	}
	/* An example's heading: larger than the words under it, and centred over its chart. */
	.tt-example-heading {
		margin: 0;
		font-size: 1.125rem;
		font-weight: 700;
		text-align: center;
	}
	.tt-scenario {
		margin-top: 0.5rem;
		font-weight: 600;
	}
</style>
