// Checks that a SvelteKit site can install and run this package (README, "Using it in a Svelte site").
//
//     PORT=<a free port> npm run test:host
//
// 1. Packs this repository as npm would install it from a release tag.
// 2. Copies examples/sveltekit-host to a temporary folder and installs the packed file there.
// 3. Type-checks the host (svelte-check), then builds it: prerendering runs the calculator on the
//    server.
// 4. Serves the build on 127.0.0.1 at PORT, opens it in headless Chromium, checks the heading
//    shows, that "Start with your own figures" opens the calculator, and that the console shows no
//    error.
// 5. Opens the launcher page, /launcher, which imports PAGE_TEXT from 'trial-trail/page-text'
//    (v1.0.1). Every script and stylesheet that page loads or preloads must hold none of the
//    calculator: no engine, tax, text.ts or component string (MARKERS below). Every marker must be
//    found in the calculator page's own files, so a marker that has stopped matching anything
//    fails the check rather than passing it.
// 6. Stops that server, and only that one.
//
// PORT has no default, so this repository names no port: pick one that is free on your computer.
import { execSync, spawn } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { chromium } from 'playwright';

/**
 * Strings only the calculator's files hold: none is in any file the page-text entry reaches
 * (tests/package/page-text-entry-needs-no-engine.test.ts), and each survives minifying (a
 * property name, a sentence, a class or attribute name).
 */
const MARKERS = [
	['engine, trails.ts', 'offsetCoversLoanAt'],
	['engine, super-pays-loan.ts', 'monthsToUnrestricted'],
	['tax, pay-cost.ts', 'sparedPerPay'],
	['text.ts', 'Because tax is withheld in whole dollars'],
	['text.ts', 'Your payslip calls it net pay'],
	['the component', 'data-open-view'],
	["the component's styles", 'tt-frame']
];

/** Every script and stylesheet `page` loads, and every module its HTML preloads, by address. */
function recordFiles(page) {
	const bodies = new Map();
	const pending = [];
	page.on('response', (response) => {
		const type = response.request().resourceType();
		if (type === 'script' || type === 'stylesheet') pending.push(response.text().then((body) => bodies.set(response.url(), body), () => {}));
	});
	return async () => {
		await page.waitForLoadState('networkidle');
		for (const href of await page.$$eval('link[rel="modulepreload"]', (links) => links.map((link) => link.href))) {
			if (!bodies.has(href)) bodies.set(href, await (await fetch(href)).text());
		}
		await Promise.all(pending);
		return bodies;
	};
}

function size(bodies) {
	const scripts = [...bodies].filter(([url]) => url.endsWith('.js')).map(([, body]) => body).join('');
	return `${Buffer.byteLength(scripts)} bytes of script, ${gzipSync(scripts).length} gzipped, in ${bodies.size} files`;
}

const port = Number(process.env.PORT);
if (!Number.isInteger(port) || port <= 0) throw new Error('Set PORT to a free port, for example: PORT=<port> npm run test:host');

const root = process.cwd();
const work = mkdtempSync(join(tmpdir(), 'trial-trail-host-'));
const run = (command, cwd) => execSync(command, { cwd, stdio: 'inherit' });

let preview;
let failed = false;
try {
	run(`npm pack --pack-destination "${work}"`, root);
	const tarball = readdirSync(work).find((name) => name.endsWith('.tgz'));
	if (!tarball) throw new Error('npm pack wrote no file.');

	const host = join(work, 'host');
	cpSync(join(root, 'examples', 'sveltekit-host'), host, {
		recursive: true,
		filter: (path) => !/[\\/](node_modules|\.svelte-kit|build)([\\/]|$)/.test(path)
	});
	const pkgPath = join(host, 'package.json');
	const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
	pkg.dependencies['trial-trail'] = `file:${join(work, tarball).split('\\').join('/')}`;
	writeFileSync(pkgPath, JSON.stringify(pkg, null, '\t') + '\n');

	run('npm install --no-audit --no-fund', host);
	run('npm run check', host);
	run('npm run build', host);

	preview = spawn(process.execPath, [join(host, 'node_modules', 'vite', 'bin', 'vite.js'), 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], { cwd: host, stdio: 'inherit' });
	const address = `http://127.0.0.1:${port}/`;
	let html = '';
	for (let tries = 0; tries < 60 && !html; tries++) {
		await new Promise((resolve) => setTimeout(resolve, 500));
		try {
			const response = await fetch(address);
			if (response.ok) html = await response.text();
		} catch {
			// Not listening yet.
		}
	}
	if (!html) throw new Error(`Nothing answered at ${address}.`);
	if (!html.includes('Mortgage Offset vs Super')) throw new Error('The prerendered page does not hold the calculator\'s heading.');
	console.log('Prerendered page: holds the heading.');

	const browser = await chromium.launch();
	try {
		const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
		const errors = [];
		page.on('pageerror', (error) => errors.push(String(error)));
		page.on('console', (message) => {
			if (message.type() === 'error') errors.push(message.text());
		});
		const calculatorFiles = recordFiles(page);
		await page.goto(address);
		await page.locator('h1', { hasText: 'Mortgage Offset vs Super' }).waitFor();
		await page.locator('.tt[data-open-view="intro"]').waitFor();
		await page.getByRole('button', { name: 'Start with your own figures' }).click();
		await page.locator('.tt[data-open-view="calculator"]').waitFor();
		if (errors.length) throw new Error(`The console showed errors:\n${errors.join('\n')}`);
		console.log('In Chromium: the heading shows, the start button opens the calculator, no console error.');
		const calculator = await calculatorFiles();

		const launcherHtml = await (await fetch(`${address}launcher`)).text();
		if (!launcherHtml.includes('Mortgage Offset vs Super')) throw new Error("The prerendered launcher page does not hold the calculator's name.");
		const launcherPage = await browser.newPage({ viewport: { width: 1280, height: 900 } });
		launcherPage.on('pageerror', (error) => errors.push(String(error)));
		launcherPage.on('console', (message) => {
			if (message.type() === 'error') errors.push(message.text());
		});
		const launcherFiles = recordFiles(launcherPage);
		await launcherPage.goto(`${address}launcher`);
		await launcherPage.locator('h1', { hasText: 'Mortgage Offset vs Super' }).waitFor();
		const launcher = await launcherFiles();
		if (errors.length) throw new Error(`The console showed errors on the launcher page:\n${errors.join('\n')}`);

		const text = (bodies) => [...bodies.values()].join('\n');
		const unseen = MARKERS.filter(([, marker]) => !text(calculator).includes(marker));
		if (unseen.length) throw new Error(`Markers the calculator page's own files do not hold, so they check nothing:\n${unseen.map(([where, marker]) => `${where}: ${marker}`).join('\n')}`);
		const found = [];
		for (const [url, body] of launcher) for (const [where, marker] of MARKERS) if (body.includes(marker)) found.push(`${where}: "${marker}" in ${url}`);
		if (found.length) throw new Error(`The launcher page's files hold the calculator:\n${found.join('\n')}`);
		if (!text(launcher).includes('Mortgage Offset vs Super')) throw new Error("The launcher page's files do not hold the calculator's name.");
		console.log(`Launcher page: shows the name, and its files hold none of the ${MARKERS.length} calculator markers.`);
		console.log(`  calculator page: ${size(calculator)}`);
		console.log(`  launcher page:   ${size(launcher)}`);
	} finally {
		await browser.close();
	}
} catch (error) {
	failed = true;
	console.error(error);
} finally {
	if (preview) preview.kill();
	rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
}
if (failed) process.exit(1);
console.log('Host check passed.');
