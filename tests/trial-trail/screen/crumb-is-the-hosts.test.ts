import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { parse } from 'svelte/compiler';
import { join } from 'node:path';
import { allTags, hasClass, withDescendants } from '../lib/markup.js';
import { screenSource } from '../lib/screen.js';

/**
 * The row of ways back above the heading (step 10 of the simple version, the owner, 2026-11-23),
 * like a breadcrumb: the host's own link back to where the tool is listed, then, in the calculator, a
 * slash and the tool's "Back to the introduction".
 *
 * The link is the host's, never the tool's: the tool takes it as a snippet, `crumb`, and draws
 * nothing in its place when none is given, so the open-source tool and the offline file carry no
 * link (`two-views-markup.test.ts` holds every screen file to no `<a>`). The slash is drawn, hidden
 * from a screen reader, and only when there is a host link to separate. The row is off paper.
 */
const SOURCE = screenSource('MortgageVsSuper.svelte');
const SCRIPT = /<script[^>]*>([\s\S]*?)<\/script>/.exec(SOURCE)?.[1] ?? '';
const tags = allTags(SOURCE);
const crumbs = tags.filter((tag) => tag.attributes['data-block'] === 'crumbs');
const flat = SOURCE.replace(/\s+/g, ' ');

describe("The row of ways back: the host's link, then the tool's", () => {
	it('the tool takes the link as an optional snippet, with no default', () => {
		expect(SCRIPT).toMatch(/import \{ flushSync, tick, type Snippet \} from 'svelte';/);
		expect(SCRIPT).toMatch(/\n\t\tcrumb\n\t\}: \{/);
		expect(SCRIPT).toContain('crumb?: Snippet;');
		expect(flat).toContain('{#if crumb}{@render crumb()}{/if}');
	});

	it('one row, off paper, above the heading, holding the way back to the introduction', () => {
		expect(crumbs).toHaveLength(1);
		const row = crumbs[0];
		expect(hasClass(row, 'tt-screen')).toBe(true);
		const h1 = tags.find((tag) => tag.name === 'h1')!;
		expect(tags.indexOf(row)).toBeLessThan(tags.indexOf(h1));
		expect(withDescendants(row).some((tag) => tag.attributes['data-block'] === 'back')).toBe(true);
		// Not drawn at all on the introduction when there is no host link (the offline file).
		expect(flat).toContain(`<div class="tt-crumbs tt-screen" data-block="crumbs" class:tt-crumbs-none={!crumb && view !== 'calculator'}>`);
	});

	it("the host's link is drawn inside that row, so it is never printed", () => {
		// Every `{@render crumb()}` in the markup, with the elements around it, innermost last.
		type Node = { type?: string; name?: string; attributes?: Node[]; value?: Node[] | boolean; data?: string; expression?: { callee?: { name?: string } }; [key: string]: unknown };
		const found: Node[][] = [];
		const visit = (node: unknown, around: Node[]) => {
			if (!node || typeof node !== 'object') return;
			if (Array.isArray(node)) return node.forEach((item) => visit(item, around));
			const n = node as Node;
			if (n.type === 'RenderTag' && n.expression?.callee?.name === 'crumb') found.push(around);
			const next = n.type === 'RegularElement' ? [...around, n] : around;
			for (const [key, value] of Object.entries(n)) if (key !== 'parent' && key !== 'metadata') visit(value, next);
		};
		visit((parse(SOURCE, { modern: true }) as unknown as Node).fragment, []);
		expect(found).toHaveLength(1);
		const attribute = (element: Node, name: string) => {
			const value = element.attributes?.find((a) => a.type === 'Attribute' && a.name === name)?.value;
			return Array.isArray(value) ? value.map((part) => part.data ?? '').join('') : '';
		};
		// Its nearest element is the row, and the row carries `tt-screen`, the class paper leaves off.
		const row = found[0].at(-1)!;
		expect(attribute(row, 'data-block')).toBe('crumbs');
		expect(attribute(row, 'class').split(' ')).toEqual(['tt-crumbs', 'tt-screen']);
	});

	it('the slash is drawn only with a host link, hidden from a screen reader, and is no character', () => {
		const slash = /\{#if crumb\}<svg class="tt-crumb-slash"([^>]*)>/.exec(flat);
		expect(slash).not.toBeNull();
		expect(slash![1]).toContain('aria-hidden="true"');
		expect(slash![1]).toContain('focusable="false"');
		const row = flat.slice(flat.indexOf('<div class="tt-crumbs'), flat.indexOf('<h1'));
		expect(row.replace(/<[^>]*>|\{[^}]*\}|<!--[\s\S]*?-->/g, '').trim()).toBe('');
	});

	it('the offline file gives no link', () => {
		const offline = readFileSync(join(process.cwd(), 'src', 'trial-trail-offline', 'main.ts'), 'utf8');
		expect(offline).not.toContain('crumb');
	});
});
