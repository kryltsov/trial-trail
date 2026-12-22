import { describe, it, expect } from 'vitest';
import { describeChart } from '$lib/trial-trail/mortgage-vs-super/screen/description.js';
import { exampleCharts, exampleRuns } from '$lib/trial-trail/mortgage-vs-super/screen/example-charts.js';
import { walkHints } from '$lib/trial-trail/mortgage-vs-super/screen/explainer.js';
import { FACTS } from '$lib/trial-trail/mortgage-vs-super/screen/facts.js';
import { PAGE_TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/page-text.js';
import { LAWFUL_STATEMENT, TEXT, type ScenarioWords } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { theWorkedExample } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { DASHES } from '../lib/words.js';
import { example, ran, stringsIn } from '../lib/screen.js';

/**
 * Every word step 6 of the simple version changed or added (the owner, 2026-11-22) reports and
 * describes; none ranks a trail or says which to take. Read against the brief's list: "recommend",
 * "should" (the lawful statement is the one place it may stand, and it is not among these words),
 * "better", "best", "wins", "better off", "earlier", "sooner". No em or en dash, and no control
 * character.
 */
const BARRED = /\b(recommend\w*|should|better|best|wins?|better off|earlier|sooner)\b/i;

const scenario = TEXT.charts.simple.describe.scenario;
const base: ScenarioWords = {
	age: 50,
	start: { year: 2026, month: 10 },
	pay: { kind: 'salary', amount: 90_000 },
	loanBalance: 60_000,
	loanYearsLeft: 1,
	extraPerYear: 20_500,
	loanRate: 0.054,
	superReturn: -0.015,
	wageGrowth: 0.037,
	existingSacrificePerYear: 2_000,
	retirementAge: 62
};

const words = [
	...TEXT.charts.simple.describe.intro(FACTS),
	...TEXT.charts.simple.describe.shows(FACTS),
	...[1, 2, 3, 4, 5].map((n) => TEXT.charts.simple.describe.example(n)),
	...exampleCharts().flatMap((chart) => [chart.description.scenario, ...chart.description.lines.map((line) => line.text)]),
	...[example(), example({ retirementAge: 63 })].flatMap((inputs) => stringsIn(describeChart(ran(inputs).chart, inputs, 'own'))),
	scenario(base),
	scenario({ ...base, pay: { kind: 'takeHome', amount: 2977.69, frequency: 'fortnightly' }, existingSacrificePerYear: 0, retirementAge: null }),
	...(['A', 'B', 'C'] as const).map((letter) => TEXT.charts.common.atMarker(letter)),
	...stringsIn(TEXT.walk.steps),
	...stringsIn(TEXT.walk.cushionSteps),
	...stringsIn(TEXT.walk.hints),
	...exampleRuns().flatMap(({ outcome }) => stringsIn(walkHints(outcome.chart)!.todaysDollars)),
	...PAGE_TEXT.before.access.items,
	...TEXT.how.steps(theWorkedExample(), FACTS).map((step) => step.text),
	// The one limitation step 6 changed. ("Unused cap from earlier years" is older, and its "earlier"
	// is a time, not a ranking.)
	...TEXT.statements.limits.groups(FACTS).flatMap((group) => group.items.filter((item) => item.id === 'extraStops').map((item) => item.text)),
	...TEXT.statements.assumptions.sums(FACTS)
];

describe("Step 6's words rank nothing", () => {
	it('there are words to read, and the lawful statement is not among them', () => {
		expect(words.length).toBeGreaterThan(60);
		expect(words).not.toContain(LAWFUL_STATEMENT);
	});

	it('no barred word', () => {
		for (const text of words) expect(BARRED.exec(text)?.[0], text).toBeUndefined();
	});

	it('no em or en dash, and no control character', () => {
		for (const text of words) {
			expect(DASHES.test(text), text).toBe(false);
			// eslint-disable-next-line no-control-regex
			expect(/[\u0000-\u001f\u007f-\u009f]/.test(text), text).toBe(false);
		}
	});
});
