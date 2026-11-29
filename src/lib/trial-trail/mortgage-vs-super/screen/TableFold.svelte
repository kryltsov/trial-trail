<script lang="ts">
	// The "same figures as a table" fold under a chart (the plan, F36): closed until it is opened,
	// and a real table, so the figures a chart draws can be read without the picture. Every word is
	// handed in. It is opened for printing, and put back afterwards.
	import type { TableWords } from './chart-models.js';
	import { openOnPaper } from './paper.js';

	let { summary, table }: { summary: string; table: TableWords } = $props();
</script>

<details class="tt-fold" use:openOnPaper>
	<summary>{summary}</summary>
	<div class="tt-scroll">
		<table>
			<caption>{table.caption}</caption>
			<thead>
				<tr>
					{#each table.columns as column (column)}
						<th scope="col">{column}</th>
					{/each}
				</tr>
			</thead>
			<tbody>
				{#each table.rows as row, r (r)}
					<tr>
						<th scope="row">{row[0]}</th>
						{#each row.slice(1) as cell, c (c)}
							<td>{cell}</td>
						{/each}
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</details>

<style>
	.tt-fold {
		margin-top: 0.25rem;
		font-size: 0.875rem;
	}
	summary {
		min-height: 2.75rem;
		border-radius: 2px;
		font-weight: 600;
		line-height: 2.75rem;
		cursor: pointer;
		transition: background-color var(--tt-ease);
	}
	/* Hover and pressed (step 10 of the simple version): underlined while the pointer is on it (where
	   the pointer hovers), a light fill while pressed. */
	@media (hover: hover) {
		summary:hover {
			text-decoration: underline;
			text-decoration-thickness: 2px;
			text-underline-offset: 2px;
		}
	}
	summary:active {
		background: var(--tt-hover);
	}
	summary:focus-visible {
		outline: 2px solid var(--tt-fg);
		outline-offset: 2px;
	}
	.tt-scroll {
		overflow-x: auto;
	}
	table {
		border-collapse: collapse;
		font-variant-numeric: tabular-nums;
	}
	caption {
		padding-bottom: 0.35rem;
		color: var(--tt-muted);
		text-align: left;
	}
	th,
	td {
		padding: 0.3rem 1rem 0.3rem 0;
		border-bottom: 1px solid var(--tt-line);
		text-align: right;
		vertical-align: top;
	}
	th[scope='row'],
	thead th:first-child {
		text-align: left;
	}
	th {
		font-weight: 600;
	}
	th[scope='row'] {
		font-weight: 400;
	}
</style>
