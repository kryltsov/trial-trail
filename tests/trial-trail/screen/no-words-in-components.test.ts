import { describe, it, expect } from 'vitest';
import { screenFiles, screenSource } from '../lib/screen.js';

/**
 * One file holds every sentence (`text.ts`), so the page and "How this calculator works" cannot
 * drift apart and the owner approves the words in one place. A component therefore holds no word
 * a visitor reads: not in its markup, and not in a label a screen reader speaks.
 */

/** Take out every `{...}`, however deeply its braces nest. */
export function withoutBraces(source: string): string {
	let out = '';
	let depth = 0;
	for (const char of source) {
		if (char === '{') depth++;
		else if (char === '}') depth = Math.max(0, depth - 1);
		else if (depth === 0) out += char;
	}
	return out;
}

/** What is left of a component's markup once its code, styles, expressions and tags are gone. */
export function wordsInMarkup(source: string): string {
	const markup = source
		.replace(/<script[\s\S]*?<\/script>/g, '')
		.replace(/<style[\s\S]*?<\/style>/g, '')
		.replace(/<!--[\s\S]*?-->/g, '');
	return withoutBraces(markup)
		.replace(/<[^>]*>/g, ' ')
		.replace(/\s+/g, ' ')
		.trim();
}

/** Labels typed straight into a tag. */
export function typedLabels(source: string): string[] {
	const markup = withoutBraces(source.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, ''));
	return [...markup.matchAll(/\b(aria-label|aria-description|placeholder|title|alt)\s*=\s*"([^"]*[A-Za-z][^"]*)"/g)].map((m) => `${m[1]}="${m[2]}"`);
}

describe('No component holds a word a visitor reads', () => {
	const components = screenFiles('.svelte');

	it('the screen has its components', () => {
		expect(components).toContain('MortgageVsSuper.svelte');
		expect(components.length).toBeGreaterThanOrEqual(5);
	});

	it.each(components)('%s has no word in its markup', (name) => {
		const left = wordsInMarkup(screenSource(name));
		expect(/[A-Za-z]/.test(left), `words left in ${name}: "${left.slice(0, 200)}"`).toBe(false);
	});

	it.each(components)('%s has no label typed into a tag', (name) => {
		expect(typedLabels(screenSource(name))).toEqual([]);
	});

	describe('the checker sees what it must see', () => {
		it('a word in the markup is found', () => {
			expect(wordsInMarkup('<script>let a = 1;</script><p class="x">Hello {a}</p><style>p { color: red; }</style>')).toBe('Hello');
		});

		it('a word inside an expression, a tag or a nested brace is not', () => {
			expect(wordsInMarkup('<p onclick={() => go({ to: "there" })}>{#if a > 1}{TEXT.hello}{/if}</p>')).toBe('');
		});

		it('punctuation and units between tags are allowed', () => {
			expect(/[A-Za-z]/.test(wordsInMarkup('<span>$</span>{value}<span>%</span> - :'))).toBe(false);
		});

		it('a typed label is found, and one filled from the text file is not', () => {
			expect(typedLabels('<button aria-label="Close">x</button>')).toEqual(['aria-label="Close"']);
			expect(typedLabels('<button aria-label={TEXT.common.close}></button>')).toEqual([]);
		});
	});
});
