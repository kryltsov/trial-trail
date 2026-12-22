<script lang="ts">
	// The Mortgage vs Super tool: the twelve fields (the retirement age may stay blank), the chart
	// of the visitor's own figures with its words, the statements ASIC Instrument 2022/603 requires,
	// and "How this calculator works" on paper (on screen it is in the walk since step 20).
	//
	// Everything is worked out in the browser by the engine beside this folder. Nothing is sent
	// anywhere and nothing is stored. The tool never reads the clock: the page that hosts it hands
	// in the month the run starts in.
	//
	// It lays itself out by its own width, not the window's (the plan, F43): it is a package that
	// sits inside hosts of different widths. In the calculator, from 62rem wide (step 7 of the simple
	// version), the results take the wide column and the controls a narrow one on the right that stays
	// in the window; below that, one column: the controls, then the results. The markup order is the
	// same at every width, so paper is too.
	//
	// From step 8 the narrow column on the right is a drawer, closed by its "Close" and opened by "Your
	// figures" at the top of the results. Since step 10 (the owner, 2026-11-23) it is closed when the
	// calculator first opens, and then stays as the visitor left it, through any return to the
	// introduction; a reload starts closed again. It is a
	// column of the grid, never laid over the results: closed, the results take the whole width and
	// the chart widens with them, while the lines of text stay about 46rem wide. Its state is kept
	// nowhere. A drawer closed on screen is still on paper.
	//
	// Step 8b (the owner, 2026-11-22): on a wide screen the calculator runs the window's full width.
	// The drawer is the grid's right-hand column, reaching across the host's margin to the window's
	// edge, held in the window from below the host's header to its foot, and sliding in and out (no
	// motion when the visitor asks for less). The results take the other column, at most 1,100 px,
	// centred in it; the statements end that column, so the drawer stays beside them too. A host says how tall its fixed header is (`--tt-header`) and how wide its
	// right-hand margin is (`--tt-gutter-right`); the outer element says which view is open
	// (`data-open-view`), so a host can keep the introduction in its own column.
	//
	// Step 12 (the owner's option D, 2026-11-23): one scroll. The drawer is no longer held in the
	// window from the header to its foot, scrolling on its own: it moves with the page, its band held
	// below the header. Beside it the results hold their chart, its point lines and the today's-dollars
	// line at the top of the window until the drawer ends (how much is measured, `hold.ts`); closing
	// keeps the visitor's place, and a focused element always comes to rest in the clear (WCAG 2.4.11).
	//
	// Step 14 (the owner, 2026-11-25): on a window big enough for it, the drawer's two halves, "Your own
	// figures" and "Assumptions", sit side by side, each as wide as the one-column drawer, so the whole
	// drawer fits the window below the header. It is then held whole beside the results, which scroll
	// as on a closed drawer's page: nothing in them is held, so there is no room left blank beside the
	// drawer. Since step 18c whether it is two columns is decided by the window alone (`twoColumns`), never
	// by the drawer's content; when it is not, step 12 is as it was.
	//
	// Step 10 (the owner, 2026-11-23): on a wide screen the heading and the calculator are one grid,
	// so the drawer starts level with the heading. A host may hand in its own way back to where the
	// tool is listed (`crumb`, a snippet): the tool draws it at the start of a row above the heading,
	// before its own "Back to the introduction", and draws nothing in its place when none is given (the
	// offline file gives none). A host's link is never in the tool's own markup.
	//
	// It carries its own rules for paper (step 3c's plan, section B). Two classes decide what a
	// printed page holds, and nothing else does: `tt-screen` is left off paper and `tt-paper` is on
	// paper only. Both rules are at the foot of this file.
	//
	// It is one page with two views (step 5n, the owner, 2026-11-12, `two-views.ts`): the
	// introduction, shown first, and the calculator, at the address ending `#calculator`. Both are in
	// the page the whole time; the one not open carries `tt-view-off`, which hides it on screen only,
	// so the fields and results are kept, and paper is the same whichever view is open. "Before you
	// start" and the lawful statement follow the introduction's words, where paper has them; on screen,
	// since step 10, below the way in. Since step 8 of the simple version the calculator shows a copy
	// of them after the results, on screen only, so the drawer and the results both start at the top.
	import { flushSync, tick, type Snippet } from 'svelte';
	import { RULES_2026_27 } from '../../rules/2026-27.js';
	import { runChart } from '../index.js';
	import type { PayFrequency, YearMonth } from '../types.js';
	import { simpleChartHeight } from './chart-models.js';
	import { describeChart } from './description.js';
	import ExampleCharts from './ExampleCharts.svelte';
	import Explainer from './Explainer.svelte';
	import { FACTS } from './facts.js';
	import BirthMonthField from './BirthMonthField.svelte';
	import Field from './Field.svelte';
	import { FIELDS, NEEDED_FIELDS, SALARY_FIELD, sliderRange, type FieldSpec, type NumberFieldId } from './fields.js';
	import { heldChartHeight, holdMode, isHeld, keptChartHeight, READING_ROWS, resultsBeside, twoColumns, unhide, wholeHeld, type HoldMode } from './hold.js';
	import HowItWorks from './HowItWorks.svelte';
	import { POINT_DOT } from './point.js';
	import LocalNote from './LocalNote.svelte';
	import { setPaper } from './paper.js';
	import Results from './Results.svelte';
	import Statements from './Statements.svelte';
	import { LAWFUL_STATEMENT, TEXT } from './text.js';
	import { CALCULATOR_HASH, setViewSwitches, viewOf, type View } from './two-views.js';
	import {
		blankValues,
		extraLabel,
		extraLines,
		extraOnPaper,
		extraRoom,
		extraSpec,
		figuresSet,
		paperRecord,
		payLabel,
		perPayAfterSwitch,
		roomPerPay,
		salaryLine,
		stillToSet,
		toEntered,
		type BirthEntry,
		type Entry,
		type ExtraForm,
		type Missing,
		type PayForm,
		type PerPayKept
	} from './view.js';

	/** Whose dot each trail line on the introduction has, in the lines' order. */
	const TRAIL_LINES = ['super', 'offset', 'cushion'] as const;

	// `local` is set only by the offline copy: one file opened from the visitor's own computer. It
	// adds the "Local mode" note and puts the copy's own privacy line in place of the tool's (step
	// 4's plan). The offline file sets its own title as it is built.
	//
	// The tool's own privacy line and title name no one, because anyone can host this code (the
	// plan, F61 item 10). A host on a website may hand in its own of each.
	let {
		today,
		local = null,
		privacy = null,
		title = null,
		crumb
	}: {
		today: YearMonth | null;
		local?: { release: string | null } | null;
		privacy?: string | null;
		title?: string | null;
		/** The host's own way back, drawn first in the row above the heading, off paper. */
		crumb?: Snippet;
	} = $props();

	const FREQUENCIES: PayFrequency[] = ['monthly', 'fortnightly'];
	const page = TEXT.page;

	// What the visitor has entered. Every field starts blank.
	let values = $state(blankValues());
	let birthMonth = $state<BirthEntry>({ year: null, month: null });
	let frequency = $state<PayFrequency | null>(null);
	// The take-home field's two forms (the plan, F61 item 12). Each keeps its own figure, and only
	// the form shown is used.
	let payForm = $state<PayForm>('takeHome');
	let salary = $state<number | null>(null);
	// The extra amount's two forms (the plan, F61 item 14). The page opens on what the visitor could
	// spare from each pay; each form keeps its own figure, and only the form shown is used.
	let extraForm = $state<ExtraForm>('spare');
	let spare = $state<number | null>(null);

	// Step 19 of the simple version (the owner's ruling, 2026-11-27): a switch of how often pay arrives
	// converts the two figures that are per pay, the take-home pay and the amount to spare, so the year
	// stays the same (`perPayAfterSwitch`); until then $6,452.33 a month became $6,452.33 a fortnight.
	// Both are converted whichever form is shown, as each form keeps its own figure. The salary, the
	// year form's figure and the salary sacrifice in place are a year, and are not touched. Each keeps
	// the figure as typed and its frequency, so switching back gives exactly the figure typed. Not state:
	// read only here, when a radio changes. The first choice of a frequency converts nothing.
	let paidBefore: PayFrequency | null = null;
	let keptTakeHome: PerPayKept | null = null;
	let keptSpare: PerPayKept | null = null;

	/**
	 * A radio of "How often you are paid" has changed (by a click, a tap or the arrow keys). Heard on
	 * the fieldset: the radio's own `bind:group` has set `frequency` by then, in the same task, so the
	 * figures are drawn once, already converted. It moves no focus and changes no layout.
	 */
	function paidChanged() {
		const to = frequency;
		if (to === null || to === paidBefore) return;
		const takeHome = perPayAfterSwitch(values.takeHome, keptTakeHome, paidBefore, to);
		values.takeHome = takeHome.value;
		keptTakeHome = takeHome.kept;
		const spared = perPayAfterSwitch(spare, keptSpare, paidBefore, to);
		spare = spared.value;
		keptSpare = spared.kept;
		paidBefore = to;
	}

	const entry = $derived<Entry>({ today, values, birthMonth, frequency, salary, payForm, extraForm, spare });
	const entered = $derived(toEntered(entry));
	const outcome = $derived(runChart(entered));

	const missing = $derived(stillToSet(entry));
	const worked = $derived(salaryLine(entry));
	/** The line under the title that is on paper only. */
	const record = $derived(paperRecord(entry.today, outcome.ok));
	/** The room under the cap in the year the run starts in, as soon as it is known. */
	const room = $derived(extraRoom(entry));
	const rangeFacts = $derived({
		frequency,
		preservationAge: RULES_2026_27.preservationAge.value,
		cap: RULES_2026_27.concessionalCap.value,
		room: room === null ? null : room.room,
		roomPerPay: roomPerPay(entry)
	});

	const yours = FIELDS.filter((field) => field.group === 'yours');
	// The assumptions each hold one number: the month of birth is among the visitor's own figures.
	// The retirement age is the last of them, and may stay blank (step 4).
	const assumptions = FIELDS.filter((field) => field.group === 'assumption') as (FieldSpec & { id: NumberFieldId })[];
	const labelOf = (spec: FieldSpec) => (spec.id === 'takeHome' ? payLabel(entry) : spec.id === 'extraPerYear' ? extraLabel(entry) : TEXT.fields[spec.id].label);
	/** The lines under the extra amount's hint: the room under the cap, and what the figure is in the other form. */
	const extraNotes = $derived(extraLines(entry));
	/** The line printed under the extra amount in its spare form: the before-tax amount the run used. */
	const extraPaper = $derived(extraOnPaper(entry));
	const extraField = $derived(extraSpec(entry));

	/** Switch the take-home field to its other form, and put the focus in the new form's box. */
	async function switchPayForm(to: PayForm) {
		payForm = to;
		await tick();
		root?.querySelector<HTMLElement>('#tt-takeHome-box')?.focus();
	}
	const toSalary = { ...TEXT.payForm.toSalary, onSwitch: () => switchPayForm('salary') };
	const toTakeHome = { ...TEXT.payForm.toTakeHome, onSwitch: () => switchPayForm('takeHome') };

	/** The same for the extra amount. */
	async function switchExtraForm(to: ExtraForm) {
		extraForm = to;
		await tick();
		root?.querySelector<HTMLElement>('#tt-extraPerYear-box')?.focus();
	}
	const toYear = { ...TEXT.extraForm.toYear, onSwitch: () => switchExtraForm('year') };
	const toSpare = { ...TEXT.extraForm.toSpare, onSwitch: () => switchExtraForm('spare') };

	/** The tool's outer element. The drawers are moved here, so they carry the tool's colours. */
	let root: HTMLElement | undefined = $state();

	// The controls drawer on a wide screen (step 8 of the simple version). Closed when the calculator
	// first opens (step 10), then as the visitor left it; kept nowhere else, so a reload starts closed.
	// On a narrow screen it changes nothing: the fields show.
	let drawerOpen = $state(false);
	let closeButton: HTMLButtonElement | undefined = $state();
	let openButton: HTMLButtonElement | undefined = $state();

	/**
	 * Close the drawer, and put the focus on "Your figures", the way to open it again.
	 * Step 12 (the owner, 2026-11-24): closing far down the page keeps the visitor's place. The first
	 * block of the results still in view (while held, the chart) is noted with where it is in the
	 * window, and the page is scrolled back to it while the held part's room goes and the grid lets
	 * the drawer's column go after the slide.
	 */
	async function closeDrawer() {
		const anchor = wide() ? placeInResults() : null;
		const scrolledBefore = window.scrollY;
		drawerOpen = false;
		await tick();
		if (anchor) keepPlace(anchor, scrolledBefore);
		openButton?.focus({ preventScroll: true });
	}

	/**
	 * Open the drawer, and put the focus in it, on its "Close".
	 * Step 12: the drawer moves with the page and starts level with the heading, so from far down
	 * none of it would be in view: the page is moved so its top is just below the header first.
	 * Step 14: whether it opens in two columns is measured first, before the page is drawn, so it opens
	 * in its own layout; held whole, its top is already below the header, and the page stays put.
	 */
	async function openDrawer() {
		keeping?.disconnect();
		drawerOpen = true;
		await tick();
		measureDrawer();
		await tick();
		const drawer = root?.querySelector<HTMLElement>('[data-column="controls"]');
		if (drawer && wide()) {
			const line = headerLine();
			const top = drawer.getBoundingClientRect().top;
			if (top < line - 1) window.scrollBy({ top: top - line, behavior: 'instant' });
		}
		closeButton?.focus({ preventScroll: true });
	}

	async function goTo(item: Missing) {
		// The fields are in the drawer: it is opened first, or the field would be hidden.
		if (!drawerOpen) {
			drawerOpen = true;
			await tick();
			measureDrawer();
			await tick();
		}
		// The month of birth has two boxes and no `-box`: its month box (step 12; until then this link
		// found nothing, and the focus was lost).
		const target = root?.querySelector<HTMLElement>(item === 'frequency' ? '#tt-frequency-monthly' : item === 'birthMonth' ? '#tt-birthMonth-month' : `#tt-${item}-box`);
		// Step 14: a drawer held whole is in the window already; centring a field in it would scroll the
		// page under it. The focus guard (`unhideFocus`) moves the page only as far as the field needs.
		// Step 18b: one that has grown too tall for the window moves with the page, so it is centred too.
		if (!whole || wholeLoose) target?.scrollIntoView({ block: 'center' });
		target?.focus({ preventScroll: true });
	}

	function goToResults() {
		const heading = root?.querySelector<HTMLElement>('#tt-results-heading');
		heading?.scrollIntoView({ block: 'start' });
		heading?.focus({ preventScroll: true });
	}

	// The slim bar that stays at the foot of a narrow screen while the fields are on it.
	const bar = $derived.by(() => {
		const words = TEXT.results.bar;
		if (outcome.ok) return { state: 'set', text: words.set, link: words.seeResults };
		if (missing.length > 0) return { state: 'missing', text: words.missing(figuresSet(entry), NEEDED_FIELDS.length), link: words.seeMissing };
		return { state: 'refused', text: words.refused, link: words.seeRefused };
	});

	// The two views (step 5n). The page is drawn first with the introduction, wherever it is drawn,
	// and reads the address once the script runs, so a page drawn on a server and the first draw in
	// the browser agree.
	let view = $state<View>('intro');
	/** How many times the visitor has moved between the views. A drawer closes on it. */
	let switches = $state(0);
	setViewSwitches(() => switches);
	/** Whether this page's own button opened the calculator: then the way back is the browser's Back. */
	let openedHere = false;
	let heading: HTMLElement | undefined = $state();

	$effect(() => {
		view = viewOf(location.hash);
		const changed = () => {
			const next = viewOf(location.hash);
			if (next === view) return;
			view = next;
			switches += 1;
			toTop();
		};
		window.addEventListener('hashchange', changed);
		return () => window.removeEventListener('hashchange', changed);
	});

	/** Once the view that opened is drawn, its top is in the window and the focus is on the heading. */
	async function toTop() {
		await tick();
		// A frame later, so a host's own scrolling on Back (SvelteKit restores where the page was) is done first.
		requestAnimationFrame(() => {
			heading?.scrollIntoView({ block: 'start' });
			heading?.focus({ preventScroll: true });
		});
	}

	function openCalculator() {
		openedHere = true;
		location.hash = CALCULATOR_HASH;
	}

	function openIntroduction() {
		if (openedHere) history.back();
		else location.hash = '';
	}

	// While the browser prints, the charts are drawn at a width that fits a sheet. The browser says
	// so twice over: by an event, and by the print media query. The change is drawn at once, before
	// the browser lays the sheet out.
	let printing = $state(false);
	setPaper(() => printing);

	function onPrint(now: boolean) {
		if (printing === now) return;
		printing = now;
		flushSync();
	}

	$effect(() => {
		const media = window.matchMedia('print');
		const changed = (event: MediaQueryListEvent) => onPrint(event.matches);
		media.addEventListener('change', changed);
		return () => media.removeEventListener('change', changed);
	});

	// Step 12 of the simple version (the owner's option D, 2026-11-23): on a wide screen there is one
	// scroll. The drawer moves with the page, its band held below the header, and beside it the
	// results hold their chart, its point lines and the today's-dollars line at the top of the
	// window, until the drawer ends. How much is held is measured (`holdMode`, the owner, 2026-11-24):
	// all of it if it fits the window below the header, the chart alone if only that fits, or nothing.
	// It is decided here and drawn by classes on `.tt-frame`; none of it sets a style attribute.
	let frame: HTMLElement | undefined = $state();
	let holdFits = $state<HoldMode>('none');
	/** Whether the held part is pinned now, with the line above it gone under it: its shadow shows. */
	let heldNow = $state(false);
	// Step 14 (the owner, 2026-11-25): whether the drawer is in two columns, decided while it is open;
	// the last answer is kept while it is closed, so it slides out in the layout it had. In two columns
	// nothing in the results is held. Step 18c (the owner, 2026-11-26): decided by the window alone
	// (`twoColumns`), never by the drawer's content. Step 14 measured the drawer's halves, so a note
	// growing as the salary sacrifice was dragged put the drawer in one column, the slider moved from
	// under the pointer, the figure jumped back, and the drawer flickered; and step 18b's fix still
	// decided afresh on a frequency or form switch, which put it in one column for no reason a visitor
	// could see.
	let wholeFits = $state(false);
	const whole = $derived(wholeFits && !printing && view === 'calculator');
	// Step 18b: a two-column drawer taller than the window below the header moves with the page instead
	// of being held (`wholeHeld`), so its last lines can be scrolled to; not decided while a slider is
	// pressed, nor is the hold mode of step 12.
	let wholeHeldNow = $state(true);
	const wholeLoose = $derived(whole && !wholeHeldNow);
	/** Whether a slider in the drawer is pressed now. Not state: read by the measures only. */
	let sliderPressed = false;

	/** A press on a slider in the drawer: the layout is held as it is until the press ends. */
	function onDrawerPress(event: PointerEvent) {
		if (!(event.target as Element).closest('.tt-slider')) return;
		sliderPressed = true;
		const id = event.pointerId;
		const end = (e: Event) => {
			if (e instanceof PointerEvent && e.type !== 'pointerleave' && e.pointerId !== id) return;
			window.removeEventListener('pointerup', end, true);
			window.removeEventListener('pointercancel', end, true);
			document.removeEventListener('pointerleave', end);
			sliderPressed = false;
			tick().then(measureAll);
		};
		window.addEventListener('pointerup', end, true);
		window.addEventListener('pointercancel', end, true);
		// bits-ui also ends its press when the pointer leaves the document.
		document.addEventListener('pointerleave', end);
	}
	// Listened for on the drawer from here, not in the markup: it only notes a press, it is no control.
	$effect(() => {
		const drawer = root?.querySelector<HTMLElement>('[data-column="controls"]');
		if (!drawer) return;
		drawer.addEventListener('pointerdown', onDrawerPress);
		return () => drawer.removeEventListener('pointerdown', onDrawerPress);
	});
	const holding = $derived<HoldMode>(drawerOpen && outcome.ok && !printing && view === 'calculator' && !whole ? holdFits : 'none');
	// Step 15 (the owner, 2026-11-25): while all of the result is held in one column, the chart is
	// drawn taller, so the held part fills the window, less one spare line of the point lines
	// (`heldChartHeight`). It is worked out afresh only when the window's size, the drawer, the hold
	// mode or the chart's width changes (`chartFor` records the last of these); between them it is
	// kept, so dragging a field never moves it, and only made shorter if the lines grow past the
	// spare line (`keptChartHeight`). The hold mode is always decided from the chart's own height for
	// its width, never the taller one, so the two cannot feed each other.
	let chartTall = $state<number | null>(null);
	let chartFor = '';

	/** The drawer's band is shown on a wide screen only, so it says whether the screen is wide. */
	function wide(): boolean {
		const band = root?.querySelector<HTMLElement>('.tt-drawer-top');
		return !!band && getComputedStyle(band).display !== 'none';
	}

	/** The foot of the host's fixed header in the window: the band's `top`, which is the header's height. */
	function headerLine(): number {
		const band = root?.querySelector<HTMLElement>('.tt-drawer-top');
		return band ? parseFloat(getComputedStyle(band).top) || 0 : 0;
	}

	const resultsPart = (selector: string) => root?.querySelector<HTMLElement>(`[data-column="results"] ${selector}`) ?? null;

	function measureHold() {
		const chart = resultsPart('[data-hold] .tt-simple');
		const lines = resultsPart('[data-hold-lines]');
		const drawing = resultsPart('[data-hold] .tt-simple svg[viewBox]');
		// Step 18b: while a slider is pressed the hold mode and the chart's height stay as they are.
		if (sliderPressed) return;
		if (!chart || !lines || !drawing || !wide()) {
			holdFits = 'none';
			chartTall = null;
			chartFor = '';
			return;
		}
		// The chart's own height for its width, and how much taller it is drawn now (step 15): the
		// heights the hold is decided from are the chart's own, with what it grew taken off.
		const width = Number(drawing.getAttribute('width'));
		const own = simpleChartHeight(width);
		const grown = Number(drawing.getAttribute('height')) - own;
		const chartHeight = chart.getBoundingClientRect().height + parseFloat(getComputedStyle(chart).marginTop) - grown;
		const all = chartHeight + lines.getBoundingClientRect().height;
		const header = headerLine();
		const line = lines.querySelector('li, p');
		const row = line ? parseFloat(getComputedStyle(line).lineHeight) || 0 : 0;
		holdFits = holdMode({ window: window.innerHeight, header, chart: chartHeight, all, reading: READING_ROWS * row });
		sizeHeldChart({ width, around: all - own, header, reserve: row });
		checkHeld();
	}

	/** The held chart's height (step 15): afresh after an event, kept between them. */
	function sizeHeldChart({ width, around, header, reserve }: { width: number; around: number; header: number; reserve: number }) {
		const event = `${window.innerWidth} x ${window.innerHeight}, ${drawerOpen ? 'open' : 'closed'}, ${holding}, ${width}`;
		if (holding !== 'all') {
			chartTall = null;
			chartFor = event;
			return;
		}
		if (event !== chartFor || chartTall === null) {
			chartTall = heldChartHeight({ window: window.innerHeight, header, around, reserve, width });
			chartFor = event;
		} else {
			chartTall = keptChartHeight({ current: chartTall, window: window.innerHeight, header, around, width });
		}
	}

	/**
	 * Whether the drawer is in two columns (step 18c), by the window alone (`twoColumns`): the width the
	 * results would keep beside it and the window's height below the header, never the drawer's content.
	 * The one-column drawer's width is read from the frame's drawer column (halved while it is in two
	 * columns), with the part reaching over the host's margin (`gutter`). Only while the drawer is open
	 * on a wide screen: closed, its column has no width, and the last answer is kept so it slides out in
	 * the layout it had. The halves are still measured, for whether two columns are held at the top or
	 * move with the page (`wholeHeld`, step 18b), which is not decided while a slider is pressed.
	 */
	function measureDrawer() {
		if (!wide()) {
			wholeFits = false;
			return;
		}
		const drawer = root?.querySelector<HTMLElement>('[data-column="controls"]');
		const halves = drawer ? [...drawer.querySelectorAll<HTMLElement>(':scope > section')] : [];
		if (!drawerOpen || !drawer || !frame || !heading || halves.length !== 2) return;
		const columns = getComputedStyle(frame).gridTemplateColumns.split(' ').map(parseFloat);
		const gutter = -parseFloat(getComputedStyle(drawer).marginRight) || 0;
		const gap = parseFloat(getComputedStyle(frame).columnGap) || 0;
		if (columns.length !== 2 || !(columns[1] > 0)) return;
		const one = (columns[1] + gutter) / (frame.classList.contains('tt-whole') ? 2 : 1);
		const header = headerLine();
		const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
		wholeFits = twoColumns({
			window: window.innerHeight,
			header,
			rem,
			results: resultsBeside({ frame: columns[0] + gap + columns[1], gap, drawer: one, gutter }),
			text: parseFloat(getComputedStyle(heading).maxWidth)
		});
		if (sliderPressed) return;
		wholeHeldNow = wholeHeld({ window: window.innerHeight, header, rem, halves: halves.map((half) => half.getBoundingClientRect().height) });
	}

	/** The element that is held: the part with its lines, or the chart alone. */
	const heldElement = () => (holding === 'all' ? resultsPart('[data-held]') : holding === 'chart' ? resultsPart('[data-chart-room] > .tt-simple') : null);

	function checkHeld() {
		const held = heldElement();
		const above = resultsPart('[data-line="scenario"]');
		heldNow = !!held && !!above && isHeld(held.getBoundingClientRect().top, headerLine(), above.getBoundingClientRect().bottom);
	}

	/** Both measures: the drawer's layout first (step 14), then what the results hold (step 12). */
	function measureAll() {
		measureDrawer();
		measureHold();
	}

	// Measured again whenever the run, the drawer, the view or the drawer's layout changes, whenever
	// the chart or its lines change size (a wider window draws a taller chart; a run has its own
	// lines), whenever the drawer or either of its halves does (step 14: a field's note, the salary
	// line, a form switched, the empty state), and on a resize.
	$effect(() => {
		void outcome.ok;
		void drawerOpen;
		void view;
		void whole;
		let observer: ResizeObserver | undefined;
		tick().then(() => {
			measureAll();
			const drawer = root?.querySelector<HTMLElement>('[data-column="controls"]');
			const parts = [resultsPart('[data-hold] .tt-simple'), resultsPart('[data-hold-lines]'), drawer, ...(drawer?.querySelectorAll<HTMLElement>(':scope > section') ?? [])].filter((el): el is HTMLElement => !!el);
			if (parts.length === 0) return;
			observer = new ResizeObserver(() => measureAll());
			for (const part of parts) observer.observe(part);
		});
		return () => observer?.disconnect();
	});

	$effect(() => {
		let frameAsked = 0;
		const scrolled = () => {
			if (frameAsked) return;
			frameAsked = requestAnimationFrame(() => {
				frameAsked = 0;
				checkHeld();
			});
		};
		window.addEventListener('scroll', scrolled, { passive: true });
		window.addEventListener('resize', measureAll);
		return () => {
			window.removeEventListener('scroll', scrolled);
			window.removeEventListener('resize', measureAll);
			cancelAnimationFrame(frameAsked);
		};
	});

	/** The first block of the results column whose foot is still below the header, and where its top is. */
	function placeInResults(): { el: Element; top: number } | null {
		const line = headerLine();
		for (const el of root?.querySelectorAll('[data-column="results"] :is(h2, h3, p, li, figure, table)') ?? []) {
			const box = el.getBoundingClientRect();
			if (box.height > 0 && box.bottom > line + 1) return { el, top: box.top };
		}
		return null;
	}

	/**
	 * Keep a block where it was in the window while the layout settles: at once (the held part's room
	 * goes), and each time the results column changes size in the next 1.2 s (the grid lets the
	 * drawer's column go after the slide, then the chart redraws at the new width), seen by a
	 * `ResizeObserver` before the frame is drawn. Only what the layout moved is made up, measured in
	 * the page, not the window, so a scroll by the visitor meanwhile is never undone. Opening the
	 * drawer again ends it.
	 */
	let keeping: ResizeObserver | null = null;
	function keepPlace(anchor: { el: Element; top: number }, scrolledBefore: number) {
		keeping?.disconnect();
		let inPage = anchor.top + scrolledBefore;
		const put = () => {
			const now = anchor.el.getBoundingClientRect().top + window.scrollY;
			const moved = now - inPage;
			if (Math.abs(moved) > 0.5) window.scrollBy({ top: moved, behavior: 'instant' });
			inPage = now;
		};
		put();
		const column = root?.querySelector<HTMLElement>('[data-column="results"]');
		if (!column) return;
		const observer = new ResizeObserver(put);
		keeping = observer;
		observer.observe(column);
		setTimeout(() => observer.disconnect(), 1200);
	}

	/**
	 * Focus is never hidden (WCAG 2.4.11, the owner, 2026-11-24). With one scroll, the host's header,
	 * the drawer's held band and the held results part each sit over what passes under them. One frame
	 * after the focus moves inside the calculator (Tab, a "Still to set" link, or this file's own
	 * script), the page is scrolled, at once, so the focused element rests wholly below whatever is
	 * held over its column and inside the window. The fields' `scroll-margin` (in the wide-screen
	 * rules) does the same where a browser honours it; this covers the rest.
	 */
	function unhideFocus(el: HTMLElement) {
		if (document.activeElement !== el || view !== 'calculator' || !wide() || !frame?.contains(el)) return;
		const box = el.getBoundingClientRect();
		if (box.height === 0 && box.width === 0) return;
		const line = headerLine();
		let clear = line;
		const heldOver = (cover: Element | null) => {
			// A cover never hides what is in it ("Close" is in the band it lies on).
			if (!cover || cover.contains(el)) return;
			const span = cover.getBoundingClientRect();
			if (span.top <= line + 1 && span.bottom > line) clear = Math.max(clear, span.bottom);
		};
		const drawer = el.closest('[data-column="controls"]');
		// "Close" lies over the part headings' band, on a layer of its own: nothing in the drawer covers it.
		if (drawer) {
			if (!el.closest('.tt-drawer-top')) for (const band of drawer.querySelectorAll('.tt-drawer-top, section > h2')) heldOver(band);
		} else {
			const button = root?.querySelector('.tt-drawer-open');
			if (button && !button.contains(el)) heldOver(button);
			const held = heldNow ? heldElement() : null;
			if (held && !held.contains(el)) {
				const span = held.getBoundingClientRect();
				if (box.top < span.bottom && box.bottom > span.top && box.left < span.right && box.right > span.left) {
					// Above the held part in the page (the row of ways back): bring it just below the
					// header; the held part goes back to its own place below it.
					if (el.compareDocumentPosition(held) & Node.DOCUMENT_POSITION_FOLLOWING) {
						window.scrollBy({ top: box.top - line - 8, behavior: 'instant' });
						return;
					}
					clear = Math.max(clear, span.bottom);
				}
			}
		}
		const by = unhide(box, clear, window.innerHeight);
		if (by !== 0) window.scrollBy({ top: by, behavior: 'instant' });
	}

	function onFocusIn(event: FocusEvent) {
		const el = event.target;
		if (el instanceof HTMLElement) requestAnimationFrame(() => unhideFocus(el));
	}

	// A screen reader hears the lines under the chart once a figure has stopped moving, not on every
	// step of a slider (step 4: they took the place of the headline).
	// Step 11 (2026-11-23): while figures are still to set, it hears how many are set, in the phone
	// bar's words ("3 of 10 figures set."), the same way: once the figure has stopped moving, so a
	// figure typed key by key is heard once. The words change only when the count does, and the same
	// words are not heard again. Nothing is said on arrival: only once the count has first changed.
	let announced = $state('');
	/** How many figures were set when the page arrived, and whether the count has changed since. */
	let arrivalCount: number | null = null;
	let countMoved = false;
	$effect(() => {
		let sentence = '';
		if (outcome.ok) sentence = describeChart(outcome.chart, entered as Parameters<typeof describeChart>[1], 'own').lines.map((line) => line.text).join(' ');
		else if (missing.length > 0) {
			const set = figuresSet(entry);
			arrivalCount ??= set;
			if (set !== arrivalCount) countMoved = true;
			if (countMoved) sentence = TEXT.results.bar.missing(set, NEEDED_FIELDS.length);
		}
		const timer = setTimeout(() => (announced = sentence), 700);
		return () => clearTimeout(timer);
	});
</script>

<svelte:window onbeforeprint={() => onPrint(true)} onafterprint={() => onPrint(false)} />

<svelte:head>
	{#if !local}<title>{title ?? page.docTitle}</title>{/if}
</svelte:head>

{#snippet payOften()}
	<fieldset class="tt-often tt-screen" onchange={paidChanged}>
		<legend>{TEXT.pay.legend}</legend>
		{#each FREQUENCIES as option (option)}
			<label><input type="radio" name="tt-frequency" id="tt-frequency-{option}" value={option} bind:group={frequency} /> {TEXT.pay.options[option]}</label>
		{/each}
	</fieldset>
{/snippet}

<div class="tt" bind:this={root} data-tool="mortgage-vs-super" data-open-view={view}>
	<div class="tt-inner" class:tt-shut={!drawerOpen}>
		<!-- Step 10 of the simple version: on a wide screen, in the calculator, this is the one grid that
		     holds the heading, the results and the drawer, so the drawer starts level with the heading. -->
		<div class="tt-frame" bind:this={frame} class:tt-hold-all={holding === 'all'} class:tt-hold-chart={holding === 'chart'} class:tt-is-held={holding !== 'none' && heldNow} class:tt-whole={whole} class:tt-whole-loose={wholeLoose} onfocusin={onFocusIn}>
		<div class="tt-intro">
			<!-- What sits above the heading: the offline file's note, then the row of ways back. -->
			<div class="tt-above">
				{#if local}<LocalNote release={local.release} />{/if}
				<!-- The row of ways back (step 10, the owner, 2026-11-23), like a breadcrumb: the host's own
				     link, if it gave one, then, in the calculator, "Back to the introduction". Off paper. With
				     no host link the introduction has no row at all. -->
				<div class="tt-crumbs tt-screen" data-block="crumbs" class:tt-crumbs-none={!crumb && view !== 'calculator'}>
					{#if crumb}{@render crumb()}{/if}
					<!-- The calculator, first part: the way back. -->
					<span class="tt-view tt-crumb-back" data-view="calculator" data-part="back" class:tt-view-off={view !== 'calculator'}>
						{#if crumb}<svg class="tt-crumb-slash" viewBox="0 0 12 20" aria-hidden="true" focusable="false"
								><path d="M9 3 3 17" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" /></svg
							>{/if}
						<button type="button" class="tt-link tt-back" data-block="back" onclick={openIntroduction}>{TEXT.views.back}</button>
					</span>
				</div>
			</div>
			<h1 tabindex="-1" bind:this={heading}>{page.heading}</h1>
			{#if record}<p class="tt-record tt-paper">{record}</p>{/if}

			<!-- The introduction, first part. On paper: the opening, the trail lines and the snapshot. -->
			<div class="tt-view" data-view="intro" data-part="words" class:tt-view-off={view !== 'intro'}>
				{#each page.opening as paragraph (paragraph)}
					<p class="tt-lead">{paragraph}</p>
				{/each}
				<!-- The trail lines (step 16 of the simple version, the owner, 2026-11-25; the third, the optional
				     cushion trail, since the offset cushion): a list whose
				     bullet is the trail's own dot, the super trail's blue, the offset trail's orange and
				     the cushion trail's plum, as the
				     point lines under a chart have theirs (`ChartWords.svelte`), hidden from screen readers.
				     The lines are drawn alike but for the dot's colour (RG 36.24). "Everything else ..."
				     follows as a paragraph of its own, with no bullet. `role="list"`: with its bullets set to
				     none, Safari would otherwise not announce it as a list. -->
				<ul class="tt-trails" data-block="trails" role="list">
					{#each page.trails as trail, n (trail.lead)}
						<li class="tt-trail" data-trail={TRAIL_LINES[n]}
							><span class="tt-trail-bullet" aria-hidden="true">{POINT_DOT}</span><span class="tt-trail-text"
								><strong>{trail.lead}</strong> {trail.text}</span
							></li
						>
					{/each}
				</ul>
				<p class="tt-trail">{page.trailsBoth}</p>
				<!-- A second way in, above the examples: they are long on a phone. What the button at the foot does. -->
				<button type="button" class="tt-link tt-early tt-screen" data-block="start-early" onclick={openCalculator}>{TEXT.views.startEarly}</button>
				<!-- The simple version, step 4: the examples on the chart, with their words. -->
				<ExampleCharts />
				<!-- Step 5 of the simple version: the way into the walk, the results of the examples part by part. -->
				<Explainer portalTo={root} />
				<p>{page.snapshot}</p>
				<p class="tt-privacy tt-screen" data-block="privacy">{privacy ?? (local ? TEXT.local.privacy : page.privacy)}</p>
			</div>

			<!-- The introduction, second part: the way in. -->
			<div class="tt-view tt-screen" data-view="intro" data-part="start" class:tt-view-off={view !== 'intro'}>
				<button type="button" class="tt-start" data-block="start" onclick={openCalculator}>{TEXT.views.start}</button>
			</div>

			<!-- The introduction, third part (step 10 of the simple version, the owner, 2026-11-23): "Before
			     you start", below the way in. On screen it is set as the calculator's copy is (`tt-quiet`),
			     but for the lawful statement, which keeps the body colour: here it is the one copy near the
			     examples. On paper it is where it has always been, after the words: the way in is off
			     paper, and the sheet's look is unchanged. -->
			<div class="tt-view" data-view="intro" data-part="before" class:tt-view-off={view !== 'intro'}>
				<!-- The purpose, the limitations and the lawful statement, on the introduction and on paper.
				     Since step 8 of the simple version the calculator shows its own copy after the results, on
				     screen only. -->
				<div class="tt-before tt-quiet" data-block="before">
					<h2>{page.before.heading}</h2>
					{#each page.before.items as item (item.lead)}
						<p><strong>{item.lead}</strong> {item.text}</p>
					{/each}
					<!-- Step 5u (the owner, 2026-11-16): the four access rules, typed once in page-text.ts. -->
					<p class="tt-access-heading" data-block="access"><strong>{page.before.access.heading}</strong></p>
					<ul class="tt-access" data-access>
						{#each page.before.access.items as item (item)}
							<li>{item}</li>
						{/each}
					</ul>
					<p class="tt-lawful" data-lawful>{LAWFUL_STATEMENT}</p>
				</div>
			</div>
		</div>

		<!-- The calculator, second part: the fields and everything worked out from them. -->
		<div class="tt-view" data-view="calculator" data-part="work" class:tt-view-off={view !== 'calculator'}>
			<div class="tt-work">
				<div class="tt-fields" id="tt-controls" data-column="controls">
					<!-- Step 8 of the simple version: the drawer's way to close, on a wide screen only. -->
					<div class="tt-drawer-top tt-screen">
						<button type="button" class="tt-link" data-block="drawer-close" bind:this={closeButton} onclick={closeDrawer}>{TEXT.drawer.close}</button>
					</div>
					<section aria-labelledby="tt-yours-heading">
						<h2 id="tt-yours-heading">{TEXT.common.yours.heading}</h2>
						<p class="tt-group-intro tt-screen">{TEXT.common.yours.intro}</p>
						{#each yours as spec (spec.id)}
							{#if spec.id === 'birthMonth'}
								<BirthMonthField {spec} label={labelOf(spec)} bind:value={birthMonth} today={entry.today} portalTo={root} />
							{:else if spec.id === 'takeHome' && payForm === 'salary'}
								<Field
									spec={SALARY_FIELD}
									label={labelOf(spec)}
									words={TEXT.payForm.salary}
									range={sliderRange(SALARY_FIELD, rangeFacts)}
									bind:value={salary}
									portalTo={root}
									above={payOften}
									hintSwitch={toTakeHome}
								/>
							{:else if spec.id === 'extraPerYear' && extraForm === 'spare'}
								<Field
									spec={extraField}
									label={labelOf(spec)}
									words={TEXT.extraForm.spare}
									range={sliderRange(extraField, rangeFacts)}
									bind:value={spare}
									portalTo={root}
									notes={extraNotes}
									hintSwitch={toYear}
								/>
								{#if extraPaper}<p class="tt-paper tt-extra-paper" data-block="extra-paper">{extraPaper}</p>{/if}
							{:else}
								<Field
									{spec}
									label={labelOf(spec)}
									range={sliderRange(spec, rangeFacts)}
									bind:value={values[spec.id]}
									portalTo={root}
									notes={spec.id === 'extraPerYear' ? extraNotes : []}
									above={spec.id === 'takeHome' ? payOften : undefined}
									hintSwitch={spec.id === 'takeHome' ? toSalary : spec.id === 'extraPerYear' ? toSpare : null}
								/>
							{/if}
							{#if spec.id === 'existingSacrificePerYear' && worked.state !== 'hidden'}
								<div class="tt-salary" data-block="salary" data-state={worked.state}>
									{#if worked.state === 'notYet'}
										<p class="tt-salary-line">{TEXT.salary.notYet}</p>
									{:else if worked.state === 'workedBack'}
										<p class="tt-salary-line">{TEXT.salary.workedBack(worked.salary)}</p>
									{:else if values.takeHome !== null && frequency !== null}
										<p class="tt-salary-line">{TEXT.problems.SALARY_NOT_FOUND(values.takeHome, frequency, FACTS)}</p>
									{/if}
								</div>
							{/if}
						{/each}
					</section>

					<section aria-labelledby="tt-assumptions-heading-fields">
						<h2 id="tt-assumptions-heading-fields">{TEXT.common.assumptions.heading}</h2>
						<p class="tt-group-intro tt-screen">{TEXT.common.assumptions.intro}</p>
						<p class="tt-group-intro tt-paper">{TEXT.common.assumptions.paperIntro}</p>
						{#each assumptions as spec (spec.id)}
							<Field {spec} label={labelOf(spec)} range={sliderRange(spec, rangeFacts)} bind:value={values[spec.id]} portalTo={root} />
						{/each}
					</section>

					<div class="tt-bar tt-screen" data-block="bar" data-state={bar.state}>
						<span>{bar.text}</span>
						<button type="button" class="tt-link" onclick={goToResults}>{bar.link}</button>
					</div>
				</div>

				<!-- While a figure is still to set (step 9 of the simple version), the column shows only what
				     is still to set and "Before you start" on screen (`tt-empty`, rules at the foot of this file). -->
				<div class="tt-results-col" class:tt-empty={missing.length > 0} data-column="results">
					<!-- Step 8 of the simple version: the way to open the drawer, while it is closed, on a wide screen only.
					     Since step 10 the drawer is closed on arrival, so this is the first thing to press: a button
					     with an outline, not an underlined link. -->
					{#if !drawerOpen}
						<div class="tt-drawer-open tt-screen">
							<button type="button" class="tt-outline" data-block="drawer-open" aria-controls="tt-controls" aria-expanded="false" bind:this={openButton} onclick={openDrawer}>{TEXT.drawer.open}</button>
						</div>
					{/if}
					<Results part="head" {entry} {entered} {outcome} chartHeight={holding === 'all' ? chartTall : null} onGoTo={goTo} />
					<!-- Step 12 of the simple version: what follows the held part, in one box, so while the result is
					     held beside the open drawer it starts below the drawer's end. The order is as before. -->
					<div class="tt-after" data-part="after">
					<Results part="more" {entry} {entered} {outcome} />
					<!-- The statements and, until step 20, "How this calculator works" (step 8b of the simple
					     version). Since step 16 (the owner, 2026-11-25) they follow "About this run" directly, and "Before you start"
					     ends the results column. Paper is as before: the copy below is off paper. Inside the
					     column, the drawer beside it stays in the window to the end of the calculator. -->
					<Statements {entry} />
					<!-- Step 20 of the simple version (the owner, 2026-11-28): "How this calculator works" is on
					     screen at the end of the walk's Example 1 tab. This copy is for paper only, where it has
					     always printed, after the rules. -->
					<HowItWorks place="paper" />
					<!-- "Before you start" on the calculator, after the results (step 8 of the simple version): the
					     same words as the introduction's, in smaller and lighter text. On screen only: paper has the
					     introduction's, in its place. Since step 16 it is last in the column. It holds nothing that
					     takes the focus, so the order of the keyboard is as before.
					     Step 20 (the owner, 2026-11-28): once there are results it is "About this calculator", with
					     only the purpose and the limitations (ASIC Instrument 2022/603, 7(1)(f)(i)); the lawful
					     statement is then in the results' own statements, and "When super can be used" is left
					     out of this copy. With no results (empty, a figure still to set, or a run refused) it is
					     as it was, lawful statement and all: a refused run draws no statements under a chart.
					     Step 21 (the ASIC check, approved by the owner 2026-11-28): with results it is
					     in the page's normal text colour and size, not the quieter `tt-quiet` (7(1)(f)(i): the
					     statements clear and prominent), and "What it is not." ends "They are listed above.", the
					     limitations being above it (`aboutItems`). With no results it keeps the quiet look. -->
					<div class="tt-before-again tt-screen" class:tt-quiet={!outcome.ok} data-block="before-calculator">
						<h2>{outcome.ok ? page.before.withResults : page.before.heading}</h2>
						{#each outcome.ok ? page.before.aboutItems : page.before.items as item (item.lead)}
							<p><strong>{item.lead}</strong> {item.text}</p>
						{/each}
						{#if !outcome.ok}
							<p class="tt-access-heading"><strong>{page.before.access.heading}</strong></p>
							<ul class="tt-access">
								{#each page.before.access.items as item (item)}
									<li>{item}</li>
								{/each}
							</ul>
							<p class="tt-lawful">{LAWFUL_STATEMENT}</p>
						{/if}
					</div>
					</div>
				</div>
			</div>
		</div>
		</div>

		<p class="tt-sr tt-screen" aria-live="polite" data-announce>{announced}</p>
	</div>
</div>

<style>
	.tt {
		/* The host's colours, by the shadcn token names, with plain ones to fall back on. */
		--tt-bg: var(--background, #fff);
		--tt-fg: var(--foreground, #111);
		--tt-muted: var(--muted-foreground, #595959);
		--tt-line: var(--border, #d9d9d9);
		--tt-soft: var(--muted, #f4f4f4);
		/* The trails on every chart, the third one's only with a cushion. A host can set its own; the dark
		   steps are #3987e5, #d95926 and #d67cab. The orange was #eb6834 in light until the shaded years
		   were measured: it was 2.78:1 on them, under WCAG 1.4.11's 3:1. */
		--tt-super: var(--tt-super-colour, #2a78d6);
		--tt-offset: var(--tt-offset-colour, #d95926);
		--tt-cushion: var(--tt-cushion-colour, #a23a78);
		/* What a button does under the pointer (step 10 of the simple version, the owner, 2026-11-23):
		   the fills it takes on hover and while pressed, mixed from the two colours above so they hold in
		   light and in dark; how long a change of colour takes; how far a pressed button moves down. The
		   last two are none when the visitor asks for less motion (at the foot of this file). Set here,
		   on the outer element, so the drawers moved to it have them too. */
		--tt-hover: color-mix(in oklab, var(--tt-fg) 7%, var(--tt-bg));
		--tt-press: color-mix(in oklab, var(--tt-fg) 14%, var(--tt-bg));
		--tt-fill-hover: color-mix(in oklab, var(--tt-fg) 84%, var(--tt-bg));
		--tt-fill-press: color-mix(in oklab, var(--tt-fg) 70%, var(--tt-bg));
		--tt-ease: 120ms;
		--tt-nudge: 1px;
		/* The walk's explanation boxes (step 13 of the simple version, the owner, 2026-11-24): a
		   filled box, a warm sand mixed into the page colour. On white it is #f6f1e8; on a dark
		   page the same warm tint. Neither trail's colour. Set here so the moved walk has it. */
		--tt-note: color-mix(in oklab, #d2ba8d 20%, var(--tt-bg));
		/* B's dot inside those boxes (the owner, 2026-11-24): #d95926 whatever orange a host sets, because
		   a lighter one can fall under step 11's 3:1 for a point's dot on the box (WCAG 1.4.11). It is
		   3.45:1 on the box in light, and 3.82:1 on the dark box. */
		--tt-offset-on-note: #d95926;
		color: var(--tt-fg);
		font-size: 1rem;
		line-height: 1.5;
		text-align: left;
	}
	.tt :global(*) {
		box-sizing: border-box;
	}
	/* The container sits on an inner element, and the drawers of "About this figure" and the walk are
	   moved to the outer one: some browsers make a container the frame for anything fixed inside it,
	   and those drawers are fixed to the window. For the same reason the controls drawer is never
	   fixed: it is a column of the calculator's grid (step 8b; since step 12 an ordinary one, moving
	   with the page, its band and the held results sticky).
	   The drawer's width on a wide screen, the results' widest, and how long the drawer takes to
	   slide in or out (none when the visitor asks for less motion, at the foot of this file).
	   Step 11 (the owner, 2026-11-23): the drawer is wider on a wide window, 420 px up to a window of
	   about 1,312, then 32% of the window, at most 640 (was 26%, at most 520): 420 at 1,280, 512 at
	   1,600, 640 at 2,400. The results stay at least 46rem wide from a 1,280 window up. */
	.tt-inner {
		container-type: inline-size;
		container-name: tt;
		--tt-drawer: clamp(420px, 32vw, 640px);
		--tt-results-max: 68.75rem;
		--tt-slide: 200ms;
	}
	h1 {
		margin: 0;
		font-size: 1.75rem;
		font-weight: 700;
		line-height: 1.2;
		/* Below a host's fixed header when a view opens and the heading is scrolled to the top. */
		scroll-margin-top: var(--tt-sticky-top, 1rem);
	}
	/* The focus is put on the heading as a view opens; it is outlined when the keyboard moved it. */
	h1:focus {
		outline: none;
	}
	h1:focus-visible {
		outline: 2px solid var(--tt-fg);
		outline-offset: 4px;
	}
	h2 {
		margin: 0;
		font-size: 1.25rem;
		font-weight: 700;
	}
	p {
		margin: 0.75rem 0 0;
	}
	.tt-intro {
		max-width: 46rem;
	}
	.tt-lead {
		font-size: 1.0625rem;
	}
	.tt-record {
		font-size: 0.9375rem;
	}
	/* The trail lines (step 16 of the simple version): the point lines' look (`ChartWords.svelte`),
	   the bullet in a gutter of its own so a line that wraps starts where its text starts, and half a
	   line after each (the paragraph after the list keeps its own 0.75rem). The lines share every
	   rule but the dot's colour. */
	.tt-trails {
		margin: 0.75rem 0 0;
		padding: 0;
		list-style: none;
	}
	.tt-trails li {
		display: grid;
		grid-template-columns: 1.25em minmax(0, 1fr);
		margin: 0;
	}
	.tt-trails li + li {
		margin-top: 0.75rem;
	}
	.tt-trail-text {
		display: block;
		min-width: 0;
	}
	/* The trails' colours, as the chart's marks and the point lines' bullets have them. */
	.tt-trails li[data-trail='super'] .tt-trail-bullet {
		color: var(--tt-super, #2a78d6);
	}
	.tt-trails li[data-trail='offset'] .tt-trail-bullet {
		color: var(--tt-offset, #d95926);
	}
	.tt-trails li[data-trail='cushion'] .tt-trail-bullet {
		color: var(--tt-cushion, #a23a78);
	}
	.tt-privacy {
		padding: 0.6rem 0.75rem;
		border-left: 3px solid var(--tt-fg);
		background: var(--tt-soft);
		font-size: 0.9375rem;
	}
	.tt-before {
		margin-top: 1.25rem;
		padding: 1rem;
		border: 1px solid var(--tt-fg);
		border-radius: 0.5rem;
	}
	.tt-before h2 {
		font-size: 1.0625rem;
	}
	.tt-lawful {
		font-weight: 600;
	}
	.tt-access-heading {
		margin-bottom: 0.25rem;
	}
	.tt-access {
		margin: 0 0 0.75rem;
		padding-left: 1.25rem;
		list-style: disc;
	}
	.tt-access li + li {
		margin-top: 0.25rem;
	}
	/* The row of ways back above the heading (step 10): the host's link, then a slash drawn in the
	   muted colour, then "Back to the introduction". The slash and the button wrap together. With no
	   host link and the introduction open, the row is not drawn. */
	.tt-crumbs {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		column-gap: 0.75rem;
		margin: 0 0 0.25rem;
	}
	.tt-crumbs-none {
		display: none;
	}
	.tt-crumb-back {
		display: inline-flex;
		align-items: center;
		gap: 0.75rem;
	}
	.tt-crumb-slash {
		flex: none;
		width: 0.75rem;
		height: 1.25rem;
		color: var(--tt-muted);
	}
	/* The way in, at the foot of the introduction's words: filled, the one dark button. Since step 16
	   of the simple version (the owner, 2026-11-25) it is centred in the text column, at its own width. */
	.tt-start {
		display: block;
		width: fit-content;
		max-width: 100%;
		min-height: 2.75rem;
		margin: 1.25rem auto 0;
		padding: 0.6rem 1.25rem;
		border: 1px solid var(--tt-fg);
		border-radius: 0.375rem;
		background: var(--tt-fg);
		color: var(--tt-bg);
		font: inherit;
		font-weight: 600;
		cursor: pointer;
		transition:
			background-color var(--tt-ease),
			border-color var(--tt-ease);
	}
	/* Hover only where there is a pointer that hovers (step 10): on a touch screen a tap would leave it behind. */
	@media (hover: hover) {
		.tt-start:hover {
			border-color: var(--tt-fill-hover);
			background: var(--tt-fill-hover);
		}
	}
	.tt-start:active {
		border-color: var(--tt-fill-press);
		background: var(--tt-fill-press);
		transform: translateY(var(--tt-nudge));
	}
	.tt-start:focus-visible {
		outline: 2px solid var(--tt-fg);
		outline-offset: 2px;
	}

	.tt-work {
		margin-top: 2rem;
	}
	.tt-fields section + section {
		margin-top: 2rem;
	}
	.tt-group-intro {
		margin-top: 0.25rem;
		color: var(--tt-muted);
		font-size: 0.9375rem;
	}
	.tt-results-col {
		margin-top: 2rem;
	}
	/* "Before you start" after the results (step 8 of the simple version). Its smaller, lighter look
	   is `tt-quiet`, shared with the introduction's since step 10 (in the screen rules at the foot of
	   this file). Since step 21 only while there are no results: "About this calculator" is in the
	   page's normal text colour and size. */
	.tt-before-again {
		margin-top: 2rem;
		padding: 1rem;
		border: 1px solid var(--tt-line);
		border-radius: 0.5rem;
	}
	/* The drawer's two buttons are for a wide screen only. */
	.tt-drawer-top,
	.tt-drawer-open {
		display: none;
	}

	.tt-often {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.25rem 1rem;
		margin: 0.35rem 0 0;
		padding: 0;
		border: 0;
		font-size: 0.9375rem;
	}
	.tt-often legend {
		float: left;
		margin-right: 1rem;
		padding: 0;
		color: var(--tt-muted);
	}
	.tt-often label {
		display: inline-flex;
		align-items: center;
		gap: 0.4rem;
		min-height: 2.75rem;
		cursor: pointer;
	}
	.tt-often input {
		width: 1.15rem;
		height: 1.15rem;
		margin: 0;
		accent-color: var(--tt-fg);
	}

	.tt-salary {
		padding: 0.75rem 0;
		border-bottom: 1px solid var(--tt-line);
		font-size: 0.9375rem;
	}
	.tt-salary-line {
		margin: 0;
	}
	.tt-extra-paper {
		margin: 0;
		padding: 0.2rem 0;
		font-size: 0.9375rem;
	}
	.tt-link {
		min-height: 2.75rem;
		padding: 0;
		border: 0;
		background: none;
		color: var(--tt-fg);
		font: inherit;
		font-weight: 600;
		text-decoration: underline;
		text-underline-offset: 2px;
		white-space: nowrap;
		cursor: pointer;
		border-radius: 2px;
		transition:
			background-color var(--tt-ease),
			box-shadow var(--tt-ease);
	}
	/* The way in above the examples: on a line of its own, at the text's left. */
	.tt-early {
		display: block;
		margin-top: 0.75rem;
	}
	/* A link-like button: a heavier line on hover (where the pointer hovers), a light fill around its
	   words while pressed. */
	@media (hover: hover) {
		.tt-link:hover {
			text-decoration-thickness: 2px;
		}
	}
	.tt-link:active {
		background: var(--tt-hover);
		box-shadow: 0 0 0 3px var(--tt-hover);
	}
	.tt-link:focus-visible,
	.tt-outline:focus-visible {
		outline: 2px solid var(--tt-fg);
		outline-offset: 2px;
	}
	/* "Your figures" (step 10): a button with an outline. */
	.tt-outline {
		min-height: 2.75rem;
		padding: 0 1rem;
		border: 1px solid var(--tt-fg);
		border-radius: 0.375rem;
		background: var(--tt-bg);
		color: var(--tt-fg);
		font: inherit;
		font-weight: 600;
		white-space: nowrap;
		cursor: pointer;
		transition: background-color var(--tt-ease);
	}
	@media (hover: hover) {
		.tt-outline:hover {
			background: var(--tt-hover);
		}
	}
	.tt-outline:active {
		background: var(--tt-press);
		transform: translateY(var(--tt-nudge));
	}

	.tt-bar {
		position: sticky;
		bottom: 0;
		z-index: 5;
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 0.75rem;
		min-height: 3.5rem;
		margin-top: 1rem;
		padding: 0.25rem 0.75rem;
		border: 1px solid var(--tt-fg);
		border-bottom: 0;
		border-radius: 0.5rem 0.5rem 0 0;
		background: var(--tt-bg);
		box-shadow: 0 -4px 12px rgb(0 0 0 / 0.08);
		font-size: 0.875rem;
		font-variant-numeric: tabular-nums;
		line-height: 1.35;
	}

	.tt-sr {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: 0;
		overflow: hidden;
		clip-path: inset(50%);
		white-space: nowrap;
	}

	/* Wide enough for two columns (step 7 of the simple version, the owner, 2026-11-21 and 22): the
	   results in one column, the controls in a drawer on the right, kept in the window while the page
	   scrolls past the results, so a control changed sits beside the chart and its lines. The markup
	   keeps the controls first, so reading, the focus and paper go in today's order; the grid only
	   places the boxes. The bar is not needed then.
	   Step 8b (the owner, 2026-11-22): the calculator runs the window's full width. The drawer is the
	   grid's right-hand column, its width `--tt-drawer` (420 to 640 px since step 11), reaching across
	   the host's right-hand margin to the window's edge; until step 12 it was sticky from below the
	   host's header to the window's foot and scrolled inside itself (since step 12 it moves with the
	   page: the rules below). It is never laid over the page, so the results, in
	   the other column, are never under it. Closed (`tt-shut`), it slides out, and once it has, the
	   grid lets its column go and the results take the whole width. Opened, the column comes back at
	   once and the drawer slides in. The results are at most 1,100 px wide, centred in their column;
	   the chart is as wide as they are, and the lines of text stay at most 46rem.
	   Step 10 (the owner, 2026-11-23): the heading and the calculator are one grid, `.tt-frame`, so the
	   drawer starts level with the heading. The boxes between them (`.tt-intro`, the calculator's part
	   and `.tt-work`) give way to their children (`display: contents`), so the grid places the row
	   above the heading, the heading, the results and the drawer by name. The drawer runs from the
	   heading's row to the end; the last row takes what the drawer adds, so the heading's row is never
	   stretched. The markup order is the same, so reading, the focus and paper are too. */
	@container tt (min-width: 62rem) {
		.tt[data-open-view='calculator'] .tt-frame {
			display: grid;
			grid-template-columns: minmax(0, 1fr) calc(var(--tt-drawer) - var(--tt-gutter-right, 0px));
			grid-template-rows: auto auto 1fr;
			grid-template-areas:
				'above .'
				'title controls'
				'results controls';
			column-gap: 2.5rem;
			transition:
				grid-template-columns 0s,
				column-gap 0s;
		}
		.tt[data-open-view='calculator'] .tt-shut .tt-frame {
			grid-template-columns: minmax(0, 1fr) 0px;
			column-gap: 0px;
			transition:
				grid-template-columns 0s var(--tt-slide),
				column-gap 0s var(--tt-slide);
		}
		.tt[data-open-view='calculator'] .tt-intro,
		.tt[data-open-view='calculator'] [data-part='work'],
		.tt[data-open-view='calculator'] .tt-work {
			display: contents;
		}
		/* The row of ways back and the heading start where the lines of text start (step 11, the
		   owner, 2026-11-23): at the left of the 46rem column centred under the chart. */
		.tt[data-open-view='calculator'] .tt-intro > :global(*) {
			width: 100%;
			max-width: 46rem;
			margin-inline: auto;
		}
		.tt[data-open-view='calculator'] .tt-above {
			grid-area: above;
		}
		.tt[data-open-view='calculator'] h1 {
			grid-area: title;
		}
		/* What is in the results column is laid out by the column's width (step 11, the owner,
		   2026-11-23): the lines of text in one column at most 46rem wide, centred under the chart, each
		   line starting at the column's left; only the results chart's drawing takes the whole width.
		   The side room is half of what the column has beyond 46rem, a percentage of the column. Step 12:
		   no box in the column is a size container any more (a size container cannot lend its rows to
		   what is in it, and the held result needs that), so the side room is each block's own margin:
		   the blocks of the two parts of the results and, in the chart's block, the scenario line, the
		   lines under the chart, and the chart's key and readout. The chart's drawing has none, so it is
		   the column's width. The rule at the top of the chart's block is drawn 46rem wide, where it was.
		   Nothing inside it is fixed to the window (the drawers are moved to the tool's outer element). */
		.tt-results-col {
			grid-area: results;
			width: 100%;
			max-width: var(--tt-results-max);
			margin: 1.5rem auto 0;
		}
		.tt-results-col :global(.tt-results > :not([data-block='chart'])),
		.tt-results-col :global([data-block='chart'] > [data-line='scenario']),
		.tt-results-col :global([data-hold-lines]),
		.tt-results-col :global([data-chart-room] > .tt-simple > :not(.tt-measure)) {
			margin-inline: max(0px, (100% - 46rem) / 2);
		}
		.tt-results-col :global([data-block='chart']) {
			border-top-color: transparent;
			background: linear-gradient(var(--tt-line), var(--tt-line)) center top / min(100%, 46rem) 1px no-repeat border-box;
		}
		.tt-results-col :global(.tt-statements),
		.tt-results-col :global(.tt-how) {
			padding-inline: max(0px, (100% - 46rem) / 2);
		}
		/* Step 12 (the owner's option D, 2026-11-23): one scroll. The drawer is an ordinary column that
		   moves with the page, as tall as its fields; it no longer scrolls on its own, so step 10's thin
		   scrollbar went with its scroll. Closed, once its slide is over, it is cut to no height
		   (`overflow: clip`, which makes no scroll box, so the band inside stays held by the page), so a
		   hidden drawer adds nothing to the page. */
		.tt-fields {
			grid-area: controls;
			align-self: start;
			/* A length, not `none`, so the closed drawer's cut can wait for the slide to end. */
			max-height: 100000px;
			margin-right: calc(-1 * var(--tt-gutter-right, 0px));
			padding: 0 1.5rem 1.5rem;
			border-left: 1px solid var(--tt-line);
			background: var(--tt-bg);
			transition:
				transform var(--tt-slide) ease,
				visibility 0s,
				max-height 0s;
		}
		.tt-shut .tt-fields {
			max-height: 0;
			overflow: clip;
			transform: translateX(100%);
			visibility: hidden;
			transition:
				transform var(--tt-slide) ease,
				visibility 0s var(--tt-slide),
				max-height 0s var(--tt-slide);
		}
		/* The band at the drawer's top, on the muted surface (the owner, 2026-11-22: the body of the
		   drawer stays on the page's background, so every line in it reads as it did). Each part's
		   heading, "Your own figures" and then "Assumptions", is a band across the drawer, held below
		   the host's header (step 12: by the page's scroll) while that part's fields pass, until the
		   next pushes it up. "Close" lies over the band's right end, on a layer of its own that is clear
		   but for the button, so no heading ever covers it. */
		.tt-drawer-top {
			position: sticky;
			top: var(--tt-header, 0px);
			z-index: 3;
			display: flex;
			justify-content: flex-end;
			align-items: center;
			height: 3.5rem;
			margin: 0 -1.5rem -3.5rem;
			padding: 0 1.5rem;
			pointer-events: none;
		}
		.tt-drawer-top .tt-link {
			padding: 0 0.25rem;
			background: var(--tt-soft);
			pointer-events: auto;
		}
		.tt-drawer-top .tt-link:active {
			background: var(--tt-press);
			box-shadow: 0 0 0 3px var(--tt-press);
		}
		.tt-fields section > h2 {
			position: sticky;
			top: var(--tt-header, 0px);
			z-index: 2;
			display: flex;
			align-items: center;
			min-height: 3.5rem;
			margin: 0 -1.5rem;
			padding: 0 6rem 0 1.5rem;
			border-bottom: 1px solid var(--tt-line);
			background: var(--tt-soft);
		}
		/* "Your figures", while the drawer is closed: kept in the window as the page scrolls. */
		.tt-drawer-open {
			position: sticky;
			top: var(--tt-header, 0px);
			z-index: 3;
			display: flex;
			padding: 0.5rem max(0px, (100% - 46rem) / 2);
			background: var(--tt-bg);
		}
		.tt-results-col :global(p),
		.tt-results-col :global(li),
		.tt-results-col :global(.tt-card),
		.tt-before-again {
			max-width: 46rem;
		}
		/* The boxed "Before you start" is the column's width, centred. */
		.tt-before-again {
			margin-inline: auto;
		}
		/* The results chart's own cap (46rem, `SimpleChart.svelte`) is lifted, so it lays itself out at
		   the column's width (F43), at most 1,100 px. Only this chart: the examples and the walk
		   keep theirs. */
		.tt-results-col :global(.tt-simple) {
			max-width: none;
		}
		/* The held part (step 12, the owner's option D, 2026-11-23). Its boxes keep their margins
		   inside them, so they are as tall held or not, and the measure (`holdMode`) cannot swing. */
		.tt-results-col :global(:is([data-held], [data-chart-room], [data-hold-lines])) {
			display: flow-root;
		}
		/* While the result is held (`tt-hold-all` or `tt-hold-chart`, set by the script only while the
		   drawer is open, a result is shown, the screen is wide and nothing is being printed), the grid
		   gives the results their own rows: "Results", the scenario line, the room the part is held in
		   (`data-hold`, beside the drawer: it takes what the drawer adds), and everything after
		   (`.tt-after`), below the drawer. The
		   results column, its first section and the chart's block each lend these rows to what is in
		   them (subgrids), so none needs `display: contents` (the section keeps its region). A held box
		   is held inside its parent's box, which ends where the drawer ends, so it lets go there. The
		   markup, its order and the centred column of text are as they were. */
		/* The calculator keeps the visitor's place itself when the drawer opens or closes (`keepPlace`,
		   `openDrawer`); the browser's own scroll anchoring would move the page a second time, so it
		   picks nothing inside the grid. */
		.tt[data-open-view='calculator'] .tt-frame {
			overflow-anchor: none;
		}
		.tt[data-open-view='calculator'] .tt-frame:is(.tt-hold-all, .tt-hold-chart) {
			grid-template-rows: auto auto auto auto 1fr auto;
			grid-template-areas:
				'above .'
				'title controls'
				'heading controls'
				'scenario controls'
				'room controls'
				'after .';
		}
		.tt-frame:is(.tt-hold-all, .tt-hold-chart) .tt-results-col {
			grid-column: 1;
			grid-row: heading-start / after-end;
			display: grid;
			grid-template-rows: subgrid;
			grid-template-columns: minmax(0, 1fr);
		}
		.tt-frame:is(.tt-hold-all, .tt-hold-chart) :global(.tt-results:not(.tt-more)) {
			grid-row: 1 / 4;
			display: grid;
			grid-template-rows: subgrid;
			grid-template-columns: minmax(0, 1fr);
		}
		.tt-frame:is(.tt-hold-all, .tt-hold-chart) :global(#tt-results-heading) {
			grid-row: 1;
		}
		.tt-frame:is(.tt-hold-all, .tt-hold-chart) :global([data-block='chart']) {
			grid-row: 2 / 4;
			display: grid;
			grid-template-rows: subgrid;
			grid-template-columns: minmax(0, 1fr);
		}
		.tt-frame:is(.tt-hold-all, .tt-hold-chart) :global([data-block='chart'] > [data-line='scenario']) {
			grid-row: 1;
		}
		.tt-frame:is(.tt-hold-all, .tt-hold-chart) :global([data-hold]) {
			grid-row: 2;
		}
		.tt-frame:is(.tt-hold-all, .tt-hold-chart) .tt-after {
			grid-row: 4;
		}
		/* All of it held: the chart, its lines and the today's-dollars line, below the host's header,
		   over the heading and the scenario line as they pass under it, on the page's background. */
		.tt-hold-all :global([data-held]),
		.tt-hold-chart :global([data-chart-room] > .tt-simple) {
			position: sticky;
			top: var(--tt-header, 0px);
			z-index: 1;
			background: var(--tt-bg);
		}
		/* Only the chart held (a window too short for its lines): the two boxes around it give way (plain
		   divs, so nothing is lost to a screen reader), so the chart is held in the part's whole room and
		   lets go where the drawer ends. Its lines and the today's-dollars line come straight after it
		   and pass under it as the page scrolls; the window always leaves room to read them below it
		   (`READING_ROWS`). */
		.tt-hold-chart :global([data-held]),
		.tt-hold-chart :global([data-chart-room]) {
			display: contents;
		}
		.tt-hold-chart :global([data-chart-room] > .tt-simple) {
			/* Keeps the shadow's negative margin inside, so the lines after it are not pulled up. */
			display: flow-root;
			margin-top: 0;
			padding-top: 0.75rem;
		}
		/* A light shadow under the held part, the width of the 46rem column of text, only while it is
		   held (`tt-is-held`): a crisp 1 px edge, then a fade, both the text colour mixed into the page's
		   background (30%, then 14%), so it shows in light (a fine light grey line and a soft shade) and
		   clearly in dark (a lighter edge: a darker shade cannot show on a page that is nearly black,
		   2026-11-24). It lies over what passes beneath and takes no room.
		   Step 15 (the owner, 2026-11-25): it shows and goes at once, with no fade. With a fade, Chromium
		   left it drawn after the part let go, over "Two things the figures do not show", even once its
		   opacity was 0, and for a frame or two drew a strip of other parts of the page there. */
		.tt-hold-all :global([data-held])::after,
		.tt-hold-chart :global([data-chart-room] > .tt-simple)::after {
			content: '';
			display: block;
			height: 0.75rem;
			margin-inline: max(0px, (100% - 46rem) / 2);
			margin-bottom: -0.75rem;
			background: linear-gradient(color-mix(in oklab, var(--tt-fg) 30%, var(--tt-bg)) 0 1px, color-mix(in oklab, var(--tt-fg) 14%, var(--tt-bg)) 1px, transparent);
			opacity: 0;
			pointer-events: none;
		}
		/* The shadow hangs 12 px below the held part, and what follows the room starts 8 px below it, so
		   the room the part is held in cuts off whatever passes its foot (step 15). At the let-go the
		   held part's foot is the room's foot, so the whole shadow is cut there and then, by the layout,
		   before the script has noticed; inside the room there is only the room. `clip` makes no scroll
		   box, so the part is still held by the page's scroll, and the sides are not cut. */
		.tt-frame:is(.tt-hold-all, .tt-hold-chart) :global([data-hold]) {
			overflow: visible clip;
		}
		.tt-is-held.tt-hold-all :global([data-held])::after,
		.tt-is-held.tt-hold-chart :global([data-chart-room] > .tt-simple)::after {
			opacity: 1;
		}
		/* The drawer in two columns (step 14, the owner, 2026-11-25), while `tt-whole` says it fits the
		   window that way (set by the script from the window's size, `twoColumns`). "Your own figures" on the left
		   and "Assumptions" on the right, each whole and in today's order; the markup is unchanged, so
		   the focus, a screen reader and paper still go through all of the first, then the second. Each
		   half is as wide as the one-column drawer (the left exactly; the right 1 px wider, since the
		   drawer's own edge is on the left), so the drawer is twice as wide and the column it takes is
		   too. The column waits for the slide when the drawer closes, as before: the shut rule wins. */
		.tt[data-open-view='calculator'] .tt-inner:not(.tt-shut) .tt-frame.tt-whole {
			grid-template-columns: minmax(0, 1fr) calc(2 * var(--tt-drawer) - var(--tt-gutter-right, 0px));
		}
		/* Held whole below the header, as it fits; it has no scroll of its own. Its padding, edge and
		   reach over the host's margin are as in one column. The 1 px line between the halves is drawn
		   in the middle of the gap, from the top to the foot, taking no room. */
		.tt-whole .tt-fields {
			position: sticky;
			top: var(--tt-header, 0px);
			display: grid;
			grid-template-columns: calc(var(--tt-drawer) - 3rem - 1px) calc(var(--tt-drawer) - 3rem);
			column-gap: 3rem;
			align-items: start;
			background: linear-gradient(var(--tt-line), var(--tt-line)) calc(var(--tt-drawer) - 1px) 0 / 1px 100% no-repeat, var(--tt-bg);
		}
		/* Step 18b: a window with room for two columns but not for the tallest drawer
		   (`tt-whole-loose`, set by the script, `wholeHeld`). The drawer keeps its two columns
		   and moves with the page, as the one-column drawer does, so its last lines can be scrolled to. */
		.tt-whole.tt-whole-loose .tt-fields {
			position: relative;
			top: auto;
		}
		/* "Close" across the whole drawer's top, over the right end of the "Assumptions" band, taking no
		   height (its margins), and the two halves side by side below it, their heading bands level. */
		.tt-whole .tt-drawer-top {
			grid-column: 1 / -1;
			grid-row: 1;
		}
		.tt-whole .tt-fields > section {
			grid-row: 2;
		}
		.tt-whole .tt-fields section + section {
			margin-top: 0;
		}
		/* Each heading band runs from its half's outer edge to the middle of the gap; the right one stops
		   1 px short, so the line between the halves runs through the bands too. */
		.tt-whole .tt-fields section + section > h2 {
			margin-left: calc(-1.5rem + 1px);
		}
		/* Focus is never hidden (WCAG 2.4.11, the owner, 2026-11-24): what is focused in the drawer
		   comes to rest below the header and the drawer's band (3.5rem), the rest below the header. The
		   script's `unhideFocus` covers browsers that ignore these and the held results part. */
		.tt-fields section :global(:is(input, select, button, a, textarea, [tabindex], [role='slider'])) {
			scroll-margin-top: calc(var(--tt-header, 0px) + 3.5rem + 0.5rem);
			scroll-margin-bottom: 0.5rem;
		}
		/* "Close" is the band itself: below the header is enough, so pressing it moves nothing. */
		.tt-drawer-top .tt-link {
			scroll-margin-top: var(--tt-header, 0px);
		}
		.tt-above :global(:is(a, button, [tabindex])),
		.tt-results-col :global(:is(a, button, input, [tabindex])) {
			scroll-margin-top: calc(var(--tt-header, 0px) + 0.5rem);
			scroll-margin-bottom: 0.5rem;
		}
		/* Beside the open drawer, what is still to set is one line, pointing to the drawer (step 8b,
		   the owner, 2026-11-22). Closed, or on a narrow screen, the list with its links. */
		.tt-inner:not(.tt-shut) .tt-results-col :global(.tt-set-beside) {
			display: block;
		}
		.tt-inner:not(.tt-shut) .tt-results-col :global([data-set-list]) {
			display: none;
		}
		/* "How often you are paid" as one row of two parts. The radio buttons are the same: each is
		   laid over its part, unseen, so a click, the arrow keys and a screen reader work as before. */
		.tt-often {
			display: flex;
			gap: 0;
		}
		.tt-often legend {
			float: none;
			margin: 0 0 0.35rem;
		}
		.tt-often label {
			position: relative;
			flex: 1;
			justify-content: center;
			border: 1px solid var(--tt-fg);
			background: var(--tt-bg);
			transition: background-color var(--tt-ease);
		}
		@media (hover: hover) {
			.tt-often label:hover {
				background: var(--tt-hover);
			}
			.tt-often label:has(input:checked):hover {
				background: var(--tt-fill-hover);
			}
		}
		.tt-often label:active {
			background: var(--tt-press);
		}
		.tt-often label + label {
			margin-left: -1px;
		}
		.tt-often label:first-of-type {
			border-radius: 0.375rem 0 0 0.375rem;
		}
		.tt-often label:last-of-type {
			border-radius: 0 0.375rem 0.375rem 0;
		}
		.tt-often input {
			position: absolute;
			inset: 0;
			width: 100%;
			height: 100%;
			opacity: 0;
			cursor: pointer;
		}
		.tt-often label:has(input:checked) {
			background: var(--tt-fg);
			color: var(--tt-bg);
			font-weight: 600;
		}
		.tt-often label:has(input:focus-visible) {
			z-index: 1;
			outline: 2px solid var(--tt-fg);
			outline-offset: 2px;
		}
		.tt-bar {
			display: none;
		}
	}

	/* No motion when the visitor asks for less: the drawer is shown or hidden at once, and a button
	   changes colour at once and does not move when pressed. */
	@media (prefers-reduced-motion: reduce) {
		.tt-inner {
			--tt-slide: 0s;
		}
		.tt {
			--tt-ease: 0s;
			--tt-nudge: 0px;
		}
	}

	/* What is on paper only is not on the screen. And the view that is not open is not on the
	   screen either (step 5n): on paper both views are, so the sheet is the same from either. */
	@media not print {
		.tt :global(.tt-paper) {
			display: none;
		}
		.tt :global(.tt-view-off) {
			display: none;
		}
		/* The empty calculator (step 9 of the simple version, the owner, 2026-11-23): while a figure is
		   still to set, the results column shows only what is still to set and "Before you start". The
		   statements come back with the first result. On screen only: paper is as it was, empty or not.
		   The "Results" heading is hidden from sight but kept for a screen reader and as the place the
		   bar's link moves to, the way `.tt-sr` hides a line. ("How this calculator works" was hidden
		   here too until step 20, when its copy in this column became paper only.) */
		.tt-empty :global([data-block='limits']),
		.tt-empty :global([data-block='assumptions']),
		.tt-empty :global([data-block='rules']) {
			display: none;
		}
		.tt-empty :global(#tt-results-heading) {
			position: absolute;
			width: 1px;
			height: 1px;
			margin: 0;
			overflow: hidden;
			clip-path: inset(50%);
			white-space: nowrap;
		}
		/* The quieter "Before you start" (step 8 of the simple version; on the introduction too since
		   step 10, the owner, 2026-11-23): slightly smaller and lighter, the muted colour at least 4.5:1
		   on the background in light and dark (`before-you-start-copy-contrast.test.ts`). On the
		   introduction the lawful statement keeps the body colour: there the box is the one copy near
		   the examples (ASIC Instrument 2022/603, 7(1)(f)(v)). Screen only: paper is as it was.
		   Since step 21 (the owner, 2026-11-28) the calculator's box is quiet only with no results, and
		   then its lawful statement keeps the body colour too, as the one copy on the screen. */
		.tt-quiet {
			border-color: var(--tt-line);
			color: var(--tt-muted);
			font-size: 0.9375rem;
		}
		.tt-quiet h2 {
			font-size: 1rem;
		}
		.tt-quiet .tt-lawful {
			color: var(--tt-fg);
		}
	}

	/* Paper. Dark ink on white, whatever colours the host gave the screen, in one column. */
	@media print {
		/* The one rule that leaves anything off paper (`paper-hides-only-what-is-marked.test.ts`). */
		.tt :global(.tt-screen) {
			display: none !important;
		}
		.tt {
			--tt-bg: #fff;
			--tt-fg: #111;
			--tt-muted: #4d4d4d;
			--tt-line: #b3b3b3;
			--tt-soft: #f2f2f2;
			--tt-super: #2a78d6;
			--tt-offset: #d95926;
			--tt-cushion: #a23a78;
			background: #fff;
		}
		.tt-intro {
			max-width: none;
		}
		/* The calculator's heading is not set in the screen's two columns (step 8b), and the boxes that
		   give way to the screen's one grid (step 10) are boxes again. */
		.tt[data-open-view='calculator'] .tt-frame,
		.tt[data-open-view='calculator'] .tt-intro,
		.tt[data-open-view='calculator'] [data-part='work'],
		.tt[data-open-view='calculator'] .tt-work {
			display: block;
		}
		.tt[data-open-view='calculator'] .tt-intro > :global(*) {
			max-width: none;
			margin-inline: 0;
		}
		.tt-before,
		.tt-trails li {
			break-inside: avoid;
		}
		/* One column, on a sheet turned either way: the results follow the figures. */
		.tt-work {
			display: block;
			margin-top: 1.25rem;
		}
		.tt-fields section + section {
			margin-top: 1rem;
		}
		/* The controls column holds every figure set: on paper it is not held to a window's height,
		   not moved to the window's edge, and not slid away. */
		.tt-fields {
			position: static;
			height: auto;
			max-height: none;
			margin-right: 0;
			padding: 0;
			border-left: 0;
			overflow: visible;
			background: none;
			transition: none;
		}
		/* A drawer closed on screen is on paper all the same (step 8): a sheet turned sideways can be
		   as wide as the width rule. */
		.tt-shut .tt-fields {
			display: block;
			transform: none;
			visibility: visible;
			/* At once: the screen's slide waits before it hides the drawer, and paper must not wait. */
			transition: none;
			/* Not cut to no height either (step 12): every figure set is printed. */
			max-height: none;
			overflow: visible;
		}
		/* The held result (step 12) is for the screen: the script lifts it while printing, and these
		   put it back in the page's flow all the same, with no shadow. */
		.tt-frame:is(.tt-hold-all, .tt-hold-chart) .tt-results-col,
		.tt-frame:is(.tt-hold-all, .tt-hold-chart) :global(.tt-results:not(.tt-more)),
		.tt-frame:is(.tt-hold-all, .tt-hold-chart) :global([data-block='chart']),
		.tt-hold-chart :global([data-held]),
		.tt-hold-chart :global([data-chart-room]) {
			display: block;
		}
		.tt-hold-all :global([data-held]),
		.tt-hold-chart :global([data-chart-room] > .tt-simple) {
			position: static;
		}
		.tt-hold-all :global([data-held])::after,
		.tt-hold-chart :global([data-chart-room] > .tt-simple)::after {
			content: none;
		}
		.tt-frame:is(.tt-hold-all, .tt-hold-chart) :global([data-hold]) {
			overflow: visible;
		}
		/* The drawer in two columns (step 14) is for the screen too: the script lifts it while printing,
		   and these put the halves back one after the other all the same, with no line between them. */
		.tt-whole .tt-fields {
			position: static;
			display: block;
			background: none;
		}
		.tt-whole .tt-fields section + section {
			margin-top: 1rem;
		}
		.tt-whole .tt-fields section + section > h2 {
			margin-left: 0;
		}
		/* The headings held in the drawer's band on screen are plain headings on paper. */
		.tt-fields section > h2 {
			position: static;
			display: block;
			min-height: 0;
			margin: 0;
			padding: 0;
			border-bottom: 0;
			background: none;
		}
		.tt-results-col {
			max-width: none;
			margin: 1.25rem 0 0;
		}
		/* The screen's centred column of text (step 11) is not on paper: the lines run the sheet's width,
		   and the rule at the top of the chart's block is a border again. */
		.tt-results-col :global(.tt-statements),
		.tt-results-col :global(.tt-how) {
			padding-inline: 0;
		}
		.tt-results-col :global(.tt-results > :not([data-block='chart'])),
		.tt-results-col :global([data-block='chart'] > [data-line='scenario']),
		.tt-results-col :global([data-hold-lines]),
		.tt-results-col :global([data-chart-room] > .tt-simple > :not(.tt-measure)) {
			margin-inline: 0;
		}
		.tt-results-col :global([data-block='chart']) {
			border-top-color: var(--tt-line);
			background: none;
		}
		/* The list of what is still to set is on paper, whether the drawer was open or closed: the
		   same selector as the screen's, so this one wins. */
		.tt-inner:not(.tt-shut) .tt-results-col :global([data-set-list]) {
			display: block;
		}
		/* The lines of text are as wide as the sheet, as before step 8. */
		.tt-results-col :global(p),
		.tt-results-col :global(li),
		.tt-results-col :global(.tt-card) {
			max-width: none;
		}
		.tt-salary {
			padding: 0.2rem 0;
		}
		/* A heading stays with what it heads, and a chart's title, the line under it and its key stay
		   with the chart. A picture, a card and a row are not cut in two. A chart and the table under
		   it may sit on two sheets: kept together they leave half a sheet empty. */
		.tt :global(h2),
		.tt :global(h3),
		.tt :global(summary),
		.tt :global(caption),
		.tt :global(figcaption),
		.tt :global(.tt-under),
		.tt :global(.tt-key),
		.tt :global(.tt-heading) {
			break-after: avoid;
		}
		/* The line under a chart's title is kept whole as well: a browser would sooner split it in two
		   than move the title down with the chart. */
		.tt :global(.tt-under),
		.tt :global(.tt-key),
		.tt :global(.tt-heading),
		.tt :global(svg),
		.tt :global(tr),
		.tt :global(li),
		.tt :global(.tt-card) {
			break-inside: avoid;
		}
		/* A picture wider than the sheet is shrunk to it, so none can run off the page (F52). */
		.tt :global(svg) {
			max-width: 100%;
			height: auto;
		}
		/* A table that scrolls sideways on a screen is printed whole. */
		.tt :global(.tt-scroll) {
			overflow: visible;
		}
		/* A fold is open on paper, so the mark that says it can be opened is not drawn. */
		.tt :global(summary) {
			list-style: none;
		}
	}
</style>
