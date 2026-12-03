/**
 * The walk visitor for markdown code blocks: it resolves the language a block
 * names, tokenizes the body, and attaches the runs to the node it hands back,
 * plus per-line marks when the fence asks for highlighted, numbered or diff lines.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Markdown } from "@sdxc/markdown";

import type { Token } from "./lexer.js";

import { normalizeLanguage, tokenize, tokenizeLines } from "./index.js";

/**
 * One line of a painted block. Renderers draw a block line by line when it carries
 * `lines`, and from `tokens` otherwise.
 */
export interface CodeLine {
	/** The line's runs, without its newline or the diff marker the source wrote. */
	tokens: Token[];
	/** The number shown beside the line, present when the fence asked for `numbers`. */
	number?: number;
	/** Present when the fence's `highlight` ranges include the line. */
	highlighted?: true;
	/** Present on a `diff` fence's lines that start with `+` or `-`. */
	diff?: "added" | "removed";
}

declare module "@sdxc/markdown" {
	namespace Markdown {
		interface Code {
			/** Painted onto the node rather than read from the source, so writing the document back drops it. */
			tokens?: Token[];
			/** Painted like `tokens`, and only when the fence's annotation asked for line marks. */
			lines?: CodeLine[];
		}
	}
}

/**
 * Walk a document with this to paint every code block it holds. A block that
 * names no language is painted as plain, and every block keeps its `content`,
 * so a painted document still writes back as the markdown it came from.
 *
 * A fence's annotation marks lines: `highlight="1,3-5"` highlights them, `numbers`
 * (or `numbers={10}` to start elsewhere) numbers every line, and `diff` reads a
 * leading `+` or `-` as an added or removed line, painting the rest in the fence's language.
 *
 * @example Markdown.walk(document, highlight)
 */
export const highlight = {
	code(node) {
		let language = normalizeLanguage(node.language ?? "plain");
		let tokens = tokenize(node.content, language);
		let lines = markLines(node, language);
		if (lines === undefined) return { ...node, language, tokens };
		return { ...node, language, tokens, lines };
	},
} satisfies Markdown.Visitor;

/**
 * The block's lines with the marks its annotation asked for, or `undefined` when it
 * asked for none. The newline that ends a fence's body opens no line of its own.
 */
function markLines(node: Markdown.Code, language: string): CodeLine[] | undefined {
	let { highlight: ranges, numbers, diff } = node.attributes;
	let start = firstNumber(numbers);
	let marksDiff = diff === true;
	if (typeof ranges !== "string" && start === undefined && !marksDiff) return undefined;

	let body = node.content.endsWith("\n") ? node.content.slice(0, -1) : node.content;
	let sources = body.split("\n");
	let highlighted = typeof ranges === "string" ? lineSet(ranges, sources.length) : undefined;
	let changes = sources.map((source) => (marksDiff ? diffOf(source) : undefined));
	let code = sources
		.map((source, index) => (changes[index] === undefined ? source : source.slice(1)))
		.join("\n");

	return tokenizeLines(code, language).map((line, index) => {
		let marked: CodeLine = { tokens: line.tokens };
		if (start !== undefined) marked.number = start + index;
		if (highlighted?.has(index + 1)) marked.highlighted = true;
		let change = changes[index];
		if (change !== undefined) marked.diff = change;
		return marked;
	});
}

/**
 * The line numbers `"1,3-5"` names, counted from 1 and capped at the block's last line.
 * Pieces that are not a number or an ascending range are skipped, so a typo marks fewer
 * lines rather than failing.
 */
function lineSet(ranges: string, count: number): Set<number> {
	let lines = new Set<number>();
	for (let piece of ranges.split(",")) {
		let match = /^\s*(\d+)\s*(?:-\s*(\d+)\s*)?$/u.exec(piece);
		if (match === null) continue;
		let from = Number(match[1]);
		let to = Math.min(match[2] === undefined ? from : Number(match[2]), count);
		for (let line = from; line <= to; line += 1) lines.add(line);
	}
	return lines;
}

/** `numbers` starts at 1, `numbers={n}` at `n`; any other value numbers nothing. */
function firstNumber(value: Markdown.AttributeValue | undefined): number | undefined {
	if (value === true) return 1;
	if (typeof value === "number" && Number.isInteger(value)) return value;
	return undefined;
}

/** The change a diff line's first character marks. */
function diffOf(source: string): CodeLine["diff"] {
	if (source.startsWith("+")) return "added";
	if (source.startsWith("-")) return "removed";
	return undefined;
}
