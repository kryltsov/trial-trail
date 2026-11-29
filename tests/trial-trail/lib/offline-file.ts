import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/**
 * The offline copy of Mortgage vs Super, and the checks its text must pass (step 4's plan,
 * section E). `offline-file-sends-nothing.test.ts` uses both.
 *
 * The test builds the file afresh into a temporary folder, so it always checks the source as it
 * is now, never a copy left in `build-offline/`. `TT_OFFLINE_FILE` names a file to check instead:
 * how a scratch copy with a change in it is shown to fail, and how a release file can be checked.
 */

export interface OfflineFile {
	path: string;
	html: string;
	/** Deletes the temporary folder, if the file was built for the test. */
	done: () => void;
}

export function offlineFile(): OfflineFile {
	const given = process.env.TT_OFFLINE_FILE;
	if (given) return { path: given, html: readFileSync(given, 'utf8'), done: () => {} };

	const folder = mkdtempSync(join(tmpdir(), 'tt-offline-'));
	const vite = join(process.cwd(), 'node_modules', 'vite', 'bin', 'vite.js');
	// The build the visitor gets: Vitest sets NODE_ENV to "test", which would build Svelte's
	// development version instead, with its extra checks and messages.
	const env: NodeJS.ProcessEnv = { ...process.env, NODE_ENV: 'production' };
	for (const name of Object.keys(env)) if (name.startsWith('VITEST')) delete env[name];
	delete env.TT_RELEASE;
	execFileSync(process.execPath, [vite, 'build', '--config', 'vite.offline.config.ts', '--outDir', folder, '--emptyOutDir', '--logLevel', 'error'], {
		cwd: process.cwd(),
		env,
		stdio: 'pipe'
	});
	const path = join(folder, 'mortgage-vs-super.html');
	return { path, html: readFileSync(path, 'utf8'), done: () => rmSync(folder, { recursive: true, force: true }) };
}

export function sha256(text: string): string {
	return createHash('sha256').update(text, 'utf8').digest('base64');
}

/**
 * The policy, word for word, as approved (step 4's plan, section D). Written out here and not
 * read from the build, so a change to the build's policy fails this test.
 */
export function expectedPolicy(scriptHash: string, styleHash: string): string {
	// The last part allows exactly one style attribute, an empty one, which bits-ui writes when a
	// drawer closes. Its fingerprint is of an empty text (the owner's choice, 2026-11-02).
	return `default-src 'none'; script-src 'sha256-${scriptHash}'; style-src 'sha256-${styleHash}'; base-uri 'none'; form-action 'none'; style-src-attr 'unsafe-hashes' 'sha256-47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU='`;
}

/**
 * Names in the script that send or keep data (section E, Part 1, item 4). A name found inside a
 * library's own code is brought to the owner, never let through by an exception here (the owner,
 * 2026-11-02).
 */
export const SENDING_NAMES: { name: string; pattern: RegExp }[] = [
	{ name: 'fetch', pattern: /\bfetch\b/ },
	{ name: 'XMLHttpRequest', pattern: /\bXMLHttpRequest\b/ },
	{ name: 'WebSocket', pattern: /\bWebSocket\b/ },
	{ name: 'sendBeacon', pattern: /\bsendBeacon\b/ },
	{ name: 'EventSource', pattern: /\bEventSource\b/ },
	{ name: 'WebTransport', pattern: /\bWebTransport\b/ },
	{ name: 'RTCPeerConnection', pattern: /\bRTCPeerConnection\b/ },
	{ name: 'Worker', pattern: /\bWorker\b/ },
	{ name: 'SharedWorker', pattern: /\bSharedWorker\b/ },
	{ name: 'serviceWorker', pattern: /\bserviceWorker\b/ },
	{ name: 'importScripts', pattern: /\bimportScripts\b/ },
	{ name: 'import(', pattern: /\bimport\s*\(/ },
	{ name: '.submit(', pattern: /\.submit\s*\(/ },
	{ name: 'requestSubmit', pattern: /\brequestSubmit\b/ },
	{ name: 'location.href', pattern: /\blocation\s*\.\s*href\b/ },
	{ name: 'location.assign', pattern: /\blocation\s*\.\s*assign\b/ },
	{ name: 'location.replace', pattern: /\blocation\s*\.\s*replace\b/ },
	{ name: 'document.cookie', pattern: /\bdocument\s*\.\s*cookie\b/ },
	{ name: 'localStorage', pattern: /\blocalStorage\b/ },
	{ name: 'sessionStorage', pattern: /\bsessionStorage\b/ },
	{ name: 'indexedDB', pattern: /\bindexedDB\b/ }
];

/**
 * The only web addresses the script may hold, none of them ever requested: the XML namespace names
 * Svelte gives the elements it makes, and the page Svelte names in its error messages, one per
 * error code. A new address is brought to the owner, never added here without their word.
 */
const NAMESPACES = ['http://www.w3.org/1999/xhtml', 'http://www.w3.org/2000/svg', 'http://www.w3.org/1998/Math/MathML', 'http://www.w3.org/1999/xlink'];
const SVELTE_ERROR = /^https:\/\/svelte\.dev\/e\/[a-z_]+$/;
const ADDRESS = /https?:\/\/[^\s"'`)<>\\]+/g;

export function addressAllowed(address: string): boolean {
	return NAMESPACES.includes(address) || SVELTE_ERROR.test(address);
}

/** Attributes that make a browser load something, and elements that do. */
const LOADING_ATTRIBUTE = /\s(src|href|srcset|action|formaction|poster|data|ping|background)\s*=/i;
const LOADING_ELEMENT = /<(a|form|iframe|frame|object|embed|img|base|link)\b/i;
const REFRESH = /<meta\b[^>]*http-equiv\s*=\s*["']?refresh/i;
const POLICY_META = /<meta\b[^>]*http-equiv\s*=\s*["']?Content-Security-Policy["']?[^>]*>/gi;

export interface Parts {
	scripts: { attributes: string; text: string }[];
	styles: string[];
	/** The page with the text of every script and style taken out: its markup only. */
	markup: string;
}

export function parts(html: string): Parts {
	const scripts: Parts['scripts'] = [];
	const styles: string[] = [];
	const markup = html
		.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, (_all, attributes: string, text: string) => {
			scripts.push({ attributes, text });
			return `<script${attributes}></script>`;
		})
		.replace(/<style\b[^>]*>([\s\S]*?)<\/style>/gi, (_all, text: string) => {
			styles.push(text);
			return '<style></style>';
		});
	return { scripts, styles, markup };
}

/** Every reason the file's text fails (section E, Part 1). An empty list is a pass. */
export function problems(html: string): string[] {
	const out: string[] = [];
	const { scripts, styles, markup } = parts(html);

	// 1. One script and one stylesheet, both written inside the file.
	if (scripts.length !== 1) out.push(`has ${scripts.length} scripts, not one`);
	if (scripts.some((s) => /\bsrc\s*=/i.test(s.attributes))) out.push('has a script loaded from an address');
	if (styles.length !== 1) out.push(`has ${styles.length} stylesheets, not one`);

	// 2. Nothing in the markup that loads from an address.
	const element = LOADING_ELEMENT.exec(markup);
	if (element) out.push(`has a <${element[1]}> element`);
	const attribute = LOADING_ATTRIBUTE.exec(markup);
	if (attribute) out.push(`has a ${attribute[1]}= attribute`);
	if (REFRESH.test(markup)) out.push('has a refresh that would load another page');

	// 3. Nothing in the stylesheet that loads.
	for (const style of styles) {
		if (/url\s*\(/i.test(style)) out.push('its stylesheet has url(');
		if (/@import\b/i.test(style)) out.push('its stylesheet has @import');
		if (/@font-face\b/i.test(style)) out.push('its stylesheet has @font-face');
	}

	for (const { text } of scripts) {
		// 4. No name that sends or keeps data.
		for (const { name, pattern } of SENDING_NAMES) {
			const found = pattern.exec(text);
			if (found) out.push(`its script names ${name}: "${lineAround(text, found.index)}"`);
		}
		// Markup the script would make that loads from an address.
		const made = /<(a|form|iframe|frame|object|embed|img|base|link|script)\b/i.exec(text);
		if (made) out.push(`its script makes a <${made[1]}> element`);
		// 5. Only the known addresses.
		for (const address of new Set(text.match(ADDRESS) ?? [])) {
			if (!addressAllowed(address)) out.push(`its script holds the address ${address}`);
		}
	}

	// 6. The policy: one, first in <head>, word for word, with the file's own fingerprints.
	const policies = markup.match(POLICY_META) ?? [];
	if (policies.length !== 1) out.push(`has ${policies.length} security policies, not one`);
	const policy = policies[0];
	if (policy !== undefined) {
		const head = /<head\b[^>]*>\s*(<[^>]*>)/i.exec(markup);
		if (!head || head[1] !== policy) out.push('its security policy is not the first thing in <head>');
		const content = /\bcontent\s*=\s*"([^"]*)"/i.exec(policy)?.[1] ?? '';
		if (scripts.length === 1 && styles.length === 1) {
			const expected = expectedPolicy(sha256(scripts[0].text), sha256(styles[0]));
			if (content !== expected) out.push(`its security policy is not the approved one with the file's own fingerprints: "${content}"`);
		}
	}
	return out;
}

/** The text around a position, for a failure message that points at the line. */
function lineAround(text: string, at: number): string {
	const start = text.lastIndexOf('\n', at) + 1;
	const end = text.indexOf('\n', at);
	return text.slice(start, end === -1 ? undefined : end).trim().slice(0, 160);
}

/** A small page built the way the real file is, for the checker's own tests. */
export function madeUpPage(options: { script?: string; style?: string; policy?: (script: string, style: string) => string; head?: string; body?: string } = {}): string {
	const script = options.script ?? 'document.body.append("figures");';
	const style = options.style ?? 'body { color: black; }';
	const policy = (options.policy ?? ((s, c) => expectedPolicy(sha256(s), sha256(c))))(script, style);
	return [
		'<!doctype html>',
		'<html lang="en-AU">',
		'<head>',
		`<meta http-equiv="Content-Security-Policy" content="${policy}" />`,
		'<meta charset="utf-8" />',
		options.head ?? '',
		`<style>${style}</style>`,
		`<script type="module">${script}</script>`,
		'</head>',
		`<body><main id="tt-offline"></main>${options.body ?? ''}</body>`,
		'</html>'
	].join('\n');
}
