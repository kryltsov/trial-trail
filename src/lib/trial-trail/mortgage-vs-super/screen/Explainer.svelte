<script lang="ts">
	// The walk through the results (step 5 of the simple version, 2026-11-22): a drawer on the
	// introduction, opened from under the example charts, that shows the results the calculator
	// gives for each example. Rebuilt on the old walk's drawer: bits-ui's dialog keeps
	// the focus inside and closes on Escape, and its tabs move by the arrow keys. It sets no style
	// attribute and needs no positioning script, so it runs in the offline file.
	//
	// Step 13 (the owner, 2026-11-23 and 24): no steps. A tab for each of the examples
	// (`EXAMPLES`), and each tab shows that example's whole result in one scroll, exactly as the
	// calculator shows it, drawn with the calculator's own code (`Results.svelte`, `part="walk"`), with
	// the walk's teaching hints on some of its words. Each old step's title and description is a box
	// just above the part it explains (`note`, the chosen example's own, `walkBoxes`), filled and with no border. Back, Next and the step
	// count went. The reader can
	// change nothing: there is no field in it.
	//
	// Step 20 (the owner, 2026-11-28): "How this calculator works" left the results and ends the
	// Example 1 tab, under its own box ("The sums, step by step"): the example it carries through is
	// that tab's. The other tabs end with one line that says so.
	//
	// The title, "Close" and the tabs stay at the top; only the result under them scrolls, on every
	// width. It opens at the top of the tab it was left on, and a newly chosen tab starts at its top.
	//
	// It is not on paper: the drawer is `tt-screen`, and it closes as printing starts and as the
	// visitor moves between the page's two views. Its content is marked `data-walk`, because it holds a
	// copy of statements the page must print, for a fixed example; the page's own copies stay where
	// they are. Step 12's held result is the calculator's alone: nothing in the walk is held.
	import { Dialog, Tabs } from 'bits-ui';
	import { tick } from 'svelte';
	import { exampleRuns, type ExampleRun } from './example-charts.js';
	import { walkBoxes, walkHints, type WalkBox, type WalkHints, type WalkStep } from './explainer.js';
	import HowItWorks from './HowItWorks.svelte';
	import { onPaper } from './paper.js';
	import PointWords from './PointWords.svelte';
	import Results from './Results.svelte';
	import { TEXT } from './text.js';
	import { onViewSwitch } from './two-views.js';

	let {
		portalTo
	}: {
		/** The tool's outer element, so the drawer carries the tool's own colours. */
		portalTo: HTMLElement | undefined;
	} = $props();

	const words = TEXT.walk;

	let open = $state(false);
	/** The selected tab: the example's place among them, counted from 0, as a string. It is kept while the page is open, so the walk opens again on the tab it was left on. */
	let example = $state('0');
	let body: HTMLElement | undefined = $state();

	// The examples' runs, the same the charts above draw from, and each one's boxes and hints.
	let runs = $state.raw<{ run: ExampleRun; boxes: Partial<Record<WalkStep, WalkBox>>; hints: WalkHints | null }[] | null>(null);
	function opening(now: boolean) {
		if (!now) return;
		runs ??= exampleRuns().map((run) => ({ run, boxes: walkBoxes(run.outcome.chart), hints: walkHints(run.outcome.chart) }));
	}

	/** Switch to another example, at the top of its result. The focus stays on the tab. */
	async function switchTo(value: string) {
		example = value;
		await tick();
		if (body) body.scrollTop = 0;
	}

	// A drawer left open is closed for printing: it is not on paper, and it would cover the page.
	const paper = onPaper();
	$effect(() => {
		if (paper()) open = false;
	});
	// And as the visitor moves between the page's two views, by Back or Forward: it belongs to the
	// view it was opened from.
	const switches = onViewSwitch();
	$effect(() => {
		if (switches() > 0) open = false;
	});
</script>

<!-- A box: the title and words of the part just below it, for the chosen example. -->
{#snippet note(step: WalkStep)}
	{@const box = runs?.[Number(example)].boxes[step]}
	{#if box}
		<div class="tt-walk-note" role="note" data-note={step}>
			<p class="tt-walk-note-title"><PointWords text={box.title} /></p>
			{#each box.description as paragraph (paragraph)}<p class="tt-walk-note-text"><PointWords text={paragraph} /></p>{/each}
		</div>
	{/if}
{/snippet}

<div class="tt-explainer-start tt-screen" data-block="explainer-start">
	<p class="tt-explainer-line">{words.line}</p>
	<Dialog.Root bind:open onOpenChange={opening}>
		<!-- Its own look since step 10 (the owner, 2026-11-23): a soft, rounded button with a small trail
		     mark before its words (three stops on a dotted path, drawn, hidden from a screen reader), so it
		     is not taken for the "Before you start" box or for the dark "Start with your own figures". -->
		<Dialog.Trigger class="tt-explainer-open"
			><svg class="tt-explainer-mark" viewBox="0 0 28 12" aria-hidden="true" focusable="false"
				><path d="M4 6h20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-dasharray="2 2.5" /><circle cx="4" cy="6" r="2.5" fill="currentColor" /><circle
					cx="14"
					cy="6"
					r="2.5"
					fill="currentColor"
				/><circle cx="24" cy="6" r="2.5" fill="currentColor" /></svg
			>{words.button}</Dialog.Trigger
		>
		<Dialog.Portal to={portalTo}>
			<Dialog.Overlay class="tt-drawer-overlay tt-screen" />
			<Dialog.Content class="tt-drawer tt-explainer tt-screen" data-walk data-which={example}>
				<Tabs.Root class="tt-explainer-tabs" value={example} onValueChange={switchTo}>
					<div class="tt-drawer-top" data-tabs="true">
						<div class="tt-drawer-head">
							<Dialog.Title class="tt-drawer-title">{words.button}</Dialog.Title>
							<Dialog.Close class="tt-drawer-close">{TEXT.common.close}</Dialog.Close>
						</div>
						{#if runs}
							<Tabs.List class="tt-explainer-tablist" aria-label={words.tabs}>
								{#each runs as _, n (n)}
									<Tabs.Trigger class="tt-explainer-tab" value={String(n)}>{words.tab(n + 1)}</Tabs.Trigger>
								{/each}
							</Tabs.List>
						{/if}
					</div>

					<div class="tt-drawer-body" bind:this={body}>
						{#if runs}
							{#each runs as entry, n (n)}
								<Tabs.Content class="tt-explainer-panel" value={String(n)} data-panel={n + 1}>
									{#if String(n) === example}
										<Results part="walk" {note} entered={entry.run.inputs} outcome={entry.run.outcome} hints={entry.hints} />
										<!-- Step 20 (the owner, 2026-11-28): the sums, shown once, at the end of Example 1, whose
										     figures they carry through; the other tabs end with a line that says so. -->
										{#if n === 0}
											<div class="tt-walk-how" data-block="how-walk">
												<div class="tt-walk-note" role="note" data-note="how">
													<p class="tt-walk-note-title">{words.how.title}</p>
													{#each words.how.description as paragraph (paragraph)}<p class="tt-walk-note-text">{paragraph}</p>{/each}
												</div>
												<HowItWorks place="walk" />
											</div>
										{:else}
											<div class="tt-walk-how">
												<p class="tt-walk-how-pointer" data-line="how-pointer">{words.howPointer}</p>
											</div>
										{/if}
									{/if}
								</Tabs.Content>
							{/each}
						{/if}
					</div>
				</Tabs.Root>
			</Dialog.Content>
		</Dialog.Portal>
	</Dialog.Root>
</div>

<style>
	/* The drawer is moved to the tool's outer element, so its rules are written for a class. It uses
	   the hint drawers' classes (`Drawer.svelte`) and adds `tt-explainer` for what differs: it is
	   wider, it fills a phone's screen, and it has tabs at the top. */
	.tt-explainer-start {
		margin-top: 1.25rem;
	}
	.tt-explainer-line {
		margin: 0;
	}
	/* The way into the walk (step 10 of the simple version, the owner, 2026-11-23): a soft button, filled
	   a shade off the page and rounded at the ends, with no outline, so it reads as a way to look
	   around and not as the boxed "Before you start" or the dark way in. Hovered it darkens a shade;
	   pressed, a shade more, and it moves down a pixel (not when the visitor asks for less motion).
	   Since step 16 (the owner, 2026-11-25) it is centred in the text column, at its own width; the
	   line above it stays at the column's left. */
	:global(.tt-explainer-open) {
		display: flex;
		align-items: center;
		gap: 0.6rem;
		width: fit-content;
		max-width: 100%;
		min-height: 2.75rem;
		margin: 0.5rem auto 0;
		padding: 0.5rem 1.15rem 0.5rem 0.95rem;
		border: 0;
		border-radius: 999px;
		background: color-mix(in oklab, var(--tt-fg) 9%, var(--tt-bg));
		color: var(--tt-fg);
		font: inherit;
		font-weight: 600;
		text-align: left;
		cursor: pointer;
		transition: background-color var(--tt-ease);
	}
	/* Hover only where there is a pointer that hovers (step 10): on a touch screen a tap would leave it behind. */
	@media (hover: hover) {
		:global(.tt-explainer-open:hover) {
			background: color-mix(in oklab, var(--tt-fg) 15%, var(--tt-bg));
		}
	}
	:global(.tt-explainer-open:active) {
		background: color-mix(in oklab, var(--tt-fg) 21%, var(--tt-bg));
		transform: translateY(var(--tt-nudge));
	}
	:global(.tt-explainer-mark) {
		flex: none;
		width: 1.75rem;
		height: 0.75rem;
	}
	:global(.tt-explainer-open:focus-visible) {
		outline: 2px solid var(--tt-fg);
		outline-offset: 2px;
	}

	/* A phone: the whole screen. */
	:global(.tt-drawer.tt-explainer) {
		top: 0;
		max-height: none;
		border-radius: 0;
	}
	/* Wider than the hint drawers: room for a chart at its own widest, 46rem, and the padding. */
	@media (min-width: 640px) {
		:global(.tt-drawer.tt-explainer) {
			width: min(48rem, 100vw);
		}
	}
	/* The tabs' root holds the top and the body, and leaves the drawer's column as it is: the top stays,
	   the body scrolls (step 13: on every width; on a phone it was one scroll from step 11, while a
	   step's description sat in the top). */
	:global(.tt-explainer-tabs) {
		display: contents;
	}
	/* The tabs sit on the top's bottom rule: the selected one has a heavier rule under it. */
	:global(.tt-explainer .tt-drawer-top[data-tabs='true']) {
		padding-bottom: 0;
	}
	:global(.tt-explainer-tablist) {
		display: flex;
		gap: 0.25rem;
		margin-top: 0.75rem;
	}
	/* Five tabs share a phone's width: each label on two lines under 480px, on one from there. */
	:global(.tt-explainer-tab) {
		flex: 1 1 0;
		min-width: 0;
		min-height: 2.75rem;
		margin-bottom: -1px;
		padding: 0.4rem 0.25rem;
		border: 0;
		border-bottom: 3px solid transparent;
		background: transparent;
		color: var(--tt-muted);
		font: inherit;
		font-size: 0.9375rem;
		line-height: 1.3;
		white-space: nowrap;
		cursor: pointer;
		transition:
			color var(--tt-ease),
			background-color var(--tt-ease),
			border-color var(--tt-ease);
	}
	/* The label's one space made wider than any tab, so it always breaks there: "Example" over its number. */
	@media (max-width: 479.98px) {
		:global(.tt-explainer-tab) {
			padding-inline: 0;
			font-size: 0.8125rem;
			white-space: normal;
			word-spacing: 100vw;
		}
	}
	/* Hovered (where the pointer hovers), a tab takes the body colour and a light rule under it, and
	   the chosen tab keeps its heavier rule; pressed, a light fill (step 10). */
	@media (hover: hover) {
		:global(.tt-explainer-tab:hover) {
			border-bottom-color: var(--tt-line);
			color: var(--tt-fg);
		}
		:global(.tt-explainer-tab[data-state='active']:hover) {
			border-bottom-color: var(--tt-fg);
		}
	}
	:global(.tt-explainer-tab:active) {
		background: var(--tt-hover);
	}
	@media (min-width: 640px) {
		:global(.tt-explainer-tab) {
			flex: 0 1 auto;
			padding: 0.4rem 0.6rem;
			text-align: left;
		}
	}
	:global(.tt-explainer-tab[data-state='active']) {
		border-bottom-color: var(--tt-fg);
		color: var(--tt-fg);
		font-weight: 700;
	}
	:global(.tt-explainer-tab:focus-visible),
	:global(.tt-explainer-panel:focus-visible) {
		outline: 2px solid var(--tt-fg);
		outline-offset: 2px;
	}
	/* An explanation box (step 13, the owner, 2026-11-24): filled, rounded, with no border, no rule
	   and no shadow. The fill is `--tt-note`, a
	   warm sand mixed into the page colour (#f6f1e8 on white), so it holds in light and dark and
	   is neither trail's colour. Further from the part above than from the part it explains. */
	:global(.tt-walk-note) {
		margin: 1.25rem 0 0.75rem;
		padding: 0.85rem 1rem;
		border: 0;
		border-radius: 12px;
		background: var(--tt-note);
		color: var(--tt-fg);
		font-size: 0.875rem;
		line-height: 1.5;
	}
	:global(.tt-walk-note-title) {
		margin: 0;
		font-size: 0.9375rem;
		font-weight: 700;
	}
	:global(.tt-walk-note-text) {
		margin: 0.4rem 0 0;
	}
	/* B's dot on the box's fill: one step deeper (`--tt-offset-on-note`), so it keeps 3:1 against it
	   (the owner, 2026-11-24). A's blue and C's text colour pass as they are. Written heavier than
	   `PointWords.svelte`'s own rule, so it wins whatever the order. */
	:global(.tt-explainer .tt-walk-note[data-note] .tt-point[data-point='B'] .tt-point-dot) {
		color: var(--tt-offset-on-note, #d95926);
	}
	/* The end of each tab (step 20, the owner, 2026-11-28): after the same rule and room as the walk's
	   other parts (`Results.svelte`'s `.tt-block`), Example 1's box and "How this calculator works", the
	   box 0.75rem above its heading as every box sits above its part; the other tabs, one line that
	   points to it, small and in the muted colour (4.73:1 in light, 7.63:1 in dark, measured in step 8),
	   so it reads as a note on the walk and not as a part of the results. */
	:global(.tt-walk-how) {
		margin-top: 1.5rem;
		padding-top: 1rem;
		border-top: 1px solid var(--tt-line);
	}
	:global(.tt-walk-how-pointer) {
		margin: 0;
		color: var(--tt-muted);
		font-size: 0.875rem;
		line-height: 1.5;
	}
	/* The scroll starts a little below the tabs' rule, as the old walk had it. */
	:global(.tt-explainer .tt-walk-result) {
		margin-top: 1rem;
	}
</style>
