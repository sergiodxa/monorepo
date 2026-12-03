/**
 * Reads the runs and lines a syntax highlighter paints onto a code node. They arrive as
 * fields another package declares, so both renderers narrow them structurally here and
 * draw raw source whenever they are malformed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Markdown } from "../index.js";

/** One painted run of source, shaped structurally so a document painted elsewhere renders here. */
export interface CodeToken {
	type: string;
	value: string;
}

/**
 * Painted runs ride on the node as a field another package attaches, so they are
 * read as unknown and narrowed here, which keeps the renderers free of a syntax
 * highlighter.
 */
export function codeTokens(node: Markdown.Code): CodeToken[] {
	let tokens = (node as { tokens?: unknown }).tokens;
	if (!Array.isArray(tokens)) return [];
	return tokens.filter(isToken);
}

/** One painted line, shaped structurally like the runs. */
export interface CodeLine {
	tokens: CodeToken[];
	number?: number;
	highlighted?: boolean;
	diff?: "added" | "removed";
}

/**
 * Painted lines ride on the node beside `tokens`. A malformed field draws the block from
 * its runs instead, and a malformed mark is dropped from its line.
 */
export function codeLines(node: Markdown.Code): CodeLine[] {
	let lines = (node as { lines?: unknown }).lines;
	if (!Array.isArray(lines)) return [];
	let read: CodeLine[] = [];
	for (let value of lines) {
		let line = readLine(value);
		if (line === undefined) return [];
		read.push(line);
	}
	return read;
}

/** One line read from an unknown value, or `undefined` when its runs are not runs. */
function readLine(value: unknown): CodeLine | undefined {
	if (typeof value !== "object" || value === null) return undefined;
	let { tokens, number, highlighted, diff } = value as Record<string, unknown>;
	if (!Array.isArray(tokens) || !tokens.every(isToken)) return undefined;
	let line: CodeLine = { tokens };
	if (typeof number === "number" && Number.isFinite(number)) line.number = number;
	if (highlighted === true) line.highlighted = true;
	if (diff === "added" || diff === "removed") line.diff = diff;
	return line;
}

/** Guards the painted runs, so a malformed field draws the raw source instead of throwing. */
function isToken(value: unknown): value is CodeToken {
	if (typeof value !== "object" || value === null) return false;
	let candidate = value as { type?: unknown; value?: unknown };
	return typeof candidate.type === "string" && typeof candidate.value === "string";
}
