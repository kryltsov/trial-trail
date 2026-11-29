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
// 5. Stops that server, and only that one.
//
// PORT has no default, so this repository names no port: pick one that is free on your computer.
import { execSync, spawn } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';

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
		await page.goto(address);
		await page.locator('h1', { hasText: 'Mortgage Offset vs Super' }).waitFor();
		await page.locator('.tt[data-open-view="intro"]').waitFor();
		await page.getByRole('button', { name: 'Start with your own figures' }).click();
		await page.locator('.tt[data-open-view="calculator"]').waitFor();
		if (errors.length) throw new Error(`The console showed errors:\n${errors.join('\n')}`);
		console.log('In Chromium: the heading shows, the start button opens the calculator, no console error.');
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
