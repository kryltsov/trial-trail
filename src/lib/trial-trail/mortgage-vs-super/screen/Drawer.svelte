<script lang="ts">
	// The drawer behind "About this figure": what the field is, where to find it, and for an
	// assumption the figures the visitor can use. Built on bits-ui's dialog: a sheet from the bottom
	// of a narrow window, a panel from the right of a wide one. It is the one part of the tool that
	// follows the window's width, because it covers the window.
	import { Dialog } from 'bits-ui';
	import { FACTS } from './facts.js';
	import { show, type FieldSpec } from './fields.js';
	import { onPaper } from './paper.js';
	import { TEXT, type FieldWords } from './text.js';
	import { onViewSwitch } from './two-views.js';

	let {
		spec,
		label,
		words: ownWords,
		current,
		currentShown = null,
		portalTo,
		onPick
	}: {
		spec: FieldSpec;
		label: string;
		/** The field's words, when they are not `TEXT.fields[spec.id]`: the take-home field's salary form. */
		words?: FieldWords;
		current: number | null;
		/** The figure as the field shows it, for a field that holds no one number: the month of birth (step 5k). */
		currentShown?: string | null;
		/** The tool's outer element, so the drawer carries the tool's own colours. */
		portalTo: HTMLElement | undefined;
		onPick: (value: number) => void;
	} = $props();

	const words = $derived(ownWords ?? TEXT.fields[spec.id]);
	const paragraphs = $derived(words.drawer(FACTS));
	const source = $derived(words.source?.(FACTS));
	// The figure the field holds, as the field shows it, in the drawer's top part (the plan, F61
	// item 13).
	const shownNow = $derived(currentShown ?? (current === null ? null : show(current, spec)));
	const yourFigure = $derived(shownNow === null ? TEXT.common.yourFigureNotSet : TEXT.common.yourFigure(shownNow));

	let open = $state(false);

	// A drawer left open is closed for printing: it is not on paper, and it would cover the page.
	const paper = onPaper();
	$effect(() => {
		if (paper()) open = false;
	});
	// And as the visitor moves between the page's two views, by Back or Forward (step 5n): it belongs
	// to the view it was opened from.
	const switches = onViewSwitch();
	$effect(() => {
		if (switches() > 0) open = false;
	});

	function pick(value: number) {
		onPick(value);
		open = false;
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Trigger class="tt-about" aria-label={TEXT.common.aboutFor(label)}>{TEXT.common.about}</Dialog.Trigger>
	<Dialog.Portal to={portalTo}>
		<Dialog.Overlay class="tt-drawer-overlay tt-screen" />
		<Dialog.Content class="tt-drawer tt-screen" data-drawer={spec.id}>
			<!-- The top part stays in place while the rest scrolls: which field, and its figure. -->
			<div class="tt-drawer-top" data-drawer-top>
				<div class="tt-drawer-head">
					<Dialog.Title class="tt-drawer-title">{label}</Dialog.Title>
					<Dialog.Close class="tt-drawer-close">{TEXT.common.close}</Dialog.Close>
				</div>
				<p class="tt-drawer-figure" data-your-figure>{yourFigure}</p>
			</div>

			<div class="tt-drawer-body">
				<p class="tt-drawer-hint" data-drawer-hint>{words.hint}</p>
				<Dialog.Description class="tt-drawer-text">
					{#if paragraphs[0].lead}<strong>{paragraphs[0].lead}</strong>{/if}
					{paragraphs[0].text}
				</Dialog.Description>
				{#each paragraphs.slice(1) as paragraph (paragraph.text)}
					<p class="tt-drawer-text">
						{#if paragraph.lead}<strong>{paragraph.lead}</strong>{/if}
						{paragraph.text}
					</p>
				{/each}
				{#if source}<p class="tt-drawer-source">{source}</p>{/if}

				{#if spec.presets}
					<p class="tt-drawer-sub">{TEXT.common.aboveButtons}</p>
					<ul class="tt-presets">
						{#each spec.presets as preset (preset.name)}
							<li>
								<button type="button" class="tt-preset" aria-pressed={current === preset.value} onclick={() => pick(preset.value)}>
									<span>{TEXT.common.use[preset.name]}</span>
									<span class="tt-preset-value">{show(preset.value, spec)}</span>
								</button>
								<p class="tt-preset-how"><strong>{TEXT.common.howWorkedOut}</strong> {words.buttons?.[preset.name]?.(FACTS)}</p>
							</li>
						{/each}
					</ul>
				{:else}
					<p class="tt-drawer-sub">{TEXT.common.ownFigureFoot}</p>
				{/if}
			</div>
		</Dialog.Content>
	</Dialog.Portal>
</Dialog.Root>

<style>
	/* The parts are bits-ui elements, and the drawer is moved to the tool's outer element, so every
	   rule here is written for a class and not scoped to this component. */
	:global(.tt-about) {
		flex: none;
		min-height: 2.75rem;
		padding: 0 0.25rem;
		border: 0;
		background: none;
		color: var(--tt-fg);
		font: inherit;
		font-size: 0.8125rem;
		text-decoration: underline;
		text-underline-offset: 2px;
		white-space: nowrap;
		cursor: pointer;
		border-radius: 2px;
		transition:
			background-color var(--tt-ease),
			box-shadow var(--tt-ease);
	}
	/* Hover and pressed (step 10 of the simple version, the owner, 2026-11-23): a link-like button
	   takes a heavier line, then a light fill; a button with an outline takes a light fill, then a
	   darker one, and moves down a pixel (not when the visitor asks for less motion). Hover only where
	   the pointer hovers: on a touch screen a tap would leave it behind. */
	@media (hover: hover) {
		:global(.tt-about:hover) {
			text-decoration-thickness: 2px;
		}
		:global(.tt-drawer-close:hover),
		:global(.tt-preset:hover) {
			background: var(--tt-hover);
		}
		:global(.tt-preset[aria-pressed='true']:hover) {
			background: var(--tt-fill-hover);
		}
	}
	:global(.tt-about:active) {
		background: var(--tt-hover);
		box-shadow: 0 0 0 3px var(--tt-hover);
	}
	:global(.tt-drawer-close:active),
	:global(.tt-preset:active) {
		background: var(--tt-press);
		transform: translateY(var(--tt-nudge));
	}
	:global(.tt-preset[aria-pressed='true']:active) {
		background: var(--tt-fill-press);
	}
	:global(.tt-about:focus-visible),
	:global(.tt-drawer-close:focus-visible),
	:global(.tt-preset:focus-visible) {
		outline: 2px solid var(--tt-fg);
		outline-offset: 2px;
	}
	:global(.tt-drawer-overlay) {
		position: fixed;
		inset: 0;
		z-index: 60;
		background: rgb(0 0 0 / 0.45);
	}
	/* A column: the top part keeps its height, and only the body under it scrolls. */
	:global(.tt-drawer) {
		position: fixed;
		z-index: 61;
		left: 0;
		right: 0;
		bottom: 0;
		display: flex;
		flex-direction: column;
		max-height: 85vh;
		overflow: hidden;
		padding: 0;
		border-top: 1px solid var(--tt-line);
		border-radius: 0.75rem 0.75rem 0 0;
		background: var(--tt-bg);
		color: var(--tt-fg);
		font-size: 0.9375rem;
		line-height: 1.5;
		box-shadow: 0 -8px 24px rgb(0 0 0 / 0.2);
	}
	@media (min-width: 640px) {
		:global(.tt-drawer) {
			left: auto;
			top: 0;
			width: 28rem;
			max-height: none;
			border-top: 0;
			border-left: 1px solid var(--tt-line);
			border-radius: 0;
		}
	}
	:global(.tt-drawer-top) {
		flex: none;
		padding: 1rem 1rem 0.75rem;
		border-bottom: 1px solid var(--tt-line);
	}
	:global(.tt-drawer-body) {
		flex: 1 1 auto;
		min-height: 0;
		overflow-y: auto;
		overscroll-behavior: contain;
		padding: 0 1rem 1.5rem;
	}
	:global(.tt-drawer-head) {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 1rem;
	}
	:global(.tt-drawer-title) {
		margin: 0;
		font-size: 1.375rem;
		font-weight: 700;
		line-height: 1.25;
	}
	:global(.tt-drawer-figure) {
		margin: 0.35rem 0 0;
		font-size: 1rem;
		font-weight: 600;
		font-variant-numeric: tabular-nums;
	}
	:global(.tt-drawer-hint) {
		margin: 0.75rem 0 0;
		color: var(--tt-muted);
		font-size: 0.875rem;
		line-height: 1.4;
	}
	:global(.tt-drawer-close) {
		min-width: 3.5rem;
		min-height: 2.75rem;
		padding: 0 0.75rem;
		border: 1px solid var(--tt-line);
		border-radius: 0.375rem;
		background: none;
		color: inherit;
		font: inherit;
		font-size: 0.875rem;
		cursor: pointer;
		transition: background-color var(--tt-ease);
	}
	:global(.tt-drawer-text) {
		margin: 0.75rem 0 0;
	}
	:global(.tt-drawer-source) {
		margin: 0.75rem 0 0;
		color: var(--tt-muted);
		font-size: 0.8125rem;
	}
	:global(.tt-drawer-sub) {
		margin: 1.25rem 0 0.5rem;
		padding-top: 0.75rem;
		border-top: 1px solid var(--tt-line);
		color: var(--tt-muted);
		font-size: 0.875rem;
	}
	:global(.tt-presets) {
		display: grid;
		gap: 0.75rem;
		margin: 0;
		padding: 0;
		list-style: none;
	}
	:global(.tt-preset) {
		display: flex;
		justify-content: space-between;
		align-items: center;
		width: 100%;
		min-height: 2.75rem;
		padding: 0 0.75rem;
		border: 1px solid var(--tt-fg);
		border-radius: 0.375rem;
		background: var(--tt-bg);
		color: var(--tt-fg);
		font: inherit;
		cursor: pointer;
		transition: background-color var(--tt-ease);
	}
	:global(.tt-preset[aria-pressed='true']) {
		background: var(--tt-fg);
		color: var(--tt-bg);
	}
	:global(.tt-preset-value) {
		font-weight: 600;
		font-variant-numeric: tabular-nums;
	}
	:global(.tt-preset-how) {
		margin: 0.25rem 0 0;
		color: var(--tt-muted);
		font-size: 0.8125rem;
		line-height: 1.45;
	}
</style>
