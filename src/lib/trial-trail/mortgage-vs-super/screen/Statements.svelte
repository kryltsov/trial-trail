<script lang="ts">
	// What ASIC Instrument 2022/603, section 7(1)(f), asks a calculator to show "in the ordinary
	// course of its use": the effect of each significant limitation, the assumptions, and the rules
	// with their dates. Nothing here is behind a click.
	import { RULES_2026_27 } from '../../rules/2026-27.js';
	import { FACTS } from './facts.js';
	import PointWords from './PointWords.svelte';
	import { TEXT } from './text.js';
	import { assumptionRows, ruleRows, type Entry } from './view.js';

	let { entry }: { entry: Entry } = $props();

	const words = TEXT.statements;
	const groups = words.limits.groups(FACTS);
	const sums = words.assumptions.sums(FACTS);
	const rules = ruleRows(RULES_2026_27, FACTS);
	const figures = $derived(assumptionRows(entry));
</script>

<section class="tt-statements" aria-labelledby="tt-limits-heading" data-block="limits">
	<h2 id="tt-limits-heading">{words.limits.heading}</h2>
	{#each groups as group (group.heading)}
		<h3>{group.heading}</h3>
		<ul>
			{#each group.items as item (item.id)}
				<li data-limit={item.id}><strong>{item.title}</strong> <PointWords text={item.text} /></li>
			{/each}
		</ul>
	{/each}
</section>

<section class="tt-statements" aria-labelledby="tt-assumptions-heading" data-block="assumptions">
	<h2 id="tt-assumptions-heading">{words.assumptions.heading}</h2>
	<p>
		{#each words.assumptions.intro as part (part.text)}
			{#if part.lead}<strong>{part.lead}</strong>{/if}
			{part.text}{' '}
		{/each}
	</p>
	<div class="tt-scroll">
		<table>
			<thead>
				<tr>
					{#each words.assumptions.columns as column (column)}
						<th scope="col">{column}</th>
					{/each}
				</tr>
			</thead>
			<tbody>
				{#each figures as row (row.name)}
					<tr>
						<th scope="row">{row.name}</th>
						<td class="tt-number">{row.value}</td>
						<td>{row.kind}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>

	<h3>{words.assumptions.sumsHeading}</h3>
	<ul>
		{#each sums as sentence (sentence)}
			<li><PointWords text={sentence} /> <span class="tt-kind">{words.assumptions.classes.modelling}</span></li>
		{/each}
	</ul>
</section>

<section class="tt-statements" aria-labelledby="tt-rules-heading" data-block="rules">
	<h2 id="tt-rules-heading">{words.rules.heading}</h2>
	<!-- Step 20 of the simple version (the owner, 2026-11-28): the date the rules were checked in bold,
	     on screen and on paper. It is the line that stays on the results now that "How this calculator
	     works", which ended with it, is in the walk. Same words as before. -->
	<p>{words.rules.lead} <strong>{words.rules.checked(FACTS)}</strong></p>
	<div class="tt-scroll">
		<table>
			<thead>
				<tr>
					{#each words.rules.columns as column (column)}
						<th scope="col">{column}</th>
					{/each}
				</tr>
			</thead>
			<tbody>
				{#each rules as rule (rule.key)}
					<tr data-rule={rule.key}>
						<th scope="row">{rule.name}</th>
						<td>{rule.value}</td>
						<td>{rule.source}</td>
						<td class="tt-nowrap">{rule.checked}</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</section>

<style>
	.tt-statements {
		margin-top: 2.5rem;
		padding-top: 1.5rem;
		border-top: 2px solid var(--tt-fg);
	}
	h2 {
		margin: 0;
		font-size: 1.25rem;
		font-weight: 700;
	}
	h3 {
		margin: 1.25rem 0 0.25rem;
		font-size: 1rem;
		font-weight: 700;
	}
	p {
		margin: 0.5rem 0 0;
	}
	/* The tool sets its own bullets, so no host's base styles can take them away (the plan, F55). */
	ul {
		margin: 0.25rem 0 0;
		padding-left: 1.25rem;
		list-style: disc;
	}
	li {
		margin-top: 0.5rem;
	}
	.tt-kind {
		display: inline-block;
		padding: 0 0.4rem;
		border: 1px solid var(--tt-line);
		border-radius: 0.25rem;
		color: var(--tt-muted);
		font-size: 0.75rem;
		white-space: nowrap;
	}
	.tt-scroll {
		margin-top: 0.75rem;
		overflow-x: auto;
	}
	table {
		width: 100%;
		border-collapse: collapse;
		font-size: 0.875rem;
	}
	th,
	td {
		padding: 0.45rem 0.5rem;
		border-bottom: 1px solid var(--tt-line);
		text-align: left;
		vertical-align: top;
	}
	th {
		font-weight: 600;
	}
	.tt-number {
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	.tt-nowrap {
		white-space: nowrap;
	}
</style>
