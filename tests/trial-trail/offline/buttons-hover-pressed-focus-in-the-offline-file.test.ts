import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Locator, Page } from 'playwright';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { CLOSE, OPEN, offlineSession, openDrawer, refusedOn, typeFirstExample, type OfflineSession } from '../lib/offline-page.js';

/**
 * Every button and button-like link in the tool shows a hover, a pressed state and a keyboard focus
 * (step 10 of the simple version, the owner, 2026-11-23), light and dark, in the offline file. For
 * each one: the look under the pointer differs from the look at rest, the look while pressed differs
 * from both, and a focus moved by the keyboard draws an outline. A walk "Back" that cannot be pressed
 * (the first step) does not change. With less motion asked for, no fading and no move. On a touch
 * screen there is no hover look at all (every hover rule is inside `@media (hover: hover)`), so a tap
 * leaves none behind; pressed and focus are the same.
 *
 * The site's own "Trial Trail" link and the launcher's button are the site's, not the file's: their
 * rules are checked from the source (`pages/`).
 */
let session: OfflineSession;

beforeAll(async () => {
	session = await offlineSession();
}, 120_000);

afterAll(async () => {
	await session?.done();
}, 120_000);

type Look = Record<string, string>;

/** The parts of the look a hover or a press may change. A label of the segmented row is read through its own box. */
const lookOf = (target: Locator): Promise<Look> =>
	target.evaluate((el) => {
		const style = getComputedStyle(el);
		return {
			background: style.backgroundColor,
			colour: style.color,
			line: `${style.textDecorationLine} ${style.textDecorationStyle} ${style.textDecorationThickness}`,
			rule: style.borderBottomColor,
			shadow: style.boxShadow,
			transform: style.transform
		};
	});

/** At rest, under the pointer, and pressed (the pointer let go elsewhere, so nothing is opened). */
async function looks(page: Page, target: Locator): Promise<{ rest: Look; hover: Look; pressed: Look }> {
	await page.mouse.move(1, 1);
	await page.waitForTimeout(200);
	const rest = await lookOf(target);
	await target.hover();
	await page.waitForTimeout(200);
	const hover = await lookOf(target);
	await page.mouse.down();
	await page.waitForTimeout(200);
	const pressed = await lookOf(target);
	await page.mouse.move(1, 1);
	await page.mouse.up();
	await page.waitForTimeout(100);
	return { rest, hover, pressed };
}

/** A focus moved by the keyboard: the last thing pressed was a key, so the browser shows it. */
async function focusOutline(page: Page, target: Locator, outlined: Locator = target): Promise<string> {
	await page.keyboard.press('Shift');
	await target.focus();
	return outlined.evaluate((el) => {
		const style = getComputedStyle(el);
		return `${style.outlineStyle} ${style.outlineWidth}`;
	});
}

async function expectStates(page: Page, name: string, target: Locator, focusTarget: Locator = target) {
	expect(await target.isVisible(), `${name} is shown`).toBe(true);
	const { rest, hover, pressed } = await looks(page, target);
	expect(hover, `${name}: hover`).not.toEqual(rest);
	expect(pressed, `${name}: pressed`).not.toEqual(hover);
	expect(pressed, `${name}: pressed`).not.toEqual(rest);
	expect(await focusOutline(page, focusTarget, target), `${name}: focus`).toBe('solid 2px');
}

for (const colorScheme of ['light', 'dark'] as const) {
	describe(`In ${colorScheme}`, () => {
		it('the introduction: "Start with your own figures" and "Walk through the examples"', async () => {
			const { context, page } = await session.open({ width: 1600, view: 'intro', colorScheme });
			await expectStates(page, 'Start', page.locator('[data-block="start"]'));
			await expectStates(page, 'Walk', page.locator('.tt-explainer-open'));
			await context.close();
		});

		it('the walk: its Close, a tab, a hint term', async () => {
			const { context, page } = await session.open({ width: 1600, view: 'intro', colorScheme });
			await page.locator('.tt-explainer-open').click();
			const walk = page.locator('.tt-explainer');
			await walk.waitFor();
			await expectStates(page, 'walk Close', walk.locator('.tt-drawer-close'));
			await expectStates(page, 'a tab', walk.locator('.tt-explainer-tab').nth(1));
			// Since step 13 Back and Next are gone, and the hint terms are in the tab's one scroll.
			expect(await walk.locator('.tt-explainer-move').count()).toBe(0);
			const term = walk.locator('[data-hint-term]').first();
			await term.scrollIntoViewIfNeeded();
			await expectStates(page, 'a hint term', term);
			await context.close();
		});

		it('the calculator, closed: "Your figures", "Back to the introduction", a "still to set" link', async () => {
			const { context, page } = await session.open({ width: 1600, colorScheme, drawer: 'as-arrived' });
			await expectStates(page, 'Your figures', page.locator(OPEN));
			await expectStates(page, 'Back to the introduction', page.locator('[data-block="back"]'));
			await expectStates(page, 'a still to set link', page.locator('.tt-missing button').first());
			await context.close();
		});

		it('the drawer: Close, "About this figure", a hint switch, the Monthly part of the row', async () => {
			const { context, page } = await session.open({ width: 1600, colorScheme });
			await expectStates(page, 'Close', page.locator(CLOSE));
			await expectStates(page, 'About this figure', page.locator('.tt-about').first());
			await expectStates(page, 'a hint switch', page.locator('.tt-hint-link').first());
			const monthly = page.locator('.tt-often label').first();
			await expectStates(page, 'Monthly', monthly, page.locator('#tt-frequency-monthly'));
			await context.close();
		});

		it('a hint drawer: its Close and a preset', async () => {
			const { context, page } = await session.open({ width: 1600, colorScheme });
			await page.getByRole('button', { name: TEXT.common.aboutFor(TEXT.fields.loanRate.label), exact: true }).click();
			const drawer = page.locator('[data-drawer="loanRate"]');
			await drawer.waitFor();
			await expectStates(page, 'hint drawer Close', page.locator('.tt-drawer .tt-drawer-close'));
			await expectStates(page, 'a preset', page.locator('.tt-preset').first());
			await context.close();
		});

		it('the results: the fold under the head-start chart', async () => {
			const { context, page } = await session.open({ width: 1600, colorScheme });
			await typeFirstExample(page, TEXT.extraForm.toYear.link);
			await expectStates(page, 'the fold', page.locator('.tt-fold summary').first());
			await context.close();
		});

		it("a phone: the bar's link", async () => {
			const { context, page } = await session.open({ width: 390, height: 844, colorScheme });
			await openDrawer(page);
			await expectStates(page, "the bar's link", page.locator('.tt-bar .tt-link'));
			expect(await refusedOn(page)).toEqual([]);
			await context.close();
		});
	});
}

describe('On a touch screen', () => {
	it('no hover look, so a tap leaves none behind; pressed is unchanged', async () => {
		const context = await session.browser.newContext({ offline: true, serviceWorkers: 'block', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
		context.on('request', (request) => session.requests.push(request.url()));
		const page = await context.newPage();
		page.on('pageerror', (error) => session.errors.push(error.message));
		await page.clock.setFixedTime(new Date(2026, 9, 15, 12, 0, 0));
		await page.goto(session.fileUrl);
		await page.locator('.tt[data-open-view="intro"] h1').waitFor();
		expect(await page.evaluate(() => matchMedia('(hover: hover)').matches)).toBe(false);
		const check = async (name: string, target: Locator) => {
			expect(await target.isVisible(), `${name} is shown`).toBe(true);
			const { rest, hover, pressed } = await looks(page, target);
			expect(hover, `${name}: no hover look`).toEqual(rest);
			expect(pressed, `${name}: pressed`).not.toEqual(rest);
		};
		await check('Start', page.locator('[data-block="start"]'));
		await check('Walk', page.locator('.tt-explainer-open'));
		// A hint term in the walk (step 11): its hover rule moved inside `@media (hover: hover)` too.
		await page.locator('.tt-explainer-open').click();
		const walk = page.locator('.tt-explainer');
		await walk.waitFor();
		const next = walk.locator('.tt-explainer-move').last();
		for (let n = 0; n < 8 && (await walk.locator('[data-hint-term]').count()) === 0; n++) await next.click();
		await check('a hint term in the walk', walk.locator('[data-hint-term]').first());
		await page.goto(`${session.fileUrl}#calculator`);
		await page.locator('.tt[data-open-view="calculator"] h1').waitFor();
		await check('Back to the introduction', page.locator('[data-block="back"]'));
		await check('About this figure', page.locator('.tt-about').first());
		await check('a hint switch', page.locator('.tt-hint-link').first());
		await check('a still to set link', page.locator('.tt-missing button').first());
		await check("the bar's link", page.locator('.tt-bar .tt-link'));
		await context.close();
	});

	// Read from the source: every hover rule is inside `@media (hover: hover)`. Since step 11 that holds
	// for the walk's hint terms too (their rule from step 5 was the one exception until then).
	const files: [string, string][] = [
		...['MortgageVsSuper', 'Results', 'Field', 'Drawer', 'Explainer', 'TableFold', 'HintLine'].map(
			(name): [string, string] => [name, readFileSync(join(process.cwd(), 'src', 'lib', 'trial-trail', 'mortgage-vs-super', 'screen', `${name}.svelte`), 'utf8')]
		)
	];
	it.each(files)('%s: every hover rule is inside @media (hover: hover)', (_name, source) => {
		const style = source.slice(source.indexOf('<style>'), source.indexOf('</style>')).replace(/\/\*[\s\S]*?\*\//g, '');
		const outside: string[] = [];
		const open: string[] = [];
		let from = 0;
		for (let at = 0; at < style.length; at++) {
			if (style[at] === '{') {
				const header = style.slice(from, at).replace(/^[\s\S]*[;}]/, '').trim();
				if (header.includes(':hover') && !open.includes('@media (hover: hover)')) outside.push(header);
				open.push(header);
				from = at + 1;
			} else if (style[at] === '}') {
				open.pop();
				from = at + 1;
			} else if (style[at] === ';') from = at + 1;
		}
		expect(outside).toEqual([]);
	});
});

describe('With less motion asked for', () => {
	it('no fading and no move: the colour changes at once, and a pressed button stays where it is', async () => {
		const { context, page } = await session.open({ width: 1600, view: 'intro', reducedMotion: 'reduce' });
		const start = page.locator('[data-block="start"]');
		expect(await start.evaluate((el) => getComputedStyle(el).transitionDuration)).toBe('0s, 0s');
		const { rest, pressed } = await looks(page, start);
		expect(pressed.background).not.toBe(rest.background);
		expect(pressed.transform).toMatch(/^(none|matrix\(1, 0, 0, 1, 0, 0\))$/);
		await context.close();
	});

	it('with no preference, a pressed button moves down a pixel', async () => {
		const { context, page } = await session.open({ width: 1600, view: 'intro' });
		const { pressed } = await looks(page, page.locator('[data-block="start"]'));
		expect(pressed.transform).toBe('matrix(1, 0, 0, 1, 0, 1)');
		await context.close();
	});

	it('asked for nothing but the file, and nothing went wrong', () => {
		expect(session.requests.filter((url) => !url.startsWith(session.fileUrl))).toEqual([]);
		expect(session.errors).toEqual([]);
	});
});
