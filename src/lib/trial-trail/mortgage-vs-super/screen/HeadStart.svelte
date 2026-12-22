<script lang="ts">
	// Chart 1: from each $1,000 of the extra amount this year, what reaches super and what reaches
	// the offset. Two bars of the same length, each standing for the $1,000 before tax, each split
	// into what arrives and what is taken as tax. Neither bar is longer or shorter for effect.
	//
	// It has four figures and all four are written on it, so there is no pointer readout. A screen
	// reader is given one sentence for the whole picture.
	import { headStartWords, type HeadStartChart } from './chart-models.js';
	import { onPaper, PAPER_WIDTH } from './paper.js';
	import PointWords from './PointWords.svelte';
	import TableFold from './TableFold.svelte';

	/** `cushion`: with an offset cushion, the line under the bars on the row the cushion trail follows. */
	let { chart, cushion = null }: { chart: HeadStartChart; cushion?: string | null } = $props();

	const THOUSAND = 1000;
	/** The surface that shows between what arrives and the tax, in pixels. */
	const GAP = 2;
	const BAR = 16;

	const paper = onPaper();
	let measured = $state(0);
	/** Its own width on a screen, and the paper width on a sheet. */
	const width = $derived(paper() ? PAPER_WIDTH : measured);
	const words = $derived(headStartWords(chart));
	const arrives = $derived({ super: chart.intoSuper, offset: chart.intoOffset });

	/** How wide the solid part is drawn. With no tax at all there is no gap to leave. */
	const solid = (amount: number) => (amount >= THOUSAND ? width : Math.max(0, (width - GAP) * (amount / THOUSAND)));
</script>

<figure class="tt-chart" data-chart="headStart">
	<figcaption>{words.title}</figcaption>
	<div class="tt-picture" role="img" aria-label={words.spoken} bind:clientWidth={measured}>
		{#each words.rows as row (row.trail)}
			<p class="tt-name">{row.name}</p>
			<svg width={width} height={BAR} viewBox="0 0 {Math.max(width, 1)} {BAR}">
				{#if width > 0}
					<rect class="tt-arrives" data-series={row.trail} x="0" y="0" width={solid(arrives[row.trail])} height={BAR} rx="3" />
					{#if arrives[row.trail] < THOUSAND}
						<rect class="tt-tax" x={solid(arrives[row.trail]) + GAP} y="0" width={width - solid(arrives[row.trail]) - GAP} height={BAR} rx="3" />
					{/if}
				{/if}
			</svg>
			<p class="tt-labels">
				<span><svg width="12" height="12"><rect class="tt-arrives" data-series={row.trail} width="12" height="12" rx="2" /></svg>{row.reaches}</span>
				<span><svg width="12" height="12"><rect class="tt-tax" width="12" height="12" rx="2" /></svg>{row.tax}</span>
			</p>
		{/each}
	</div>
	{#if cushion}<p class="tt-cushion-row" data-line="cushion-row"><PointWords text={cushion} /></p>{/if}
	<TableFold summary={words.fold} table={words.table} />
</figure>

<style>
	.tt-chart {
		max-width: 46rem;
		margin: 1rem 0 0;
	}
	figcaption {
		font-weight: 700;
		/* Balanced lines, so a title that wraps does not break inside "2026-27". */
		text-wrap: balance;
	}
	p {
		margin: 0;
	}
	.tt-name {
		margin-top: 0.75rem;
		font-size: 0.875rem;
		font-weight: 600;
	}
	.tt-cushion-row {
		margin-top: 0.75rem;
		font-size: 0.875rem;
	}
	.tt-picture > svg {
		display: block;
		width: 100%;
		margin-top: 0.3rem;
	}
	.tt-labels {
		display: flex;
		flex-wrap: wrap;
		gap: 0.1rem 1.5rem;
		margin-top: 0.3rem;
		font-size: 0.875rem;
		font-variant-numeric: tabular-nums;
	}
	.tt-labels span {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
	}
	.tt-labels svg {
		flex: none;
	}
	.tt-arrives[data-series='super'] {
		fill: var(--tt-super);
	}
	.tt-arrives[data-series='offset'] {
		fill: var(--tt-offset);
	}
	/* The tax is drawn in the page's own grey: it belongs to neither trail. */
	.tt-tax {
		fill: var(--tt-muted);
		fill-opacity: 0.35;
	}

	@media print {
		.tt-chart {
			max-width: none;
		}
		/* On a sheet the bars are as wide as they are drawn, not as wide as the page. */
		.tt-picture > svg {
			width: auto;
		}
		/* The two bars are read against each other, so they stay on one sheet. */
		.tt-picture {
			break-inside: avoid;
		}
	}
</style>
