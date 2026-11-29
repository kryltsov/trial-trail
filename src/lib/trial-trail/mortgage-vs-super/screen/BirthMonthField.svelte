<script lang="ts">
	// The month of birth (step 5k, the owner, 2026-11-10): two native lists, the month and the year,
	// under one label, with the hint and the drawer behind "About this figure" as every field has.
	//
	// A native <select> is used because it works the same in Safari (the iPhone's wheel), Chrome,
	// Firefox and from a keyboard; <input type="month"> is not supported by Safari on a computer or
	// by Firefox. Neither list has a `name` and neither sits in a <form>: the month of birth is held
	// here and in the page's state, run through the engine in the browser and never sent.
	//
	// On paper the field is one line, as every field is: its label and the month chosen.
	import { RULES_2026_27 } from '../../rules/2026-27.js';
	import Drawer from './Drawer.svelte';
	import { birthYears, type FieldSpec } from './fields.js';
	import { monthYear } from './format.js';
	import { TEXT } from './text.js';
	import type { BirthEntry } from './view.js';
	import type { YearMonth } from '../types.js';

	let {
		spec,
		label,
		value = $bindable({ year: null, month: null }),
		today,
		portalTo
	}: {
		spec: FieldSpec;
		label: string;
		value?: BirthEntry;
		/** The month the run starts in; the years offered follow it. Before the page hands it in, the rules' first month. */
		today: YearMonth | null;
		portalTo: HTMLElement | undefined;
	} = $props();

	const words = TEXT.birthMonth;
	const labelId = $derived(`tt-${spec.id}-label`);
	const hintId = $derived(`tt-${spec.id}-hint`);
	const monthId = $derived(`tt-${spec.id}-month`);
	const yearId = $derived(`tt-${spec.id}-year`);
	const years = $derived(birthYears(today ?? RULES_2026_27.startsOn, RULES_2026_27.preservationAge.value));
	const chosen = $derived(value.year !== null && value.month !== null ? { year: value.year, month: value.month } : null);
	const shown = $derived(chosen === null ? null : monthYear(chosen));

	/** A list's choice as a number, or null for its empty first option. */
	const picked = (event: Event) => {
		const text = (event.currentTarget as HTMLSelectElement).value;
		return text === '' ? null : Number(text);
	};
</script>

<div class="tt-field" data-field={spec.id} data-set={chosen !== null}>
	<div class="tt-field-top">
		<span id={labelId} class="tt-label">{label}</span>
		<span class="tt-field-now" aria-hidden="true">{shown ?? TEXT.common.notSet}</span>
	</div>

	<div class="tt-born tt-screen" role="group" aria-labelledby={labelId} aria-describedby={hintId}>
		<select
			id={monthId}
			class="tt-pick"
			class:tt-pick-unset={value.month === null}
			aria-label={words.monthName}
			value={value.month === null ? '' : String(value.month)}
			onchange={(event) => (value = { ...value, month: picked(event) })}
		>
			<option value="">{words.emptyMonth}</option>
			{#each words.months as name, index (name)}
				<option value={String(index + 1)}>{name}</option>
			{/each}
		</select>
		<select
			id={yearId}
			class="tt-pick"
			class:tt-pick-unset={value.year === null}
			aria-label={words.yearName}
			value={value.year === null ? '' : String(value.year)}
			onchange={(event) => (value = { ...value, year: picked(event) })}
		>
			<option value="">{words.emptyYear}</option>
			{#if value.year !== null && !years.includes(value.year)}<option value={String(value.year)}>{value.year}</option>{/if}
			{#each years as year (year)}
				<option value={String(year)}>{year}</option>
			{/each}
		</select>
	</div>

	<div class="tt-field-under tt-screen">
		<span id={hintId} class="tt-hint">{TEXT.fields[spec.id].hint}</span>
		<Drawer {spec} {label} current={null} currentShown={shown} {portalTo} onPick={() => {}} />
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
	.tt-label {
		font-weight: 600;
	}
	.tt-field-now {
		color: var(--tt-muted);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}
	.tt-field[data-set='true'] .tt-field-now {
		color: var(--tt-fg);
	}
	.tt-born {
		display: flex;
		gap: 0.75rem;
		margin-top: 0.4rem;
	}
	.tt-pick {
		flex: 1 1 0;
		min-width: 0;
		height: 2.75rem;
		padding: 0 0.5rem;
		border: 1px solid var(--tt-fg);
		border-radius: 0.375rem;
		background: var(--tt-bg);
		color: var(--tt-fg);
		font: inherit;
		/* 16 pixels: a smaller list makes iOS Safari zoom the page when it takes the focus. */
		font-size: 1rem;
		font-variant-numeric: tabular-nums;
	}
	.tt-pick-unset {
		border-style: dashed;
		border-color: var(--tt-muted);
		color: var(--tt-muted);
	}
	.tt-pick:focus-visible {
		outline: 2px solid var(--tt-fg);
		outline-offset: 1px;
	}
	/* The options are drawn by the browser; give them the page's colours where it allows. */
	.tt-pick option {
		background: var(--tt-bg);
		color: var(--tt-fg);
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

	/* In the drawer on a wide screen, the same note row as the other fields (`Field.svelte`, step 8b;
	   here since step 11, the owner, 2026-11-23): the note runs the drawer's width and "About this
	   figure" follows its last word after a space, on the same line where it fits and at the start
	   of the next where it does not. The button keeps its 44 pixel touch area by its padding, which
	   its negative margins take back, so the note's lines stay evenly spaced. */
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
	}
</style>
