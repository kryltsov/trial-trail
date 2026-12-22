<script lang="ts">
	// One field: a slider with a number box beside it, a hint, and the drawer behind "About this
	// figure". Built on bits-ui's slider.
	//
	// A field that is not set shows a hollow, dashed thumb parked at the left end, with "Not set"
	// beside it and in the number box (the owner's pick from step 2x). bits-ui's slider always has
	// a number, so the unset state lives here: `value` is null until the visitor sets it, and
	// `position` is only where the thumb sits.
	//
	// On paper a field is one line: its label and its figure. The slider, the number box, the hint
	// and the drawer's button are left off.
	import { Slider } from 'bits-ui';
	import { onDestroy, tick, type Snippet } from 'svelte';
	import Drawer from './Drawer.svelte';
	import { FACTS } from './facts.js';
	import { inBox, onStep, parseBox, show, type FieldSpec, type Range } from './fields.js';
	import { stillPress } from './press.js';
	import { scrollGuard } from './scroll-guard.js';
	import { TEXT, type FieldWords } from './text.js';

	let {
		spec,
		label,
		range,
		value = $bindable(null),
		portalTo,
		notes = [],
		above,
		words: ownWords,
		hintSwitch = null
	}: {
		spec: FieldSpec;
		label: string;
		/** What the slider covers. The number box takes any figure. */
		range: Range;
		value?: number | null;
		portalTo: HTMLElement | undefined;
		/** Lines under the hint that depend on the visitor's own figures. */
		notes?: string[];
		/** Anything that sits between the label and the slider. */
		above?: Snippet;
		/** The field's words, when they are not `TEXT.fields[spec.id]`: the take-home field's salary form. */
		words?: FieldWords;
		/** A link at the end of the hint, to the field's other form. */
		hintSwitch?: { before: string; link: string; onSwitch: () => void } | null;
	} = $props();

	const words = $derived(ownWords ?? TEXT.fields[spec.id]);

	// The hint's way to the field's other form. It is a span that acts as a button, not a <button>
	// and not an <a>: a button is a box, so its words would not wrap with the hint and the full stop
	// after them would fall to a line of its own; and the offline file makes no <a> at all (step 4's
	// test). So it takes Enter and Space itself, as a button does.
	function switchByKey(event: KeyboardEvent, to: { onSwitch: () => void }) {
		if (event.key !== 'Enter' && event.key !== ' ') return;
		event.preventDefault();
		to.onSwitch();
	}
	const isSet = $derived(value !== null);
	const boxId = $derived(`tt-${spec.id}-box`);
	const hintId = $derived(`tt-${spec.id}-hint`);
	/** Blank: "Not set"; for the retirement age, the 67 it stands for (step 4), as the assumptions table says. */
	const blank = $derived(spec.id === 'retirementAge' ? TEXT.statements.assumptions.retirementBlank(FACTS.assumedRetirementAge) : TEXT.common.notSet);
	const shown = $derived(value === null ? blank : show(value, spec));

	// The slider is handed its ends and its step as plain numbers, not as the `range` object. The
	// page makes a new `range` object for every field each time any figure changes, with the same
	// numbers in it. Handed the object, bits-ui's slider took every one of the twelve as changed and
	// measured its thumb again for each of its steps, hundreds of times a change: more than half
	// of the page's work on every step of a drag (the plan, F52, item 2). A number that has not
	// changed is not passed on.
	const min = $derived(range.min);
	const max = $derived(range.max);
	const step = $derived(range.step);

	// Step 18b (the owner, 2026-11-26): the widest figure the slider can show, held invisibly in the
	// same place as the figure beside the label, so the label wraps the same whatever the figure and a
	// dragged slider never moves up or down under the pointer. With cents for the fields that take them,
	// so a typed figure with cents is covered too.
	const widest = $derived.by(() => {
		const figures = [min, max, onStep(max - step, range), onStep(min + step, range)];
		if (spec.cents) figures.push(Math.floor(max) + 0.99);
		return figures.map((figure) => show(figure, spec)).reduce((wide, next) => (next.length >= wide.length ? next : wide), '');
	});

	/** Where the thumb sits: on the slider's nearest step to the figure, or at the left end. */
	const position = $derived(value === null ? range.min : onStep(value, range));
	const beyond = $derived(value !== null && (value > range.max || value < range.min));

	// The number box. While it has the focus it shows exactly what was typed.
	let typing = $state(false);
	let typed = $state('');
	const boxText = $derived(typing ? typed : value === null ? '' : inBox(value, spec));

	function onBoxInput(event: Event) {
		typed = (event.currentTarget as HTMLInputElement).value;
		// A box emptied by hand goes back to "not set". A figure beyond the slider is kept.
		value = parseBox(typed, spec);
	}

	function onBoxFocus(event: FocusEvent) {
		typing = true;
		typed = value === null ? '' : inBox(value, spec).replace(/,/g, '');
		const box = event.target as HTMLInputElement;
		tick().then(() => box.select());
	}

	// A press or a key that leaves the thumb where it is parked still sets the figure, so the
	// left-most figure ($0, say) can be chosen.
	function settle() {
		if (value === null) value = position;
	}

	const SLIDER_KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'];
	function onSliderKey(event: KeyboardEvent) {
		if (!SLIDER_KEYS.includes(event.key)) return;
		// A key always sets a figure: a press left open (released outside the browser's window) no
		// longer holds it.
		stopListening();
		pressing.end();
		tick().then(settle);
	}

	// The scroll guard (the plan, F41). The slider moves its thumb the moment a finger lands. When
	// the browser then turns the press into a page scroll it cancels the press, and the figure goes
	// back to what it was.
	const guard = scrollGuard<number | null>();

	// A press that lands on the thumb and does not move is not a drag (step 18 of the simple version,
	// the owner, 2026-11-26). bits-ui reads it as a press on the track and moves the figure to the
	// step under the pointer: a step or two off the figure, or for a figure typed beyond the slider,
	// the slider's end. So while the press is on the thumb and has not travelled `STILL` pixels, the
	// figure is held and bits-ui's moves are not taken (`press.ts`). A drag, a press elsewhere on the
	// track and a slider key set a new figure as before.
	const pressing = stillPress();

	// The press is followed on the window, in the capture phase: a move is counted before bits-ui's
	// own listener on the document uses it, and the release is heard wherever it lands, even when
	// the page has moved under the pointer.
	let stopListening = () => {};

	function onSliderDown(event: PointerEvent) {
		stopListening();
		guard.press(value);
		pressing.down(event.clientX, event.clientY, (event.target as Element).closest('[role="slider"]') !== null);
		const id = event.pointerId;
		const move = (e: PointerEvent) => {
			if (e.pointerId === id) pressing.move(e.clientX, e.clientY);
		};
		const up = (e: PointerEvent) => {
			if (e.pointerId === id) release();
		};
		const cancel = (e: PointerEvent) => {
			if (e.pointerId === id) cancelPress();
		};
		// bits-ui also ends its press when the pointer leaves the document.
		const leave = () => release();
		window.addEventListener('pointermove', move, true);
		window.addEventListener('pointerup', up, true);
		window.addEventListener('pointercancel', cancel, true);
		document.addEventListener('pointerleave', leave);
		stopListening = () => {
			window.removeEventListener('pointermove', move, true);
			window.removeEventListener('pointerup', up, true);
			window.removeEventListener('pointercancel', cancel, true);
			document.removeEventListener('pointerleave', leave);
			stopListening = () => {};
		};
	}
	function release() {
		stopListening();
		pressing.end();
		guard.release();
		// A still press on a parked thumb sets the left-most figure, as a key does.
		settle();
	}
	function cancelPress() {
		stopListening();
		pressing.end();
		const before = guard.cancel();
		if (before.restore) value = before.value;
	}
	onDestroy(() => stopListening());
</script>

<!-- A cushion left blank, or at $0, is no third trail, so there is nothing of it to print. -->
<div class="tt-field" class:tt-screen={spec.id === 'cushion' && !value} data-field={spec.id} data-set={isSet}>
	<div class="tt-field-top">
		<label for={boxId}>{label}</label>
		<span class="tt-field-now" aria-hidden="true" data-widest={widest}><span>{shown}</span></span>
	</div>

	{@render above?.()}

	<div class="tt-field-row tt-screen" class:tt-field-row-ends={spec.spareForm}>
		<div class="tt-field-slide">
			<Slider.Root
				type="single"
				bind:value={
					() => position,
					(next) => {
						if (!pressing.holds()) value = onStep(next, range);
					}
				}
				{min}
				{max}
				{step}
				class="tt-slider"
				onpointerdown={onSliderDown}
				onkeydown={onSliderKey}
			>
				{#snippet children({ thumbItems })}
					<span class="tt-track"><Slider.Range class={isSet ? 'tt-range' : 'tt-range tt-range-unset'} /></span>
					{#each thumbItems as thumb (thumb.index)}
						<Slider.Thumb index={thumb.index} class={isSet ? 'tt-thumb' : 'tt-thumb tt-thumb-unset'} aria-label={label} aria-valuetext={shown} aria-describedby={hintId} />
					{/each}
				{/snippet}
			</Slider.Root>
			<!-- The spare form's ends, as figures (step 18 of the simple version): its end moves with the
			     pay and the salary sacrifice already in place. Hidden from screen readers, which hear
			     the slider's own ends. -->
			{#if spec.spareForm}<span class="tt-slider-ends" aria-hidden="true"><span>{show(min, spec)}</span><span>{show(max, spec)}</span></span>{/if}
		</div>
		<span class="tt-box" class:tt-box-unset={!isSet}>
			{#if spec.unit === 'dollars'}<span class="tt-unit" aria-hidden="true">$</span>{/if}
			<input
				id={boxId}
				type="text"
				inputmode={spec.unit === 'percent' || spec.cents ? 'decimal' : 'numeric'}
				autocomplete="off"
				placeholder={blank}
				value={boxText}
				aria-describedby={hintId}
				oninput={onBoxInput}
				onfocus={onBoxFocus}
				onblur={() => (typing = false)}
			/>
			{#if spec.unit === 'percent'}<span class="tt-unit" aria-hidden="true">%</span>{/if}
		</span>
	</div>

	<div class="tt-field-under tt-screen">
		<span id={hintId} class="tt-hint">
			{words.hint}
			{#if hintSwitch}{hintSwitch.before} <span role="button" tabindex="0" class="tt-hint-link" onclick={hintSwitch.onSwitch} onkeydown={(event) => switchByKey(event, hintSwitch)}>{hintSwitch.link}</span>.{/if}
			{#each notes as line (line)}<span class="tt-hint-note">{line}</span>{/each}
			{#if beyond}<span class="tt-hint-note">{TEXT.common.sliderStops(show(value !== null && value < range.min ? range.min : range.max, spec))}</span>{/if}
		</span>
		<Drawer {spec} {label} {words} current={value} {portalTo} onPick={(picked) => (value = picked)} />
	</div>
</div>

<style>
	.tt-field {
		padding: 0.75rem 0;
		border-bottom: 1px solid var(--tt-line);
	}
	.tt-field-top {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 0.75rem;
	}
	label {
		font-weight: 600;
	}
	.tt-field-now {
		display: inline-grid;
		justify-items: end;
		color: var(--tt-muted);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	/* The figure and, unseen, the widest figure share one cell (step 18b): the cell is as wide as the
	   wider. The widest is drawn from the attribute, so it is in no text of the page. */
	.tt-field-now > span,
	.tt-field-now::after {
		grid-area: 1 / 1;
	}
	.tt-field-now::after {
		content: attr(data-widest);
		visibility: hidden;
	}
	.tt-field[data-set='true'] .tt-field-now {
		color: var(--tt-fg);
	}
	.tt-field-row {
		display: flex;
		align-items: center;
		gap: 0.75rem;
		margin-top: 0.15rem;
	}
	.tt-field-slide {
		position: relative;
		flex: 1;
		min-width: 0;
		/* Room for the thumb's 44 pixel touch area at either end. */
		padding: 0 0.75rem;
	}
	/* The spare slider's ends (step 18), each under the place the thumb rests at that end: the figures
	   in the field's quiet colour, mostly in the empty band under the thumb and the hint's top padding,
	   with 6 pixels more below the row so they do not touch the hint (the two-column drawer of step 14
	   has little to spare). Taken out of the flow, so the number box stays level with the thumb. */
	.tt-field-row-ends {
		padding-bottom: 0.375rem;
	}
	.tt-slider-ends {
		position: absolute;
		top: calc(100% - 0.5rem);
		left: 0.75rem;
		right: 0.75rem;
		display: flex;
		justify-content: space-between;
		gap: 0.75rem;
		color: var(--tt-muted);
		font-size: 0.8125rem;
		line-height: 1;
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
		pointer-events: none;
		user-select: none;
	}
	.tt-box {
		display: inline-flex;
		align-items: center;
		gap: 0.2rem;
		flex: none;
		width: 7.5rem;
		height: 2.75rem;
		padding: 0 0.5rem;
		border: 1px solid var(--tt-fg);
		border-radius: 0.375rem;
		background: var(--tt-bg);
		font-variant-numeric: tabular-nums;
	}
	.tt-box-unset {
		border-style: dashed;
		border-color: var(--tt-muted);
	}
	.tt-box:focus-within {
		outline: 2px solid var(--tt-fg);
		outline-offset: 1px;
	}
	.tt-box input {
		flex: 1;
		min-width: 0;
		padding: 0;
		border: 0;
		outline: 0;
		background: transparent;
		color: inherit;
		font: inherit;
		/* 16 pixels: a smaller box makes iOS Safari zoom the page when it takes the focus. */
		font-size: 1rem;
		text-align: right;
	}
	.tt-box input::placeholder {
		color: var(--tt-muted);
		font-size: 0.875rem;
	}
	.tt-unit {
		color: var(--tt-muted);
		font-size: 0.875rem;
	}
	.tt-field-under {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		gap: 0.75rem;
	}
	.tt-hint {
		padding-top: 0.6rem;
		color: var(--tt-muted);
		font-size: 0.875rem;
		line-height: 1.4;
	}
	/* Inline text, so it wraps with the hint and the full stop after it stays on its line. */
	.tt-hint-link {
		color: var(--tt-fg);
		font-weight: 600;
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
		.tt-hint-link:hover {
			text-decoration-thickness: 2px;
		}
	}
	.tt-hint-link:active {
		background: var(--tt-hover);
		box-shadow: 0 0 0 3px var(--tt-hover);
	}
	.tt-hint-link:focus-visible {
		outline: 2px solid var(--tt-fg);
		outline-offset: 2px;
	}
	.tt-hint-note {
		display: block;
		margin-top: 0.15rem;
		color: var(--tt-fg);
	}

	/* The slider's parts are bits-ui elements, so they are styled from outside the component. */
	.tt-field :global(.tt-slider) {
		position: relative;
		display: flex;
		align-items: center;
		width: 100%;
		height: 2.75rem;
		/* Up and down belong to the page. Only a sideways drag moves the thumb. */
		touch-action: pan-y;
		user-select: none;
	}
	.tt-field :global(.tt-track) {
		position: relative;
		flex: 1;
		height: 6px;
		overflow: hidden;
		border-radius: 3px;
		background: var(--tt-soft);
		box-shadow: inset 0 0 0 1px var(--tt-line);
	}
	.tt-field :global(.tt-range) {
		position: absolute;
		height: 100%;
		background: var(--tt-fg);
	}
	.tt-field :global(.tt-range-unset) {
		background: transparent;
	}
	.tt-field :global(.tt-thumb) {
		display: block;
		width: 1.5rem;
		height: 1.5rem;
		border: 2px solid var(--tt-fg);
		border-radius: 999px;
		background: var(--tt-bg);
		box-shadow: 0 1px 2px rgb(0 0 0 / 0.25);
		cursor: grab;
	}
	/* A 44 pixel touch area around the 24 pixel thumb. */
	.tt-field :global(.tt-thumb)::after {
		content: '';
		position: absolute;
		inset: -10px;
	}
	.tt-field :global(.tt-thumb-unset) {
		border-style: dashed;
		border-color: var(--tt-muted);
		box-shadow: none;
	}
	.tt-field :global(.tt-thumb:focus-visible) {
		outline: 2px solid var(--tt-fg);
		outline-offset: 3px;
	}

	/* In the drawer on a wide screen (step 8b of the simple version): the note runs the drawer's width
	   and "About this figure" follows its last word after a space, on the same line where it fits and
	   at the start of the next where it does not. The button keeps its 44 pixel touch area by its padding, which its negative
	   margins take back, so the note's lines stay evenly spaced. */
	@container tt (min-width: 62rem) {
		.tt-field-under {
			display: block;
			padding-top: 0.6rem;
			color: var(--tt-muted);
			font-size: 0.875rem;
			line-height: 1.4;
		}
		.tt-hint {
			display: inline;
			padding-top: 0;
		}
		.tt-field-under > :global(.tt-about) {
			display: inline-block;
			min-height: 0;
			margin: -0.8rem 0;
			padding: 0.8rem 0;
			line-height: 1.4;
		}
	}

	@media print {
		.tt-field {
			padding: 0.2rem 0;
			break-inside: avoid;
		}
		/* Paper has no slider to drag: the figure takes its own width, as before step 18b. */
		.tt-field-now::after {
			content: none;
		}
	}
</style>
