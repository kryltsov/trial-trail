import { parse } from 'svelte/compiler';

/**
 * A component's markup as a tree, for tests that ask what sits inside what: every element and
 * every component it uses, with its classes and its `data-` attributes.
 *
 * Read with Svelte's own parser, so an `{#if}` or an `{#each}` around an element does not hide it.
 */
export interface Tag {
	/** `p`, `div`, or a component's name such as `Results` or `Dialog.Content`. */
	name: string;
	/** The class attribute as it is written, with the name of each `class:` directive added. */
	classes: string;
	/** Each plain attribute: its text, or `true` for one with no value or with an expression. */
	attributes: Record<string, string | true>;
	children: Tag[];
}

type Node = { type?: string; [key: string]: unknown };

const isNode = (value: unknown): value is Node => typeof value === 'object' && value !== null;

function attributeText(source: string, attribute: Node): string | true {
	const value = attribute.value;
	if (value === true) return true;
	const parts = Array.isArray(value) ? value : [value];
	if (parts.every((part) => isNode(part) && part.type === 'Text')) return parts.map((part) => (part as Node).data as string).join('');
	// An attribute with an expression in it: its source, so a class typed beside one is still seen.
	return source.slice(attribute.start as number, attribute.end as number);
}

function tagsIn(source: string, node: Node): Tag[] {
	const isTag = node.type === 'RegularElement' || node.type === 'Component' || node.type === 'SvelteElement' || node.type === 'SvelteComponent';
	const children: Tag[] = [];
	for (const [key, value] of Object.entries(node)) {
		if (key === 'attributes' || key === 'expression' || key === 'metadata' || key === 'parent') continue;
		if (Array.isArray(value)) for (const item of value) if (isNode(item)) children.push(...tagsIn(source, item));
		if (!Array.isArray(value) && isNode(value)) children.push(...tagsIn(source, value));
	}
	if (!isTag) return children;

	const attributes: Record<string, string | true> = {};
	const classes: string[] = [];
	for (const attribute of (node.attributes as Node[]) ?? []) {
		if (attribute.type === 'ClassDirective') classes.push(attribute.name as string);
		if (attribute.type !== 'Attribute') continue;
		const text = attributeText(source, attribute);
		attributes[attribute.name as string] = text;
		if (attribute.name === 'class' && text !== true) classes.push(text);
	}
	return [{ name: node.name as string, classes: classes.join(' '), attributes, children }];
}

/** The top-level tags of a component's markup, each with everything inside it. */
export function markupTree(source: string): Tag[] {
	const root = parse(source, { modern: true }) as unknown as Node;
	return tagsIn(source, root.fragment as Node);
}

/** A tag and everything inside it, as one list. */
export function withDescendants(tag: Tag): Tag[] {
	return [tag, ...tag.children.flatMap(withDescendants)];
}

/** Every tag in a component, however deep. */
export function allTags(source: string): Tag[] {
	return markupTree(source).flatMap(withDescendants);
}

export function hasClass(tag: Tag, name: string): boolean {
	return new RegExp(`(^|[^\\w-])${name}([^\\w-]|$)`).test(tag.classes);
}

/** The text of a component's `<style>` block. Empty when it has none. */
export function styleOf(source: string): string {
	return /<style[^>]*>([\s\S]*?)<\/style>/.exec(source)?.[1] ?? '';
}

/** The inside of each `@media` block whose query matches, with nested braces kept whole. */
export function mediaBlocks(css: string, query: RegExp): string[] {
	const blocks: string[] = [];
	const opening = /@media([^{]*)\{/g;
	let m: RegExpExecArray | null;
	while ((m = opening.exec(css))) {
		let depth = 1;
		let at = opening.lastIndex;
		while (at < css.length && depth > 0) {
			if (css[at] === '{') depth++;
			else if (css[at] === '}') depth--;
			at++;
		}
		if (query.test(m[1].trim())) blocks.push(css.slice(opening.lastIndex, at - 1));
		opening.lastIndex = at;
	}
	return blocks;
}

/** Each rule in a run of CSS with no nesting: its selector and its declarations. Comments are dropped first. */
export function rulesIn(css: string): { selector: string; declarations: string }[] {
	const plain = css.replace(/\/\*[\s\S]*?\*\//g, '');
	return [...plain.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((rule) => ({ selector: rule[1].trim().replace(/\s+/g, ' '), declarations: rule[2].trim() }));
}

/** The inside of each `@container` block whose query matches: the `@media` twin, for the tool's own width (F43). */
export function containerBlocks(css: string, query: RegExp): string[] {
	const blocks: string[] = [];
	const opening = /@container([^{]*)\{/g;
	let m: RegExpExecArray | null;
	while ((m = opening.exec(css))) {
		let depth = 1;
		let at = opening.lastIndex;
		while (at < css.length && depth > 0) {
			if (css[at] === '{') depth++;
			else if (css[at] === '}') depth--;
			at++;
		}
		if (query.test(m[1].trim())) blocks.push(css.slice(opening.lastIndex, at - 1));
		opening.lastIndex = at;
	}
	return blocks;
}

/** A style block with every `@media` and `@container` block taken out: the rules that hold at every width and on paper. */
export function outsideAtRules(css: string): string {
	let out = '';
	let at = 0;
	const opening = /@(media|container)[^{]*\{/g;
	let m: RegExpExecArray | null;
	while ((m = opening.exec(css))) {
		out += css.slice(at, m.index);
		let depth = 1;
		let end = opening.lastIndex;
		while (end < css.length && depth > 0) {
			if (css[end] === '{') depth++;
			else if (css[end] === '}') depth--;
			end++;
		}
		at = end;
		opening.lastIndex = end;
	}
	return out + css.slice(at);
}
