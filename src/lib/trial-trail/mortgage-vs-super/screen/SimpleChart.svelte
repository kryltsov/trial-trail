<script lang="ts">
	// The simple version's chart (the design log, "The chart"): across,
	// age; up, today's dollars. Solid: the super from the extra amount and the money in the offset,
	// both ending at B. What each trail still owes: the super trail's in dashes, the offset trail's in
	// round dots, so neither hides the other where the two are nearly equal (step 3c). A, B and C are
	// dots with their letters; C sits on the bottom edge, and all three are always drawn last, with
	// nothing over them. Where two overlap, the later keeps its dot and the earlier is a ring around
	// it. Since step 11 (the owner, 2026-11-23) A's dot and ring are the super trail's blue and B's the
	// offset trail's orange; C's stay the text colour, and so do the letters. 60 to 65 is shaded. Plain SVG with no chart package (the plan, F36),
	// drawn with classes and SVG attributes only, never a style attribute, so it draws in the offline
	// file under its security policy.
	//
	// It is read as the old time charts were (retired in step 4): a pointer over it, a finger slid
	// sideways, or the arrow keys, inside a control with the role "slider" whose value is spoken as
	// the hover line. It lays itself out by its own width, not the window's (F43), and at the paper
	// width while the browser prints. Since step 4 it has no table under it: the words under each
	// chart (`description.ts`, drawn by its host) carry every marked figure.
	//
	// With a cushion that is full before B the third trail is drawn too: from a diamond where the
	// cushion is full, what it has built solid and what it still owes in dash-dots, in its own colour,
	// with its goal month as D. The key is then a row for each trail, and the hover line has room for
	// four lines. With no third trail nothing here differs from before.
	//
	// Step 6 of the simple version: the hover line names a mark "This is point ● A." (`PointWords`);
	// the spoken value is the same words with the dot taken out, "This is point A.", as an attribute
	// can hide no part of itself.
	import { layoutSimpleChart, simpleChartWords, simpleReadoutAt, type SimpleChartModel } from './chart-models.js';
	import { inverse, linear, pathThrough } from './chart-scale.js';
	import { dollars } from './format.js';
	import { onPaper, PAPER_WIDTH } from './paper.js';
	import { spoken } from './point.js';
	import PointWords from './PointWords.svelte';

	/**
	 * `example`: an example's place among the examples, counted from 0; null for the visitor's own chart.
	 * `tall`: the height the calculator asks for while its result is held in one column (step 15 of
	 * the simple version, the owner, 2026-11-25), never less than the width's own height; null, and on
	 * paper always, is the width's own height. It is drawn as the SVG's height attribute, as before.
	 */
	let { model, example = null, tall = null }: { model: SimpleChartModel; example?: number | null; tall?: number | null } = $props();

	const MONTHS_IN_YEAR = 12;

	const paper = onPaper();
	let width = $state(0);
	/** How wide the chart is drawn: its own width on a screen, and the paper width on a sheet. */
	const drawn = $derived(paper() ? PAPER_WIDTH : width);
	let read = $state<number | null>(null);
	let picture: SVGSVGElement | undefined = $state();

	const words = $derived(simpleChartWords(model, example));
	const layout = $derived(layoutSimpleChart(model, drawn, paper() ? null : tall));
	const plot = $derived(layout.plot);
	const x = $derived(linear([0, model.months], [plot.left, plot.right]));
	const y = $derived(linear([0, layout.yTicks[layout.yTicks.length - 1]], [plot.bottom, plot.top]));
	/** The two loans first (dashes, then dots over them), so the solid lines are drawn over both. */
	const lines = $derived(
		[...model.series]
			.sort((a, b) => Number(a.pattern === 'solid') - Number(b.pattern === 'solid'))
			.map((series) => ({ ...series, path: pathThrough(series.values.map((value, index) => [x(index + (series.from ?? 0)), y(value)])) }))
	);
	/** The month being read, kept inside the run when the run gets shorter. */
	const at = $derived(read === null ? null : Math.min(read, model.months));

	const within = (index: number) => Math.max(0, Math.min(model.months, index));

	function pointerAt(event: PointerEvent) {
		if (!picture) return;
		const box = picture.getBoundingClientRect();
		read = within(Math.round(inverse([0, model.months], [plot.left, plot.right])(event.clientX - box.left)));
	}

	function pointerLeft(event: PointerEvent) {
		// A mouse that has left is no longer pointing at a month. A finger's last month stays.
		if (event.pointerType === 'mouse') read = null;
	}

	function keyAt(event: KeyboardEvent) {
		const from = at ?? model.months;
		const steps: Record<string, number> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: MONTHS_IN_YEAR, PageDown: -MONTHS_IN_YEAR };
		if (event.key in steps) read = within(from + steps[event.key]);
		else if (event.key === 'Home') read = 0;
		else if (event.key === 'End') read = model.months;
		else if (event.key === 'Escape') read = null;
		else return;
		event.preventDefault();
	}
</script>

<figure class="tt-simple" class:tt-three={words.trails !== undefined} data-chart="simple">
	{#if words.trails}
		<ul class="tt-key">
			{#each words.trails.rows as row (row.trail)}
				<li data-key={row.trail}>
					{#each row.patterns as pattern (pattern)}
						<svg width="24" height="10" aria-hidden="true"><line class="tt-line" data-pattern={pattern} data-trail={row.trail} x1="2" x2="23" y1="5" y2="5" /></svg>
					{/each}
					<span>{row.label}</span>
				</li>
			{/each}
		</ul>
		<p class="tt-key-note">{words.trails.note}</p>
	{:else}
		<ul class="tt-key">
			{#each words.key as entry (entry.id)}
				<li data-key={entry.id}>
					<svg width="24" height="10" aria-hidden="true"><line class="tt-line" data-pattern={entry.pattern} data-trail={entry.trail} x1="2" x2="23" y1="5" y2="5" /></svg>
					{entry.label}
				</li>
			{/each}
		</ul>
	{/if}

	<div class="tt-measure" bind:clientWidth={width}>
		{#if drawn > 0}
			<div
				class="tt-read"
				role="slider"
				tabindex="0"
				aria-label={words.readName}
				aria-orientation="horizontal"
				aria-valuemin={0}
				aria-valuemax={model.months}
				aria-valuenow={at ?? model.months}
				aria-valuetext={spoken(simpleReadoutAt(model, at ?? model.months))}
				onkeydown={keyAt}
				onpointermove={pointerAt}
				onpointerdown={pointerAt}
				onpointerleave={pointerLeft}
			>
				<svg bind:this={picture} width={layout.width} height={layout.height} viewBox="0 0 {layout.width} {layout.height}" aria-hidden="true">
					{#if model.band}
						<rect class="tt-band" data-band x={x(model.band.from)} y={plot.top} width={x(model.band.to) - x(model.band.from)} height={plot.bottom - plot.top} />
					{/if}
					<text class="tt-axis-title" x="0" y="11">{words.yAxis}</text>
					{#each layout.yTicks as tick (tick)}
						<line class="tt-grid" x1={plot.left} x2={plot.right} y1={y(tick)} y2={y(tick)} />
						<text class="tt-tick" x={plot.left - 6} y={y(tick)} dy="0.32em" text-anchor="end">{dollars(tick)}</text>
					{/each}
					{#each layout.xTicks as tick (tick.index)}
						<line class="tt-grid" x1={x(tick.index)} x2={x(tick.index)} y1={plot.bottom} y2={plot.bottom + 4} />
						<text class="tt-tick" x={x(tick.index)} y={plot.bottom + 17} text-anchor="middle">{tick.age}</text>
					{/each}
					<text class="tt-axis-title" x={(plot.left + plot.right) / 2} y={plot.bottom + 34} text-anchor="middle">{words.xAxis}</text>

					{#each lines as line (line.id)}
						<path class="tt-line" data-pattern={line.pattern} data-series={line.id} data-trail={line.trail} d={line.path} />
					{/each}

					<!-- The month being read: the grey line only, no dot on any line (the owner, 2026-11-17).
					     It is drawn before the marks, so nothing is ever drawn over A, B or C. -->
					{#if at !== null}
						<line class="tt-cross tt-screen" data-cross x1={x(at)} x2={x(at)} y1={plot.top} y2={plot.bottom} />
					{/if}

					{#if layout.cushion && words.trails}
						{@const full = layout.cushion}
						<g data-cushion-full>
							<path class="tt-diamond" d="M{full.x},{full.y - 5}L{full.x + 5},{full.y}L{full.x},{full.y + 5}L{full.x - 5},{full.y}Z" />
							<text class="tt-diamond-label" x={full.labelX} y={full.labelY} text-anchor={full.anchor}>{words.trails.full}</text>
						</g>
					{/if}
					{#each layout.letters as mark (mark.letter)}
						<g class="tt-mark" class:tt-mark-beside={layout.cushion !== undefined} data-mark={mark.letter}>
							<circle class={mark.ring === 0 ? 'tt-mark-dot' : 'tt-mark-ring'} cx={mark.dotX} cy={mark.dotY} r={mark.r} />
							<text class="tt-letter" x={mark.x} y={mark.y} text-anchor="middle">{mark.letter}</text>
						</g>
					{/each}
				</svg>
			</div>
		{/if}
	</div>

	<p class="tt-readout tt-screen" data-readout><PointWords text={at === null ? words.hint : simpleReadoutAt(model, at)} /></p>
</figure>

<style>
	.tt-simple {
		max-width: 46rem;
		margin: 0.75rem 0 0;
	}
	p {
		margin: 0.35rem 0 0;
		font-size: 0.875rem;
		line-height: 1.5;
	}
	.tt-key {
		display: flex;
		flex-wrap: wrap;
		gap: 0.15rem 1.25rem;
		margin: 0.5rem 0 0;
		padding: 0;
		list-style: none;
		font-size: 0.875rem;
		line-height: 1.5;
	}
	.tt-key li {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
	}
	/* With three trails a row's label may wrap: its samples stay level with its first line. */
	.tt-key li:has(svg + svg) {
		align-items: flex-start;
	}
	.tt-key li:has(svg + svg) svg {
		flex: none;
		margin-top: 0.4rem;
	}
	.tt-measure {
		/* The chart's height is held before its width is known, so the page does not jump. */
		min-height: 15rem;
		margin-top: 0.5rem;
	}
	.tt-read {
		/* A swipe up or down scrolls the page. A slide sideways reads the chart. */
		touch-action: pan-y;
		cursor: crosshair;
	}
	.tt-read:focus-visible {
		outline: 2px solid var(--tt-fg);
		outline-offset: 2px;
	}
	svg {
		display: block;
		overflow: visible;
	}
	.tt-readout {
		/* Room for three lines, so what is below does not move as a month is read. */
		min-height: 4.5em;
		font-variant-numeric: tabular-nums;
	}
	/* With three trails, room for four. */
	.tt-three .tt-readout {
		min-height: 6em;
	}
	.tt-band {
		fill: var(--tt-line);
		opacity: 0.6;
	}
	.tt-grid {
		stroke: var(--tt-line);
		stroke-width: 1;
	}
	.tt-tick,
	.tt-axis-title {
		fill: var(--tt-muted);
		font-size: 11px;
		font-variant-numeric: tabular-nums;
	}
	.tt-line {
		fill: none;
		stroke-width: 2;
		stroke-linejoin: round;
		stroke-linecap: round;
	}
	.tt-line[data-trail='super'] {
		stroke: var(--tt-super);
	}
	.tt-line[data-trail='offset'] {
		stroke: var(--tt-offset);
	}
	.tt-line[data-trail='cushion'] {
		stroke: var(--tt-cushion);
	}
	/* The super trail's loan: dashes 7 long with gaps of 4. */
	.tt-line[data-pattern='dashes'] {
		stroke-dasharray: 7 4;
		stroke-linecap: butt;
	}
	/* The offset trail's loan: round dots, each as wide as the line, one every 5.5 pixels. A dash of
	   no length with a round end is a round dot. */
	.tt-line[data-pattern='dots'] {
		stroke-width: 2.5;
		stroke-dasharray: 0 5.5;
		stroke-linecap: round;
	}
	/* The cushion trail's loan: a dash and a short dash in turn. */
	.tt-line[data-pattern='dashdots'] {
		stroke-dasharray: 8 3.5 2 3.5;
		stroke-linecap: butt;
	}
	/* Where the cushion is full: a diamond in the trail's colour, its edge and its label's in the page's. */
	.tt-diamond {
		fill: var(--tt-cushion);
		stroke: var(--tt-bg);
		stroke-width: 5;
		stroke-linejoin: round;
		paint-order: stroke;
	}
	.tt-diamond-label {
		fill: var(--tt-fg);
		font-size: 11px;
	}
	.tt-diamond-label,
	.tt-mark-beside .tt-letter {
		stroke: var(--tt-bg);
		stroke-width: 3;
		stroke-linejoin: round;
		paint-order: stroke;
	}
	/* The 2 pixel edge in the page's colour keeps each dot off the lines and the shaded years, so its
	   colour always sits on the background. */
	.tt-mark-dot {
		fill: var(--tt-fg);
		stroke: var(--tt-bg);
		stroke-width: 2;
	}
	/* An earlier mark at the same place as a later one: a ring in its own colour around the later
	   mark's dot. */
	.tt-mark-ring {
		fill: none;
		stroke: var(--tt-fg);
		stroke-width: 1.75;
	}
	/* A in the super trail's colour, B in the offset trail's (step 11), D in the cushion trail's; C keeps
	   the text colour. */
	.tt-mark[data-mark='A'] .tt-mark-dot {
		fill: var(--tt-super);
	}
	.tt-mark[data-mark='A'] .tt-mark-ring {
		stroke: var(--tt-super);
	}
	.tt-mark[data-mark='B'] .tt-mark-dot {
		fill: var(--tt-offset);
	}
	.tt-mark[data-mark='B'] .tt-mark-ring {
		stroke: var(--tt-offset);
	}
	.tt-mark[data-mark='D'] .tt-mark-dot {
		fill: var(--tt-cushion);
	}
	.tt-mark[data-mark='D'] .tt-mark-ring {
		stroke: var(--tt-cushion);
	}
	.tt-letter {
		fill: var(--tt-fg);
		font-size: 12px;
		font-weight: 700;
	}
	.tt-cross {
		stroke: var(--tt-muted);
		stroke-width: 1;
	}

	@media print {
		.tt-simple {
			max-width: none;
		}
		.tt-measure {
			min-height: 0;
		}
		.tt-read {
			outline: none;
		}
		/* Without colour the two trails' lines are nearly the same grey, so on paper the offset
		   trail's lines are drawn thinner, in the key too. Its dots are the exception: a dot is as wide
		   as its line, and at 1.25 they print as specks, so they keep the screen's size. */
		.tt-line[data-trail='offset'] {
			stroke-width: 1.25;
		}
		.tt-line[data-trail='super'] {
			stroke-width: 2.5;
		}
		/* The third trail's, by a width of its own, from the labelled diamond on. */
		.tt-line[data-trail='cushion'] {
			stroke-width: 1.85;
		}
		.tt-line[data-pattern='dots'] {
			stroke-width: 2.5;
		}
	}
</style>
