<script lang="ts">
	// The results, in words and figures. Two parts: `head` is what is still to set, or the chart with
	// the words under it; `more` is what it takes out of pay, with the $1,000 chart, and "About this
	// run". Since step 7 of the simple version both sit in the results column, beside the controls on
	// a wide screen.
	//
	// Since step 4 of the simple version (the owner, 2026-11-19) the run is `runChart`, and the chart
	// is the results: the summary box, the dates, the old charts, the clearing, the break-even return,
	// the range and the year table went in that step.
	//
	// Step 5 of the simple version (2026-11-22): each piece is a snippet, drawn here in `head` and
	// `more` and in the walk, so the walk shows what the calculator shows from the same code. Only the
	// walk passes `hints`: then some words of the lines and of the today's-dollars line carry a
	// teaching hint.
	//
	// Step 13 (the owner, 2026-11-24): the walk draws the whole result in one scroll (`part="walk"`),
	// in the calculator's order, with an explanation box (`note`, the walk's own snippet) just above
	// each part. It was one part a time (`part="one"`, `block`) until then. "Two things the figures do not show." is
	// back under the lines (the owner, 2026-11-22), beside the today's-dollars line and the lawful
	// statement, all visible text.
	//
	// Step 17 (F97 item 3, the owner's rulings of 2026-11-26): "Paying off the super trail's loan", a
	// part of its own after the lawful statement and before the pay part, on screen, on paper and in
	// the walk (with its own box). It is outside the held part, so the hold is as it was.
	import type { Snippet } from 'svelte';
	import type { AsEntered, ChartOutcome, MortgageVsSuperInputs } from '../types.js';
	import { headStartChart, headStartCushion, simpleChart } from './chart-models.js';
	import ChartWords from './ChartWords.svelte';
	import { describeChart } from './description.js';
	import { hintParts, LINES_ON_STEP, type WalkHints, type WalkStep } from './explainer.js';
	import { FACTS } from './facts.js';
	import { NEEDED_FIELDS } from './fields.js';
	import HeadStart from './HeadStart.svelte';
	import HintLine from './HintLine.svelte';
	import { cushionPayingOffWords, payingOffWords, type PayingOffWords } from './paying-off.js';
	import PointWords from './PointWords.svelte';
	import SimpleChart from './SimpleChart.svelte';
	import { LAWFUL_STATEMENT, TEXT } from './text.js';
	import { aboutThisRun, figuresSet, missingName, payChange, problemSentences, stillToSet, type Entry, type Missing } from './view.js';

	let {
		part,
		note,
		entry,
		entered,
		outcome,
		hints = null,
		chartHeight = null,
		onGoTo
	}: {
		part: 'head' | 'more' | 'walk';
		/** With `part="walk"`: the explanation box drawn just above each part, by the part's name. */
		note?: Snippet<[WalkStep]>;
		/** What the visitor has entered. Only the "still to set" card needs it. */
		entry?: Entry;
		entered: AsEntered<MortgageVsSuperInputs>;
		outcome: ChartOutcome;
		/** In the walk only: the teaching hints. The page never passes them. */
		hints?: WalkHints | null;
		/**
		 * Step 15 of the simple version (the owner, 2026-11-25): the height the calculator's results
		 * chart is drawn, while the result is held beside the open drawer in one column, so the held part
		 * fills the window (`heldChartHeight`, `hold.ts`). Only the `head` chart takes it; null is
		 * today's height.
		 */
		chartHeight?: number | null;
		/** Move the focus to a field that is still to set. */
		onGoTo?: (missing: Missing) => void;
	} = $props();

	const words = TEXT.results;
	/** Once the run is done every needed field is set, so the entry is a full set of inputs. */
	const inputs = $derived(entered as MortgageVsSuperInputs);

	const missing = $derived(entry ? stillToSet(entry) : []);
	const refused = $derived(outcome.ok ? [] : problemSentences(outcome.problems, entered, FACTS, entry));
	const described = $derived(outcome.ok ? describeChart(outcome.chart, inputs, 'own') : null);
	const twoThings = $derived(words.twoThings(inputs.superReturn, FACTS));
	/** Paying off the super trail's loan from super (step 17). Null when nothing is followed. */
	const paying = $derived(outcome.ok ? payingOffWords(outcome.chart, inputs) : null);
	/** The same for the cushion trail. Null when the chart does not draw it. */
	const cushionPaying = $derived(outcome.ok ? cushionPayingOffWords(outcome.chart, inputs) : null);
	/** Whether the lines have any of the cushion trail's: the walk gives them a list of their own. */
	const cushionLines = $derived(described?.lines.some((line) => LINES_ON_STEP.cushion.includes(line.id)) ?? false);
	/** The today's-dollars line split at its hint's words, in the walk only. */
	const dollarsParts = $derived(hints && described ? hintParts(described.todaysDollars, [hints.todaysDollars]) : null);
</script>

{#snippet scenarioPart()}
	{#if described}<p class="tt-scenario" data-line="scenario">{described.scenario}</p>{/if}
{/snippet}

<!-- The calculator's own chart takes the held height (step 15); the walk's never does. -->
{#snippet chartPart()}
	{#if outcome.ok}<SimpleChart model={simpleChart(outcome.chart, inputs)} tall={part === 'head' ? chartHeight : null} />{/if}
{/snippet}

{#snippet linesPart(only: keyof typeof LINES_ON_STEP | null)}
	{#if described}<ChartWords lines={described.lines} only={only === null ? null : LINES_ON_STEP[only]} hints={hints?.lines ?? null} />{/if}
{/snippet}

<!-- Step 12 of the simple version (the owner, 2026-11-24): the today's-dollars line straight after
     the point lines, before "Two things the figures do not show.", so on a wide screen it is held
     with the chart and the lines it speaks of. Same words; one place earlier on screen, on paper and
     in the walk. -->
{#snippet dollarsPart()}
	{#if described}<p class="tt-small" data-line="todays-dollars">{#if dollarsParts}<HintLine parts={dollarsParts} />{:else}{described.todaysDollars}{/if}</p>{/if}
{/snippet}

{#snippet statementsPart()}
	{#if described}
		<p class="tt-small" data-line="two-things"><strong>{twoThings.lead}</strong> {twoThings.text}</p>
		<p class="tt-small tt-lawful" data-lawful>{LAWFUL_STATEMENT}</p>
	{/if}
{/snippet}

<!-- Step 17: the part's heading, the start, the list of TTR payments, then how the loan is paid
     off, the other way, the chart note and the today's-dollars line. Drawn for each trail that has the
     part by the same code; the cushion trail's says first what point D is (`point`). -->
{#snippet loanPaidOff(part: PayingOffWords & { point?: string | null })}
	<h3>{part.heading}</h3>
	{#if part.point}<p><PointWords text={part.point} /></p>{/if}
	<p><PointWords text={part.opening} /></p>
	{#if part.payments.length > 0}
		<ul class="tt-payments">
			{#each part.payments as line (line)}
				<li>{line}</li>
			{/each}
		</ul>
	{/if}
	{#each part.after as sentence (sentence)}
		<p><PointWords text={sentence} /></p>
	{/each}
{/snippet}

{#snippet payingOffPart()}
	{#if paying}{@render loanPaidOff(paying)}{/if}
{/snippet}

{#snippet payPart()}
	{#if outcome.ok}
		{@const head = headStartChart(outcome.chart)}
		<h3>{words.pay.heading}</h3>
		{#each payChange(outcome.chart, inputs) as line (line)}
			<p><PointWords text={line} /></p>
		{/each}
		{#if head}<HeadStart chart={head} cushion={headStartCushion(outcome.chart)} />{/if}
	{/if}
{/snippet}

{#snippet aboutPart(about: string[])}
	<h3>{words.about}</h3>
	<ul>
		{#each about as sentence (sentence)}
			<li>{sentence}</li>
		{/each}
	</ul>
{/snippet}

{#if part === 'head'}
	<section class="tt-results" aria-labelledby="tt-results-heading">
		<h2 id="tt-results-heading" tabindex="-1">{words.heading}</h2>

		{#if outcome.ok && described}
			<!-- Step 12 of the simple version: the part a wide screen holds in view beside the open drawer:
			     the chart, then its lines with the today's-dollars line (`data-held`), in the room it is
			     held in (`data-hold`); the chart has a room of its own for a window too short for the
			     lines. Each line is drawn once, in reading and printing order; the calculator's styles
			     decide what is held. "Two things the figures do not show." and the lawful statement come
			     next, at the start of `more` (the owner, 2026-11-24), so the held part lets go where the
			     drawer ends and they start below it; their order and words are as before. -->
			<div class="tt-block" data-block="chart">
				{@render scenarioPart()}
				<div data-hold>
					<div data-held>
						<div data-chart-room>
							{@render chartPart()}
						</div>
						<div data-hold-lines>
							{@render linesPart(null)}
							{@render dollarsPart()}
						</div>
					</div>
				</div>
			</div>
		{:else}
			<div class="tt-card" data-block="to-set">
				{#if entry && missing.length > 0}
					<!-- Step 8b of the simple version: beside the open drawer on a wide screen, one line in
					     place of the count and the list (the calculator's styles choose which shows). -->
					<p class="tt-set-beside tt-screen" data-line="set-beside">{words.setCountBeside(figuresSet(entry), NEEDED_FIELDS.length)}</p>
					<div data-set-list>
						<p>{words.setCount(figuresSet(entry), NEEDED_FIELDS.length)}</p>
						<p class="tt-list-head">{words.stillToSet}</p>
						<ul class="tt-missing">
							{#each missing as item (item)}
								<li><button type="button" onclick={() => onGoTo?.(item)}>{missingName(item, entry)}</button></li>
							{/each}
						</ul>
					</div>
				{/if}
				{#if refused.length > 0}
					<p class="tt-list-head">{words.outside}</p>
					<ul class="tt-refused">
						{#each refused as sentence (sentence)}
							<li>{sentence}</li>
						{/each}
					</ul>
				{/if}
			</div>
		{/if}
	</section>
{:else if part === 'more' && outcome.ok}
	{@const about = aboutThisRun(outcome.flags, outcome.chart, FACTS)}
	<!-- A plain box, not a second region (step 12): "Results" is the region of the heading above. -->
	<div class="tt-results tt-more">
		{@render statementsPart()}
		{#if paying}
			<div class="tt-block" data-block="paying-off">
				{@render payingOffPart()}
			</div>
		{/if}
		{#if cushionPaying}
			<div class="tt-block" data-block="paying-off-cushion">
				{@render loanPaidOff(cushionPaying)}
			</div>
		{/if}
		<div class="tt-block" data-block="pay">
			{@render payPart()}
		</div>
		{#if about.length > 0}
			<div class="tt-block" data-block="about">
				{@render aboutPart(about)}
			</div>
		{/if}
	</div>
{:else if part === 'walk' && outcome.ok}
	{@const about = aboutThisRun(outcome.flags, outcome.chart, FACTS)}
	<!-- The walk (step 13): the whole result, in the calculator's order, each piece drawn by the same
	     snippet the page uses, with its box just above it. The lines are lists here, A and B, the
	     cushion trail's where the run has any, then At B and C, so a box can sit above each; each line
	     is still drawn once. The cushion trail's own box is drawn only with the trail (`walkBoxes`). No part is held:
	     the held part's wrappers are the calculator's alone. The rules above pay and "About this run"
	     are the calculator's; the one above the scenario is left to the tab row's own rule. -->
	<div class="tt-walk-result" data-walk-result>
		{@render note?.('scenario')}
		{@render scenarioPart()}
		{@render note?.('chart')}
		{@render chartPart()}
		{@render note?.('marks')}
		{@render linesPart('marks')}
		{#if cushionLines}
			{@render note?.('cushion')}
			{@render linesPart('cushion')}
		{/if}
		{@render note?.('later')}
		{@render linesPart('later')}
		{@render note?.('statements')}
		{@render dollarsPart()}
		{@render statementsPart()}
		{#if paying}
			<div class="tt-block" data-block="paying-off">
				{@render note?.('payingOff')}
				{@render payingOffPart()}
			</div>
		{/if}
		{#if cushionPaying}
			<div class="tt-block" data-block="paying-off-cushion">
				{@render note?.('payingOffCushion')}
				{@render loanPaidOff(cushionPaying)}
			</div>
		{/if}
		<div class="tt-block" data-block="pay">
			{@render note?.('pay')}
			{@render payPart()}
		</div>
		{#if about.length > 0}
			<div class="tt-block" data-block="about">
				{@render note?.('about')}
				{@render aboutPart(about)}
			</div>
		{/if}
	</div>
{/if}

<style>
	h2 {
		margin: 0;
		font-size: 1.25rem;
		font-weight: 700;
	}
	h2:focus-visible {
		outline: 2px solid var(--tt-fg);
		outline-offset: 4px;
	}
	h3 {
		margin: 0 0 0.5rem;
		font-size: 1rem;
		font-weight: 700;
	}
	p {
		margin: 0.5rem 0 0;
	}
	.tt-card {
		margin-top: 0.75rem;
		padding: 1rem;
		border: 1px solid var(--tt-fg);
		border-radius: 0.5rem;
		background: var(--tt-bg);
	}
	.tt-card > :first-child,
	[data-set-list] > :first-child {
		margin-top: 0;
	}
	/* The one line beside the open drawer (step 8b): shown only by the calculator's wide-screen rule. */
	.tt-set-beside {
		display: none;
	}
	.tt-block {
		margin-top: 1.5rem;
		padding-top: 1rem;
		border-top: 1px solid var(--tt-line);
	}
	.tt-small {
		color: var(--tt-fg);
		font-size: 0.875rem;
		line-height: 1.5;
	}
	.tt-lawful {
		padding-top: 0.5rem;
		border-top: 1px solid var(--tt-line);
	}
	/* The TTR payments, their figures in even columns (step 17). */
	.tt-payments {
		font-variant-numeric: tabular-nums;
	}
	.tt-list-head {
		font-weight: 600;
	}
	/* The tool sets its own bullets, so no host's base styles can take them away (the plan, F55). */
	ul {
		margin: 0.25rem 0 0;
		padding-left: 1.25rem;
		list-style: disc;
	}
	li {
		margin-top: 0.35rem;
	}
	.tt-missing li {
		margin-top: 0;
	}
	.tt-missing button {
		/* 44 pixels: each line is a target for a finger. */
		min-height: 2.75rem;
		padding: 0;
		border: 0;
		background: none;
		color: var(--tt-fg);
		font: inherit;
		text-align: left;
		text-decoration: underline;
		text-underline-offset: 2px;
		cursor: pointer;
		border-radius: 2px;
		transition:
			background-color var(--tt-ease),
			box-shadow var(--tt-ease);
	}
	/* As the calculator's link-like buttons (step 10): a heavier line on hover (where the pointer
	   hovers), a light fill while pressed. */
	@media (hover: hover) {
		.tt-missing button:hover {
			text-decoration-thickness: 2px;
		}
	}
	.tt-missing button:active {
		background: var(--tt-hover);
		box-shadow: 0 0 0 3px var(--tt-hover);
	}
	.tt-missing button:focus-visible {
		outline: 2px solid var(--tt-fg);
		outline-offset: 2px;
	}
	.tt-scenario {
		font-weight: 600;
	}
	/* The walk's result: its first box sits at the top of the scroll. */
	.tt-walk-result > :first-child {
		margin-top: 0;
	}
</style>
