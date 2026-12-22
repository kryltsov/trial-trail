<script lang="ts">
	// The lines under a chart (step 4 of the simple version): A, B, At B and C, or their edge versions,
	// each built from the engine's figures by `description.ts`. Every word is in `text.ts`.
	//
	// Step 5 of the simple version: the walk draws them with this same code, a step at a time
	// (`only`: the lines a step shows), with hints on some of their words (`hints`, the walk only).
	// A line with a hint is the same words, with the hint's words as a button (`HintLine.svelte`).
	// The page passes neither, so its lines are as before.
	//
	// Step 6 of the simple version: each line names its mark "point ● A", drawn by `PointWords`.
	//
	// Step 13 (the owner, 2026-11-24): the lines are a list, and a point's line has that point's dot as
	// its bullet: A the super trail's blue, B (and "B paid off", "At point B") the offset trail's
	// orange, C the text colour, hidden from screen readers. Its text then draws its own mark without
	// the dot ("Point A, ...", `bare`); its words are unchanged. A line about no point ("No point ● A",
	// nothing followed, no room) has no bullet and keeps its dots; its text lines up with the others'.
	// Half a line between the lines (0.75rem, was 0.5rem). The same under the calculator's chart, the
	// four example charts and in the walk, and on paper.
	//
	// With a cushion: D's bullet is the cushion trail's colour, and the line on the month the cushion is
	// full has the chart's diamond as its bullet.
	import { linePoint, type DescribedLine, type LineId } from './description.js';
	import { hintParts, type ChartLineHint } from './explainer.js';
	import HintLine from './HintLine.svelte';
	import { CUSHION_DIAMOND, POINT_DOT } from './point.js';
	import PointWords from './PointWords.svelte';

	let { lines, only = null, hints = null }: { lines: DescribedLine[]; only?: LineId[] | null; hints?: ChartLineHint[] | null } = $props();

	const shown = $derived(only === null ? lines : lines.filter((line) => only.includes(line.id)));
	/** A line's words split at its hints' words, or null when it has none. */
	function partsOf(line: DescribedLine) {
		if (hints === null) return null;
		const parts = hintParts(
			line.text,
			hints.filter((hint) => hint.lines.includes(line.id))
		);
		return parts.some((part) => 'term' in part) ? parts : null;
	}
</script>

<!-- `role="list"`: with its bullets set to none, Safari would otherwise not announce it as a list. -->
<ul class="tt-chart-words" data-block="chart-words" role="list">
	{#each shown as line (line.id)}
		{@const parts = partsOf(line)}
		{@const bare = linePoint(line.id)}
		<li data-line={line.id} data-point={bare}
			><span class="tt-point-bullet" aria-hidden="true">{bare ? POINT_DOT : line.id === 'cushionFull' ? CUSHION_DIAMOND : ''}</span><span class="tt-line-text"
				>{#if parts}<HintLine {parts} {bare} />{:else}<PointWords text={line.text} {bare} />{/if}</span
			></li
		>
	{/each}
</ul>

<style>
	.tt-chart-words {
		margin: 0;
		padding: 0;
		list-style: none;
		font-variant-numeric: tabular-nums;
	}
	/* The bullet in a gutter of its own, so a line that wraps, and a hint box opened under it, start
	   where its text starts. */
	li {
		display: grid;
		grid-template-columns: 1.25em minmax(0, 1fr);
		margin: 0.5rem 0 0;
	}
	li + li {
		margin-top: 0.75rem;
	}
	.tt-line-text {
		display: block;
		min-width: 0;
	}
	/* The trails' colours, as the chart's marks and the dots in the words have them; C's is the text's. */
	li[data-point='A'] .tt-point-bullet {
		color: var(--tt-super, #2a78d6);
	}
	li[data-point='B'] .tt-point-bullet {
		color: var(--tt-offset, #d95926);
	}
	li[data-point='D'] .tt-point-bullet,
	li[data-line='cushionFull'] .tt-point-bullet {
		color: var(--tt-cushion, #a23a78);
	}
	@media print {
		li {
			break-inside: avoid;
		}
	}
</style>
