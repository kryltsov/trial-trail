import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { pathToFileURL } from 'node:url';
import { chromium, type Browser, type BrowserContext, type Page } from 'playwright';
import { runChart } from '$lib/trial-trail/mortgage-vs-super/index.js';
import { describeChart, shownText } from '$lib/trial-trail/mortgage-vs-super/screen/description.js';
import { TEXT } from '$lib/trial-trail/mortgage-vs-super/screen/text.js';
import { WORKED_EXAMPLE } from '$lib/trial-trail/mortgage-vs-super/screen/worked-example.js';
import { expectedPolicy, madeUpPage, offlineFile, parts, problems, sha256, type OfflineFile } from '../lib/offline-file.js';
import { openDrawer } from '../lib/offline-page.js';

/**
 * The offline copy of Mortgage vs Super sends nothing (the plan, section 6; step 4's plan,
 * section E).
 *
 * The download is one HTML file a visitor opens from their own computer. Its note says it "is
 * designed to work entirely offline and contains no code that sends your financial inputs to a
 * server", and `SECURITY.md` says what guards that. This is the guard, in three parts:
 *
 * 1. The file read as text: one script and one stylesheet, both inside it; nothing that loads from
 *    an address; no name of a way to send or keep data; only known addresses; and the approved
 *    security policy, word for word, with the file's own fingerprints.
 * 2. The checker's own tests, on small made-up pages, so a check that has stopped seeing is caught.
 * 3. The file opened from disk in Chromium with the network cut, used in full, watched for any
 *    request, any call that could send, any refusal by the policy and any error.
 *
 * The file is built afresh for each run. `TT_OFFLINE_FILE` names a file to check instead.
 */

let file: OfflineFile;

beforeAll(() => {
	file = offlineFile();
}, 120_000);

afterAll(() => file?.done());

describe('The offline file, read as text', () => {
	it('passes every check', () => {
		expect(problems(file.html), `The offline file must send nothing. Fix:\n${problems(file.html).join('\n')}`).toEqual([]);
	});

	it('has the approved policy, first in <head>', () => {
		const { scripts, styles } = parts(file.html);
		expect(file.html).toContain(`<meta http-equiv="Content-Security-Policy" content="${expectedPolicy(sha256(scripts[0].text), sha256(styles[0]))}" />`);
	});
});

describe('The checker sees what it must see', () => {
	it('passes a clean made-up page', () => {
		expect(problems(madeUpPage())).toEqual([]);
	});

	it.each([
		['fetch added to the script', { script: "fetch('https://example.com/?figure=1');" }, 'names fetch'],
		['a WebSocket in the script', { script: "new WebSocket('wss://example.com');" }, 'names WebSocket'],
		['sendBeacon in the script', { script: "navigator.sendBeacon('/x', 'figures');" }, 'names sendBeacon'],
		['browser storage in the script', { script: "localStorage.setItem('figures', '1');" }, 'names localStorage'],
		['a dynamic import in the script', { script: "import('./more.js');" }, 'names import('],
		['an unknown address in the script', { script: "const where = 'https://example.com/';" }, 'holds the address https://example.com/'],
		['markup that loads, made by the script', { script: "document.body.innerHTML = '<img src=x>';" }, 'makes a <img> element'],
		['an outside script', { head: '<script src="https://example.com/x.js"></script>' }, 'loaded from an address'],
		['a second script', { head: '<script>var a = 1;</script>' }, '2 scripts'],
		['a stylesheet link', { head: '<link rel="stylesheet" href="x.css" />' }, '<link> element'],
		['an image', { body: '<img src="https://example.com/x.png" />' }, '<img> element'],
		['a form', { body: '<form action="https://example.com/"></form>' }, '<form> element'],
		['a link', { body: '<a href="https://example.com/">x</a>' }, '<a> element'],
		['a refresh', { head: '<meta http-equiv="refresh" content="0; url=https://example.com/" />' }, 'refresh'],
		['url( in the style', { style: 'body { background: url(https://example.com/x.png); }' }, 'url('],
		['@import in the style', { style: "@import 'https://example.com/x.css';" }, '@import'],
		['@font-face in the style', { style: '@font-face { font-family: x; }' }, '@font-face']
	])('fails a page with %s', (_name, options, reason) => {
		expect(problems(madeUpPage(options)).join(' | ')).toContain(reason);
	});

	it.each([
		['connect-src * added', (s: string, c: string) => `${expectedPolicy(sha256(s), sha256(c))}; connect-src *`],
		["'unsafe-inline' added", (s: string, c: string) => expectedPolicy(sha256(s), sha256(c)).replace("script-src 'sha", "script-src 'unsafe-inline' 'sha")],
		["'unsafe-eval' added", (s: string, c: string) => expectedPolicy(sha256(s), sha256(c)).replace("script-src 'sha", "script-src 'unsafe-eval' 'sha")],
		["default-src opened to 'self'", (s: string, c: string) => expectedPolicy(sha256(s), sha256(c)).replace("default-src 'none'", "default-src 'self'")],
		['form-action left out', (s: string, c: string) => expectedPolicy(sha256(s), sha256(c)).replace("; form-action 'none'", '')],
		['a fingerprint that does not match the script', (_s: string, c: string) => expectedPolicy(sha256('something else'), sha256(c))],
		['a fingerprint that does not match the stylesheet', (s: string) => expectedPolicy(sha256(s), sha256('something else'))]
	])('fails a policy with %s', (_name, policy) => {
		expect(problems(madeUpPage({ policy })).join(' | ')).toContain('not the approved one');
	});

	it('fails a page with no policy, two policies, or a policy after the script', () => {
		expect(problems(madeUpPage().replace(/<meta http-equiv="Content-Security-Policy"[^>]*>/, '')).join(' | ')).toContain('0 security policies');
		const page = madeUpPage();
		const policy = /<meta http-equiv="Content-Security-Policy"[^>]*>/.exec(page)![0];
		expect(problems(page.replace('</head>', `${policy}\n</head>`)).join(' | ')).toContain('2 security policies');
		expect(problems(page.replace(policy, '').replace('</head>', `${policy}\n</head>`)).join(' | ')).toContain('not the first thing in <head>');
	});

	it('allows only the XML namespaces and Svelte\'s error pages', () => {
		expect(problems(madeUpPage({ script: "const ns = 'http://www.w3.org/2000/svg'; const e = 'https://svelte.dev/e/each_key_duplicate';" }))).toEqual([]);
		expect(problems(madeUpPage({ script: "const e = 'https://svelte.dev/docs';" })).join(' | ')).toContain('https://svelte.dev/docs');
	});
});

describe('The offline file, opened from disk with the network cut', () => {
	let browser: Browser;
	let context: BrowserContext;
	let page: Page;
	const requests: string[] = [];
	const errors: string[] = [];
	let fileUrl: string;

	/** Put in before the page's own code runs: records every call that could send, even one the policy would refuse. */
	const WATCHER = `
		window.__ttCalls = [];
		window.__ttRefused = [];
		const note = (what) => window.__ttCalls.push(what);
		const wrap = (owner, name, label) => {
			const original = owner && owner[name];
			if (typeof original !== 'function') return;
			owner[name] = function (...args) { note(label); return original.apply(this, args); };
		};
		const wrapMaker = (name) => {
			const Original = window[name];
			if (typeof Original !== 'function') return;
			window[name] = new Proxy(Original, { construct(target, args) { note(name); return Reflect.construct(target, args); } });
		};
		wrap(window, 'fetch', 'fetch');
		wrap(XMLHttpRequest.prototype, 'open', 'XMLHttpRequest');
		wrap(XMLHttpRequest.prototype, 'send', 'XMLHttpRequest');
		wrap(Navigator.prototype, 'sendBeacon', 'sendBeacon');
		wrap(window, 'open', 'window.open');
		wrap(HTMLFormElement.prototype, 'submit', 'form.submit');
		wrap(HTMLFormElement.prototype, 'requestSubmit', 'requestSubmit');
		['WebSocket', 'EventSource', 'Worker', 'SharedWorker'].forEach(wrapMaker);
		document.addEventListener('securitypolicyviolation', (event) => {
			window.__ttRefused.push(event.violatedDirective + ' ' + event.blockedURI);
		}, true);
	`;

	beforeAll(async () => {
		try {
			browser = await chromium.launch();
		} catch (error) {
			throw new Error(`No Chromium to open the offline file in. Install it with: npx playwright install chromium\n${error}`);
		}
		context = await browser.newContext({ offline: true, serviceWorkers: 'block', bypassCSP: false, viewport: { width: 1280, height: 900 }, colorScheme: 'light' });
		context.on('request', (request) => requests.push(request.url()));
		await context.addInitScript(WATCHER);
		page = await context.newPage();
		page.on('pageerror', (error) => errors.push(error.message));
		fileUrl = pathToFileURL(file.path).href;
		await page.goto(fileUrl);
	}, 60_000);

	// Closing Chromium can take a while when the whole suite runs at once.
	afterAll(async () => {
		await browser?.close();
	}, 120_000);

	const calls = () => page.evaluate(() => (window as unknown as { __ttCalls: string[] }).__ttCalls);
	const refused = () => page.evaluate(() => (window as unknown as { __ttRefused: string[] }).__ttRefused);

	it('shows the tool, with the offline words and not the hosted privacy line', async () => {
		expect(await page.locator('h1').first().textContent()).toBe(TEXT.page.heading);
		const text = await page.locator('body').innerText();
		expect(text).toContain(TEXT.local.badge);
		expect(text).toContain('It is designed to work entirely offline and contains no code that sends your financial inputs to a server.');
		expect(text).toContain(TEXT.local.privacy);
		expect(text).not.toContain(TEXT.page.privacy);
		expect(text).not.toContain('not sent to YEETF');
		expect(await page.title()).toBe(TEXT.local.docTitle);
		// It opens on the introduction (step 5n): the way in shows, the fields do not.
		expect(await page.getByRole('button', { name: TEXT.views.start, exact: true }).isVisible()).toBe(true);
		expect(await page.locator('#tt-yours-heading').isVisible()).toBe(false);
	});

	it('works in full: every figure set, every assumption panel used, the words under the chart equal to the engine\'s', async () => {
		const now = new Date();
		const today = { year: now.getFullYear(), month: now.getMonth() + 1 };
		// The month of birth (step 5k): chosen from its two lists, 45 years before this month, as
		// the worked example is 45 in its own month.
		const birthMonth = { year: today.year - 45, month: today.month };
		// The fields are in the calculator view (step 5n).
		await page.getByRole('button', { name: TEXT.views.start, exact: true }).click();
		// Since step 10 of the simple version the drawer is closed on arrival: opened as a visitor would.
		await openDrawer(page);
		await page.locator('#tt-birthMonth-month').selectOption(String(birthMonth.month));
		await page.locator('#tt-birthMonth-year').selectOption(String(birthMonth.year));
		const own: [string, string][] = [
			['takeHome', String(WORKED_EXAMPLE.pay.takeHome)],
			['existingSacrificePerYear', String(WORKED_EXAMPLE.existingSacrificePerYear)],
			['loanBalance', String(WORKED_EXAMPLE.loanBalance)],
			['loanYearsLeft', String(WORKED_EXAMPLE.loanYearsLeft)],
			['extraPerYear', String(WORKED_EXAMPLE.extraPerYear)]
		];
		await page.locator('#tt-frequency-monthly').check();
		// The extra amount opens on what could be spared each pay; the example is a before-tax amount
		// a year, so the field is switched to that form first (step 5b).
		await page.getByRole('button', { name: TEXT.extraForm.toYear.link, exact: true }).click();
		for (const [id, value] of own) {
			const box = page.locator(`#tt-${id}-box`);
			await box.fill(value);
			await box.blur();
		}
		for (const id of ['loanRate', 'superReturn', 'wageGrowth', 'priceGrowth'] as const) {
			await page.getByRole('button', { name: TEXT.common.aboutFor(TEXT.fields[id].label), exact: true }).click();
			const drawer = page.locator(`[data-drawer="${id}"]`);
			await drawer.getByRole('button', { name: new RegExp(`^${TEXT.common.use.baseline}`) }).click();
			await drawer.waitFor({ state: 'detached' });
		}

		const inputs = { ...WORKED_EXAMPLE, today, birthMonth };
		const outcome = runChart(inputs);
		expect(outcome.ok).toBe(true);
		if (!outcome.ok) return;
		// Since step 4: the words under the results chart, in place of the headline and the range button.
		// Since step 13 a list: each line's text beside its bullet, its own point's dot in the bullet.
		const shown = page.locator('[data-block="chart"] [data-block="chart-words"] .tt-line-text');
		await shown.first().waitFor();
		expect(await shown.allTextContents()).toEqual(describeChart(outcome.chart, inputs, 'own').lines.map(shownText));
	});

	it('asked for nothing but the file itself', () => {
		expect(requests.filter((url) => url !== fileUrl)).toEqual([]);
	});

	it('made no call that could send', async () => {
		expect(await calls()).toEqual([]);
	});

	it('the policy refused nothing', async () => {
		expect(await refused()).toEqual([]);
	});

	it('threw no error', () => {
		expect(errors).toEqual([]);
	});

	it('shows its lists with bullets', async () => {
		const items = page.locator('[data-block="limits"] li');
		expect(await items.count()).toBeGreaterThan(5);
		expect(await items.first().evaluate((li) => getComputedStyle(li).listStyleType)).toBe('disc');
	});

	it("follows the computer's light or dark setting", async () => {
		const background = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
		await page.emulateMedia({ colorScheme: 'dark' });
		expect(await background()).toBe('oklch(0.145 0 0)');
		await page.emulateMedia({ colorScheme: 'light' });
		expect(await background()).toBe('oklch(1 0 0)');
	});
});
