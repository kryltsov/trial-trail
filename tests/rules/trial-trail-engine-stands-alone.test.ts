import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';

/**
 * The Trial Trail engine stands alone (the design log, section 6).
 *
 * `src/lib/trial-trail/` is lifted into a public repository unchanged, and its offline build
 * promises that no code sends a visitor's figures anywhere. So no file in it may:
 *
 * - import from outside the folder (the rest of a host website, a package, a Node built-in);
 * - touch the network: `fetch(`, `XMLHttpRequest`, `WebSocket`, `sendBeacon`;
 * - read the clock: "today" is an input, so the same inputs always give the same result;
 * - hold one of the law's figures outside the dated rules file. The button figures in
 *   `presets.ts` are data the screen offers, and no calculation file may import them: the engine
 *   applies no value the visitor has not set.
 *
 * The folder holds two kinds of file (the plan's F35, split in step 3a):
 *
 * - Sums files: everything that is not under a `screen/` folder. Every rule above applies, and a
 *   sums file may not import a screen file, so the engine still works with no screen at all.
 * - Screen files: everything under a `screen/` folder. They may import Svelte and bits-ui, the
 *   button figures, and any file in the folder. They still import nothing from the rest of a host,
 *   touch no network, never read the clock (the page that hosts the tool hands it the start
 *   month) and hold none of the law's figures.
 */
const ROOT = join(process.cwd(), 'src', 'lib', 'trial-trail');
const EXTENSIONS = ['.ts', '.js', '.svelte'];

const NETWORK = [/\bfetch\s*\(/, /\bXMLHttpRequest\b/, /\bWebSocket\b/, /\bsendBeacon\b/];
const CLOCK = [/\bDate\s*\.\s*now\b/, /\bnew\s+Date\s*\(/];
/** The packages a screen file may import. Nothing else from outside the folder. */
const SCREEN_PACKAGES = [/^svelte$/, /^svelte\//, /^bits-ui$/];
/** The cap, the employer's ceiling, the Division 293 threshold and three tax thresholds. */
const LAW_FIGURES = /\b(32_?500|270_?830|250_?000|18_?200|135_?000|190_?000)\b/;

function walk(dir: string): string[] {
	const out: string[] = [];
	for (const name of readdirSync(dir)) {
		const path = join(dir, name);
		if (statSync(path).isDirectory()) out.push(...walk(path));
		else if (EXTENSIONS.some((ext) => name.endsWith(ext))) out.push(path);
	}
	return out;
}

/** The source with its comments blanked, so a word in a comment is not read as code. */
export function withoutComments(source: string): string {
	return source.replace(/\/\*[\s\S]*?\*\//g, (block) => block.replace(/[^\n]/g, ' ')).replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
}

/** Every module a source imports or re-exports from, static or dynamic. */
export function importedModules(source: string): string[] {
	const code = withoutComments(source);
	const found: string[] = [];
	const patterns = [/\b(?:import|export)\b[^'"`;]*?\bfrom\s*['"]([^'"]+)['"]/g, /\bimport\s*['"]([^'"]+)['"]/g, /\b(?:import|require)\s*\(\s*['"]([^'"]+)['"]\s*\)/g];
	for (const pattern of patterns) {
		let m: RegExpExecArray | null;
		while ((m = pattern.exec(code))) found.push(m[1]);
	}
	return found;
}

/** Whether a path inside the folder is a screen file: one under a `screen/` folder. */
export function isScreenFile(inside: string): boolean {
	return inside.split('/').slice(0, -1).includes('screen');
}

/** What is wrong with one file, as short reasons. `file` is its full path. */
export function findings(file: string, source: string, root: string): string[] {
	const out: string[] = [];
	const code = withoutComments(source);
	const inside = relative(root, file).split(sep).join('/');
	const screen = isScreenFile(inside);

	for (const module of importedModules(source)) {
		if (!module.startsWith('./') && !module.startsWith('../')) {
			if (screen && SCREEN_PACKAGES.some((allowed) => allowed.test(module))) continue;
			out.push(`imports "${module}", which is not a file in the folder${screen ? ', Svelte or bits-ui' : ''}`);
			continue;
		}
		const target = resolve(dirname(file), module);
		if (target !== root && !target.startsWith(root + sep)) {
			out.push(`imports "${module}", which climbs out of the folder`);
			continue;
		}
		if (screen) continue;
		if (/(^|\/)presets(\.js|\.ts)?$/.test(module)) out.push(`imports "${module}": no engine file may import the button figures`);
		if (isScreenFile(relative(root, target).split(sep).join('/'))) out.push(`imports "${module}": no sums file may import a screen file`);
	}
	for (const pattern of NETWORK) if (pattern.test(code)) out.push(`touches the network: ${pattern.source}`);
	for (const pattern of CLOCK) if (pattern.test(code)) out.push(`reads the clock: ${pattern.source}`);

	const holdsData = inside.startsWith('rules/') || /(^|\/)presets\.ts$/.test(inside);
	if (!holdsData) {
		const figure = LAW_FIGURES.exec(code);
		if (figure) out.push(`holds the figure ${figure[1]}, which belongs in the dated rules file`);
	}
	return out;
}

describe('the Trial Trail engine stands alone', () => {
	const files = walk(ROOT);

	it('the folder holds the engine', () => {
		expect(files.length).toBeGreaterThan(10);
		expect(files.some((f) => f.endsWith(join('rules', '2026-27.ts')))).toBe(true);
	});

	it('no file imports from outside the folder, touches the network, reads the clock or holds a rule', () => {
		const offenders: string[] = [];
		for (const file of files) {
			for (const reason of findings(file, readFileSync(file, 'utf8'), ROOT)) {
				offenders.push(`${relative(process.cwd(), file)}: ${reason}`);
			}
		}
		expect(offenders, `The Trial Trail engine must stand alone. Fix:\n${offenders.join('\n')}`).toEqual([]);
	});

	describe('the checker sees what it must see', () => {
		const file = join(ROOT, 'mortgage-vs-super', 'made-up.ts');
		const check = (source: string, at = file) => findings(at, source, ROOT);

		it('passes a file that imports only from inside the folder', () => {
			expect(check("import { a } from './loan.js';\nimport type { B } from '../rules/types.js';\nexport const c = a + 1;")).toEqual([]);
		});

		it.each([
			["import { x } from '$lib/server/other/index.js';", 'not a file in the folder'],
			["import { readFileSync } from 'node:fs';", 'not a file in the folder'],
			["import x from 'lodash';", 'not a file in the folder'],
			["export { y } from '../../components/other/types.js';", 'climbs out of the folder'],
			["import {\n\ta,\n\tb\n} from '../../../routes/x.js';", 'climbs out of the folder'],
			["const m = await import('../../utils.js');", 'climbs out of the folder'],
			["import './side-effect';\nimport 'some-package';", 'not a file in the folder']
		])('an outside import fails: %s', (source, reason) => {
			expect(check(source).join(' | ')).toContain(reason);
		});

		it.each([
			["const r = await fetch('/api/x');", 'fetch'],
			['const r = new XMLHttpRequest();', 'XMLHttpRequest'],
			["const s = new WebSocket('wss://x');", 'WebSocket'],
			["navigator.sendBeacon('/log', data);", 'sendBeacon']
		])('network code fails: %s', (source, word) => {
			expect(check(source).join(' | ')).toContain(word);
		});

		it.each(['const now = Date.now();', 'const today = new Date();', "const d = new Date('2026-07-01');"])('reading the clock fails: %s', (source) => {
			expect(check(source).join(' | ')).toContain('reads the clock');
		});

		it('a rule typed into calculation code fails, with or without an underscore', () => {
			expect(check('const cap = 32500;').join(' | ')).toContain('32500');
			expect(check('const cap = 32_500;').join(' | ')).toContain('32_500');
			expect(check('if (income > 135_000) {}').join(' | ')).toContain('135_000');
		});

		it('the same figure is allowed in the rules file and in the presets', () => {
			expect(check('export const cap = 32_500;', join(ROOT, 'rules', '2026-27.ts'))).toEqual([]);
			expect(check('export const x = 250_000;', join(ROOT, 'mortgage-vs-super', 'presets.ts'))).toEqual([]);
		});

		it('a calculation file importing the button figures fails', () => {
			expect(check("import { LOAN_RATE_PRESETS } from './presets.js';").join(' | ')).toContain('button figures');
		});

		it('a word in a comment is not read as code', () => {
			expect(check('/** Never calls fetch( or new Date( here. The cap is 32500. */\n// fetch(\nexport const a = 1;')).toEqual([]);
		});

		it('a sums file importing a screen file fails', () => {
			expect(check("import { TEXT } from './screen/text.js';").join(' | ')).toContain('no sums file may import a screen file');
			expect(check("import Tool from './screen/MortgageVsSuper.svelte';").join(' | ')).toContain('no sums file may import a screen file');
		});

		describe('a screen file', () => {
			const screenFile = join(ROOT, 'mortgage-vs-super', 'screen', 'made-up.ts');
			const component = join(ROOT, 'mortgage-vs-super', 'screen', 'MadeUp.svelte');

			it('the folder holds the screen, and it is told apart from the sums', () => {
				expect(files.some((f) => f.endsWith(join('screen', 'text.ts')))).toBe(true);
				expect(files.some((f) => f.endsWith(join('screen', 'MortgageVsSuper.svelte')))).toBe(true);
				expect(isScreenFile('mortgage-vs-super/screen/text.ts')).toBe(true);
				expect(isScreenFile('mortgage-vs-super/screen/parts/Field.svelte')).toBe(true);
				expect(isScreenFile('mortgage-vs-super/index.ts')).toBe(false);
				expect(isScreenFile('mortgage-vs-super/screen.ts')).toBe(false);
			});

			it('may import Svelte, bits-ui, the button figures and any file in the folder', () => {
				const source = [
					"import { tick } from 'svelte';",
					"import { fly } from 'svelte/transition';",
					"import { Slider, Dialog } from 'bits-ui';",
					"import { LOAN_RATE_PRESETS } from '../presets.js';",
					"import { runTrails } from '../index.js';",
					"import { RULES_2026_27 } from '../../rules/2026-27.js';",
					"import Field from './Field.svelte';"
				].join('\n');
				expect(check(source, screenFile)).toEqual([]);
				expect(check(`<script lang="ts">\n${source}\n</script>\n<p>{a}</p>`, component)).toEqual([]);
			});

			it.each([
				["import { page } from '$app/state';", 'not a file in the folder, Svelte or bits-ui'],
				["import { Button } from '$lib/components/ui/button/index.js';", 'not a file in the folder, Svelte or bits-ui'],
				["import { Chart } from 'layerchart';", 'not a file in the folder, Svelte or bits-ui'],
				["import { scaleLinear } from 'd3-scale';", 'not a file in the folder, Svelte or bits-ui'],
				["import x from 'other-package';", 'not a file in the folder, Svelte or bits-ui'],
				["import { cn } from '../../../utils.js';", 'climbs out of the folder']
			])('may import nothing else: %s', (source, reason) => {
				expect(check(source, screenFile).join(' | ')).toContain(reason);
			});

			it("still touches no network, never reads the clock and holds none of the law's figures", () => {
				expect(check("const r = await fetch('/api/x');", screenFile).join(' | ')).toContain('fetch');
				expect(check("navigator.sendBeacon('/log', data);", component).join(' | ')).toContain('sendBeacon');
				expect(check('const today = new Date();', screenFile).join(' | ')).toContain('reads the clock');
				expect(check('const now = Date.now();', component).join(' | ')).toContain('reads the clock');
				expect(check('const cap = 32_500;', screenFile).join(' | ')).toContain('32_500');
				expect(check('const threshold = 250000;', component).join(' | ')).toContain('250000');
			});
		});
	});
});
