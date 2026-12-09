/**
 * Recognizes cross-references while a document parses: each leaf's merged text is
 * matched against the syntaxes a caller registered, outside code, links and image
 * text, and only where the source wrote the characters plainly, never through an escape.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Markdown } from "../index.js";

import type { SourceText } from "./source.js";

import { rewriteTextRun } from "./text-runs.js";

/**
 * One stretch of a merged text node, as the inline phase produced it: where it sits in
 * the node's value and in the leaf's text, and whether it is the source unchanged.
 */
export interface TextPiece {
	from: number;
	to: number;
	start: number;
	end: number;
	verbatim: boolean;
}

/** What one parse carries for its cross-references: the syntaxes, and what it found so far. */
export interface CrossReferenceState {
	syntax: readonly Markdown.CrossReferenceSyntax[];
	/** Each syntax's pattern, copied with the global flag, so matching never moves a caller's `lastIndex`. */
	patterns: readonly RegExp[];
	/** Each syntax's hint, copied without the global flag, so `test` holds no position. */
	hints: readonly (RegExp | undefined)[];
	/** The pieces every text node of the parse was merged from. */
	pieces: WeakMap<Markdown.Text, TextPiece[]>;
	found: Markdown.CrossReference[];
}

/** A match that survived its syntax's `read`, before overlapping ones are dropped. */
interface Candidate {
	start: number;
	end: number;
	order: number;
	source: string;
	found: Markdown.CrossReferenceFound;
}

/**
 * @param syntax - The syntaxes a caller passed to `Markdown.parse`
 * @returns The state one parse threads through every leaf, or `undefined` with none to find
 */
export function crossReferenceState(
	syntax: readonly Markdown.CrossReferenceSyntax[] | undefined,
): CrossReferenceState | undefined {
	if (syntax === undefined || syntax.length === 0) return undefined;
	let patterns = syntax.map(({ pattern }) => {
		let flags = pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`;
		return new RegExp(pattern.source, flags);
	});
	let hints = syntax.map(
		({ hint }) => hint && new RegExp(hint.source, hint.flags.replace(/[gy]/gu, "")),
	);
	return { syntax, patterns, hints, pieces: new WeakMap(), found: [] };
}

/**
 * Splits one leaf's inline nodes around every cross-reference in their prose, adding
 * each to the parse's list. The pieces recorded while merging decide where a match
 * may stand and map it back to the source.
 *
 * @param nodes - The leaf's inline content
 * @param text - The leaf's text, which positions index
 * @param state - The parse's syntaxes and the references found so far
 * @returns The nodes with references in place, or the same array with none found
 */
export function findCrossReferences(
	nodes: Markdown.Inline[],
	text: SourceText,
	state: CrossReferenceState,
): Markdown.Inline[] {
	return rewriteTextRun(nodes, (node, previous) => splitText(node, previous, text, state)) ?? nodes;
}

/**
 * @param state - The parse's state, once every leaf is read
 * @returns Every reference in source order, its fields beside its kind and source
 */
export function listCrossReferences(
	state: CrossReferenceState | undefined,
): Markdown.CrossReferenceOf<readonly Markdown.CrossReferenceSyntax[]>[] {
	if (state === undefined) return [];
	return [...state.found]
		.sort((a, b) => a.position.start.offset - b.position.start.offset)
		.map((node): Markdown.CrossReferenceOf<readonly Markdown.CrossReferenceSyntax[]> => ({
			...node.fields,
			kind: node.kind,
			source: node.source,
			written: node.written,
			position: node.position,
		}));
}

/** One reference in a string, with where it stands in that string. */
export interface ReferenceMatch {
	start: number;
	end: number;
	source: string;
	written: string;
	found: Markdown.CrossReferenceFound;
}

/**
 * The references in one stretch of plain prose, chosen as a parse chooses them: the
 * earliest first, an earlier syntax winning a tie, none overlapping.
 *
 * @param value - Prose written plainly, outside code and links
 * @param previous - The character before it, `""` at the start of a block
 * @param state - The syntaxes to match
 */
export function referencesIn(
	value: string,
	previous: string,
	state: CrossReferenceState,
): ReferenceMatch[] {
	let candidates = candidatesIn(value, previous, undefined, state);
	if (candidates === undefined) return [];
	return chooseMatches(candidates).map((candidate) => ({
		start: candidate.start,
		end: candidate.end,
		source: candidate.source,
		written: value.slice(candidate.start, candidate.end),
		found: candidate.found,
	}));
}

/** One text node split around the references in it, or `undefined` when it holds none. */
function splitText(
	node: Markdown.Text,
	previous: string,
	text: SourceText,
	state: CrossReferenceState,
): Markdown.Inline[] | undefined {
	let recorded = state.pieces.get(node);
	let candidates = candidatesIn(node.value, previous, recorded, state);
	if (candidates === undefined) return undefined;

	let chosen = chooseMatches(candidates);
	let pieces = recorded ?? [plainPiece(node)];

	let split: Markdown.Inline[] = [];
	let cursor = 0;
	for (let candidate of chosen) {
		if (candidate.start > cursor) split.push(slice(node, cursor, candidate.start, pieces, text));
		let reference = referenceNode(node, candidate, pieces, text);
		state.found.push(reference);
		split.push(reference);
		cursor = candidate.end;
	}
	if (cursor < node.value.length) split.push(slice(node, cursor, node.value.length, pieces, text));
	return split;
}

/**
 * Every match of every syntax that the syntax accepts and that the source wrote
 * plainly. The character before the node is prefixed so a pattern's lookbehind sees it.
 */
function candidatesIn(
	value: string,
	previous: string,
	pieces: readonly TextPiece[] | undefined,
	state: CrossReferenceState,
): Candidate[] | undefined {
	let subject: string | undefined;
	let candidates: Candidate[] | undefined;

	for (let order = 0; order < state.patterns.length; order++) {
		let pattern = state.patterns[order];
		let syntax = state.syntax[order];
		if (pattern === undefined || syntax === undefined) continue;
		if (state.hints[order]?.test(value) === false) continue;
		subject ??= previous + value;
		pattern.lastIndex = previous.length;

		for (let match = pattern.exec(subject); match !== null; match = pattern.exec(subject)) {
			if (match[0] === "") {
				pattern.lastIndex += 1;
				continue;
			}
			let start = match.index - previous.length;
			let end = start + match[0].length;
			if (start < 0 || (pieces !== undefined && !isPlain(pieces, start, end))) continue;
			let found = syntax.read(match);
			if (found === undefined) continue;
			candidates ??= [];
			candidates.push({ start, end, order, source: syntax.source, found });
		}
	}

	return candidates;
}

/** The matches to keep: the earliest first, an earlier syntax winning a tie, none overlapping. */
function chooseMatches(candidates: Candidate[]): Candidate[] {
	if (candidates.length < 2) return candidates;
	let chosen: Candidate[] = [];
	let reached = 0;
	for (let candidate of candidates.sort((a, b) => a.start - b.start || a.order - b.order)) {
		if (candidate.start < reached) continue;
		chosen.push(candidate);
		reached = candidate.end;
	}
	return chosen;
}

/**
 * A text node the merge left unrecorded, which is one plain stretch of a single line, so
 * its own position maps every character. A negative `start` marks it as positioned that way.
 */
function plainPiece(node: Markdown.Text): TextPiece {
	return { from: 0, to: node.value.length, start: -1, end: -1, verbatim: true };
}

/** Whether every character in the stretch came from source written without an escape or entity. */
function isPlain(pieces: readonly TextPiece[], start: number, end: number): boolean {
	return pieces.every((piece) => piece.verbatim || piece.to <= start || piece.from >= end);
}

/** The node standing in for one match, its fields stripped of the kind and of unset values. */
function referenceNode(
	node: Markdown.Text,
	candidate: Candidate,
	pieces: readonly TextPiece[],
	text: SourceText,
): Markdown.CrossReference {
	let { kind, ...rest } = candidate.found;
	let fields: Record<string, string | number> = {};
	for (let [name, value] of Object.entries(rest)) {
		if (typeof value === "string" || typeof value === "number") fields[name] = value;
	}

	return {
		type: "crossReference",
		source: candidate.source,
		kind,
		written: node.value.slice(candidate.start, candidate.end),
		fields,
		position: positionOf(node, pieces, candidate.start, candidate.end, text),
	};
}

/** A stretch of a text node as a text node of its own, positioned through its pieces. */
function slice(
	node: Markdown.Text,
	start: number,
	end: number,
	pieces: readonly TextPiece[],
	text: SourceText,
): Markdown.Text {
	return {
		type: "text",
		value: node.value.slice(start, end),
		position: positionOf(node, pieces, start, end, text),
	};
}

/** Where a stretch of a merged node was written; an edge inside an escape takes the escape's bound. */
function positionOf(
	node: Markdown.Text,
	pieces: readonly TextPiece[],
	start: number,
	end: number,
	text: SourceText,
): Markdown.Position {
	if (pieces[0]?.start === -1) return shifted(node.position.start, start, end);
	return text.position(leafIndex(pieces, start, "start"), leafIndex(pieces, end, "end"));
}

/** The stretch of a one-line plain node from `start` to `end`, counted from the node's first point. */
function shifted(origin: Markdown.Point, start: number, end: number): Markdown.Position {
	return {
		start: { line: origin.line, column: origin.column + start, offset: origin.offset + start },
		end: { line: origin.line, column: origin.column + end, offset: origin.offset + end },
	};
}

/** The index in the leaf's text that a value index of the merged node maps to. */
function leafIndex(pieces: readonly TextPiece[], index: number, side: "start" | "end"): number {
	let piece = pieces.find((each) =>
		side === "start"
			? each.from <= index && index < each.to
			: each.from < index && index <= each.to,
	);
	if (piece === undefined) {
		let edge = side === "start" ? pieces[0] : pieces.at(-1);
		return side === "start" ? (edge?.start ?? 0) : (edge?.end ?? 0);
	}
	if (piece.verbatim) return piece.start + (index - piece.from);
	return side === "start" ? piece.start : piece.end;
}
