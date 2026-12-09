/**
 * Cross-references while editing: `#12`, `ENG-381` or `[[Page]]` stay the text the writer
 * typed, and an extension highlights each one with the parser's own rules, optionally
 * asking the app which exist, so the editor shows what the rendered page will link.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Markdown } from "@sdxc/markdown";
import type { ReferenceInText, ReferenceSpan } from "@sdxc/markdown/plugin/cross-references";

import { referenceMatcher } from "@sdxc/markdown/plugin/cross-references";

import type { Decoration } from "./decorations.js";
import type { Editor } from "./editor.js";
import type { Extension } from "./extension.js";
import type { Run } from "./runs.js";
import type { EditorState, Point } from "./state.js";
import type { Textblock } from "./tree.js";

import { insertText } from "./edit.js";
import { deleteBetween } from "./rules.js";
import { runsOf } from "./runs.js";
import { Suggestions } from "./suggest.js";
import { textblocks } from "./tree.js";

/**
 * A reference found in the editor's document, typed from the syntaxes: its kind's fields
 * beside `source` and `written`, and the points it spans.
 *
 * @template Syntax - The syntaxes the extension recognizes
 */
export type EditorReference<Syntax extends readonly Markdown.CrossReferenceSyntax[]> =
	ReferenceInText<Syntax> & { from: Point; to: Point };

/** Types for {@link CrossReferences}. */
export namespace CrossReferences {
	/**
	 * How references are highlighted and checked.
	 *
	 * @template Syntax - The syntaxes the extension recognizes
	 * @template Info - What `resolve` answers for a reference that exists
	 */
	export interface Options<Syntax extends readonly Markdown.CrossReferenceSyntax[], Info> {
		/** @default "reference" */
		highlight?: string;
		/** Drawn instead of `highlight` on a reference `resolve` answered `null` for. @default "reference-unknown" */
		unknown?: string;
		/**
		 * Answers, in the order asked, what each reference points at, or `null` for one that
		 * does not exist. Each reference is asked once; `signal` aborts when every reference
		 * asked has left the document, and a rejection asks again on the next change.
		 */
		resolve?(
			references: ReferenceInText<Syntax>[],
			context: { signal: AbortSignal },
		): Promise<(Info | null)[]>;
		/** How long the document rests before new references are resolved, in milliseconds. @default 300 */
		delay?: number;
	}
}

/** A reference found in a textblock, with the points it spans there. */
interface Located extends ReferenceSpan {
	from: Point;
	to: Point;
}

/** A batch handed to `resolve`, kept until it answers or every reference in it leaves. */
interface Lookup {
	keys: string[];
	controller: AbortController;
}

/**
 * Highlights every cross-reference in the document with `::highlight(reference)`, matching
 * prose outside code and links exactly as `Markdown.parse` does. Its `markdown` option adds
 * the syntaxes to {@link markdownOptions}, so pasted Markdown and the page parse alike.
 *
 * @template Syntax - The syntaxes recognized, in the order the parse is given them
 * @template Info - What `resolve` answers for a reference that exists
 */
export class CrossReferences<
	const Syntax extends readonly Markdown.CrossReferenceSyntax[],
	Info = unknown,
> implements Extension {
	readonly syntax: Syntax;
	readonly options: CrossReferences.Options<Syntax, Info>;
	readonly markdown: { crossReferences: Syntax };
	#find: (text: string, previous?: string) => ReferenceSpan[];
	#found = new WeakMap<Textblock, ReferenceSpan[]>();
	#answers = new Map<string, Info | null>();
	#asked = new Set<string>();
	#queue = new Map<string, ReferenceSpan>();
	#present = new Set<string>();
	#lookups = new Set<Lookup>();
	#timer: ReturnType<typeof setTimeout> | undefined;
	#editor: Editor | undefined;

	/**
	 * @param syntax - The syntaxes to recognize, the same ones the page parses with
	 * @param options - The highlight names and the lookup
	 */
	constructor(syntax: Syntax, options: CrossReferences.Options<Syntax, Info> = {}) {
		this.syntax = syntax;
		this.options = options;
		this.markdown = { crossReferences: syntax };
		this.#find = referenceMatcher(syntax);
	}

	/**
	 * @returns What `resolve` answered for a reference: its info, `null` when it does not
	 * exist, `undefined` while unasked or without `resolve`
	 */
	info(reference: { source: string; written: string }): Info | null | undefined {
		return this.#answers.get(keyOf(reference));
	}

	/** @returns Every reference in the document, in order, as the parse would find it */
	references(state: EditorState): EditorReference<Syntax>[] {
		return this.#located(state) as unknown as EditorReference<Syntax>[];
	}

	/** Every reference in the document, with the points it spans. */
	#located(state: EditorState): Located[] {
		return textblocks(state.document).flatMap(({ node, path }) =>
			this.#inBlock(node as Textblock).map((reference) => ({
				...reference,
				from: { path, offset: reference.start },
				to: { path, offset: reference.end },
			})),
		);
	}

	/** Highlights each reference, and queues the ones never asked about for `resolve`. */
	decorations(state: EditorState, editor: Editor): Decoration[] {
		this.#editor = editor;
		let found = this.#located(state);
		this.#present = new Set(found.map(keyOf));
		if (this.options.resolve) this.#schedule(found);
		let known = this.options.highlight ?? "reference";
		let unknown = this.options.unknown ?? "reference-unknown";
		return found.map(({ from, to, source, written }) => ({
			from,
			to,
			highlight: this.#answers.get(keyOf({ source, written })) === null ? unknown : known,
		}));
	}

	/** The references in one textblock, matched once per version of the block. */
	#inBlock(block: Textblock): ReferenceSpan[] {
		if (block.type === "code") return [];
		let cached = this.#found.get(block);
		if (cached) return cached;
		let found = referencesInRuns(runsOf(block), this.#find);
		this.#found.set(block, found);
		return found;
	}

	/** Queues new references, drops lookups whose references all left, and waits for the rest. */
	#schedule(found: ReferenceSpan[]): void {
		for (let lookup of this.#lookups) {
			if (lookup.keys.some((key) => this.#present.has(key))) continue;
			lookup.controller.abort();
			this.#settle(lookup);
		}
		for (let reference of found) {
			let key = keyOf(reference);
			if (!this.#asked.has(key) && !this.#queue.has(key)) this.#queue.set(key, reference);
		}
		if (this.#queue.size === 0) return;
		clearTimeout(this.#timer);
		this.#timer = setTimeout(() => this.#resolve(), this.options.delay ?? 300);
	}

	/** Asks about every queued reference still in the document, in one call. */
	#resolve(): void {
		let batch = [...this.#queue].filter(([key]) => this.#present.has(key));
		this.#queue.clear();
		if (!this.options.resolve || batch.length === 0) return;
		let lookup: Lookup = { keys: batch.map(([key]) => key), controller: new AbortController() };
		for (let key of lookup.keys) this.#asked.add(key);
		this.#lookups.add(lookup);
		let { signal } = lookup.controller;
		this.options
			.resolve(batch.map(([, reference]) => reference) as ReferenceInText<Syntax>[], { signal })
			.then(
				(answers) => {
					if (signal.aborted) return;
					for (let [index, key] of lookup.keys.entries()) {
						let answer = answers[index];
						if (answer !== undefined) this.#answers.set(key, answer);
					}
					this.#settle(lookup);
					this.#editor?.redecorate();
				},
				() => this.#settle(lookup),
			);
	}

	/** Ends a lookup, so a reference it left unanswered is asked about again. */
	#settle(lookup: Lookup): void {
		this.#lookups.delete(lookup);
		for (let key of lookup.keys) {
			if (!this.#answers.has(key)) this.#asked.delete(key);
		}
	}
}

/**
 * Highlights the cross-references the syntaxes recognize as the writer types, the text
 * staying exactly what was typed so the page's own parse links it.
 *
 * @param syntax - The syntaxes the page parses with
 * @param options - The highlight names and an optional `resolve` lookup
 * @example new Editor(document, { extensions: [...defaultExtensions(), crossReferences([github({ repository: "acme/app" })])] })
 */
export function crossReferences<
	const Syntax extends readonly Markdown.CrossReferenceSyntax[],
	Info = unknown,
>(
	syntax: Syntax,
	options: CrossReferences.Options<Syntax, Info> = {},
): CrossReferences<Syntax, Info> {
	return new CrossReferences(syntax, options);
}

/**
 * Reads runs as the parser reads a block's inline nodes: text outside links and code is
 * matched with the character before it, a break reads as a newline, and a link, code or
 * other atom as a word character.
 */
function referencesInRuns<Found extends { start: number; end: number }>(
	runs: Run[],
	find: (text: string, previous?: string) => Found[],
): Found[] {
	let found: Found[] = [];
	let offset = 0;
	let previous = "";
	for (let run of runs) {
		if (run.kind === "atom") {
			offset += 1;
			let { type } = run.node;
			if (type === "hardBreak" || type === "softBreak") previous = "\n";
			else if (type !== "inlineHtml" && type !== "comment") previous = "x";
			continue;
		}
		let opaque = run.marks.some((mark) => mark.type === "link" || mark.type === "code");
		if (opaque) {
			previous = "x";
		} else {
			for (let each of find(run.text, previous)) {
				found.push({ ...each, start: each.start + offset, end: each.end + offset });
			}
			previous = run.text.slice(-1) || previous;
		}
		offset += run.text.length;
	}
	return found;
}

/** The cache key of a reference: the same text in the same syntax names the same thing. */
function keyOf(reference: { source: string; written: string }): string {
	return `${reference.source}\u0000${reference.written}`;
}

/** An item a reference menu offers: the text a pick inserts, such as `#123` or `acme/api#4`. */
export interface ReferenceSuggestion {
	written: string;
}

/**
 * A menu that completes references as plain text: picking an item replaces the trigger and
 * query with its `written` text and a space, which the page's parse then links. `items` is
 * the app's own lookup, aborted on the next keystroke.
 *
 * @example referenceSuggestions({ items: async (query) => (await searchIssues(query)).map((issue) => ({ written: `#${issue.number}`, title: issue.title })) })
 */
export function referenceSuggestions<Item extends ReferenceSuggestion>(options: {
	/** @default "#" */
	trigger?: string;
	items: Suggestions.Options<Item>["items"];
}): Suggestions<Item> {
	return new Suggestions<Item>({
		trigger: options.trigger ?? "#",
		items: options.items,
		select(item, { state, range }) {
			let next = deleteBetween(state, range.from, range.to);
			return insertText(next, `${item.written} `);
		},
	});
}
