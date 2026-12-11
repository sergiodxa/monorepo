/**
 * Cuts Liquid source into text, `{{ }}` output and `{% %}` tag tokens, recording each
 * delimiter's `-` whitespace control and keeping text as written, and reads the bodies of
 * `raw`, `comment` and `doc` as they are. A `{% liquid %}` tag becomes one token holding
 * the tokens of its lines, so the parser reads them as a block of their own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";

import type { Liquid } from "../index.js";

import type { SourceMap } from "./source.js";

import { LiquidParseError } from "./errors.js";

/** A run of template text between tags, as written. */
export interface TextToken {
	kind: "text";
	value: string;
	start: number;
	end: number;
}

/** The body of `raw`, spanning the body, with the trim markers of `raw` and `endraw`. */
export interface RawToken {
	kind: "raw";
	value: string;
	trim?: Liquid.Trim;
	endTrim?: Liquid.Trim;
	start: number;
	end: number;
}

/** A `{{ … }}` with its inner markup. */
export interface OutputToken {
	kind: "output";
	markup: string;
	trim?: Liquid.Trim;
	start: number;
	end: number;
}

/** A `{% name markup %}` with its name split off. */
export interface TagToken {
	kind: "tag";
	name: string;
	markup: string;
	trim?: Liquid.Trim;
	start: number;
	end: number;
}

/** A `comment`, `doc` or inline `#` comment, with its text. */
export interface CommentToken {
	kind: "comment";
	comment: Liquid.Comment["kind"];
	text: string;
	trim?: Liquid.Trim;
	endTrim?: Liquid.Trim;
	start: number;
	end: number;
}

/** A `{% liquid %}` tag and the tokens of its lines, each spanning the whole tag. */
export interface LiquidToken {
	kind: "liquid";
	lines: Token[];
	trim?: Liquid.Trim;
	start: number;
	end: number;
}

/** Any token the lexer emits. */
export type Token = TextToken | RawToken | OutputToken | TagToken | CommentToken | LiquidToken;

/** A tag name as Liquid reads it: `#` for an inline comment, or a word. */
const TAG_NAME = /^(#|[A-Za-z_][\w-]*)\s*/;

/**
 * The trim markers of a delimiter, absent when it has none, so an untrimmed node stays small.
 *
 * @param left - Whether it opens with `-`
 * @param right - Whether it closes with `-`
 */
export function trimOf(left: boolean, right: boolean): Liquid.Trim | undefined {
	if (left && right) return { left: true, right: true };
	if (left) return { left: true };
	if (right) return { right: true };
	return undefined;
}

/**
 * Reads source into tokens.
 *
 * @param source - The template text
 * @param map - Offsets to points, for error positions
 * @returns The tokens, or the first unterminated delimiter
 */
export function tokenize(source: string, map: SourceMap): Result<Token[], LiquidParseError> {
	let tokens: Token[] = [];
	let cursor = 0;

	while (cursor < source.length) {
		let open = findOpen(source, cursor);
		if (open === -1) {
			pushText(tokens, source, cursor, source.length);
			break;
		}

		let isOutput = source.charCodeAt(open + 1) === 123;
		let trimLeft = source.charCodeAt(open + 2) === 45;
		pushText(tokens, source, cursor, open);

		let close = findClose(source, open + 2, isOutput ? "}}" : "%}");
		if (close === -1) {
			return failure(
				new LiquidParseError(
					isOutput ? "unterminated-output" : "unterminated-tag",
					{},
					map.position(open, source.length),
				),
			);
		}

		let innerStart = trimLeft ? open + 3 : open + 2;
		let trimRight = source.charCodeAt(close - 1) === 45 && close - 1 >= open + 2;
		let innerEnd = trimRight ? close - 1 : close;
		let end = close + 2;
		let inner = innerEnd > innerStart ? source.slice(innerStart, innerEnd) : "";
		let trim = trimOf(trimLeft, trimRight);

		if (isOutput) {
			let token: OutputToken = { kind: "output", markup: inner.trim(), start: open, end };
			tokens.push(withTrim(token, trim));
			cursor = end;
			continue;
		}

		let trimmed = inner.trim();
		let name = TAG_NAME.exec(trimmed);
		if (!name) {
			return failure(new LiquidParseError("missing-tag-name", {}, map.position(open, end)));
		}

		let tagName = name[1]!;
		let markup = trimmed.slice(name[0].length).trimEnd();

		if (tagName === "#") {
			let token: CommentToken = {
				kind: "comment",
				comment: "inline",
				text: markup,
				start: open,
				end,
			};
			tokens.push(withTrim(token, trim));
			cursor = end;
			continue;
		}

		if (tagName === "raw" || tagName === "comment" || tagName === "doc") {
			let body = readVerbatim(source, end, tagName);
			if (!body) {
				return failure(
					new LiquidParseError(
						"unclosed-tag",
						{ tag: tagName, end: `end${tagName}` },
						map.position(open, end),
					),
				);
			}
			let value = source.slice(end, body.contentEnd);
			let endTrim = trimOf(body.trimLeft, body.trimRight);
			if (tagName === "raw") {
				let token: RawToken = { kind: "raw", value, start: end, end: body.contentEnd };
				tokens.push(withEndTrim(withTrim(token, trim), endTrim));
			} else {
				let comment: CommentToken["comment"] = tagName === "doc" ? "doc" : "block";
				let token: CommentToken = {
					kind: "comment",
					comment,
					text: value,
					start: open,
					end: body.end,
				};
				tokens.push(withEndTrim(withTrim(token, trim), endTrim));
			}
			cursor = body.end;
			continue;
		}

		if (tagName === "liquid") {
			let lines: Token[] = [];
			pushLiquidLines(lines, markup, open, end);
			let token: LiquidToken = { kind: "liquid", lines, start: open, end };
			tokens.push(withTrim(token, trim));
			cursor = end;
			continue;
		}

		let token: TagToken = { kind: "tag", name: tagName, markup, start: open, end };
		tokens.push(withTrim(token, trim));
		cursor = end;
	}

	return success(tokens);
}

/** Sets a token's or node's `trim` when it has one, leaving the field out otherwise. */
export function withTrim<T extends { trim?: Liquid.Trim }>(
	target: T,
	trim: Liquid.Trim | undefined,
): T {
	if (trim) target.trim = trim;
	return target;
}

/** Sets a token's or node's `endTrim` when it has one, leaving the field out otherwise. */
export function withEndTrim<T extends { endTrim?: Liquid.Trim }>(
	target: T,
	trim: Liquid.Trim | undefined,
): T {
	if (trim) target.endTrim = trim;
	return target;
}

/** Finds the next `{{` or `{%` from `from`, or -1. */
function findOpen(source: string, from: number): number {
	let index = source.indexOf("{", from);
	while (index !== -1) {
		let next = source.charCodeAt(index + 1);
		if (next === 123 || next === 37) return index;
		index = source.indexOf("{", index + 1);
	}
	return -1;
}

/** Finds `delimiter` from `from`, skipping quoted strings, or -1. */
function findClose(source: string, from: number, delimiter: string): number {
	let first = delimiter.charCodeAt(0);
	let second = delimiter.charCodeAt(1);
	let quote = 0;
	for (let index = from; index < source.length - 1; index++) {
		let code = source.charCodeAt(index);
		if (quote) {
			if (code === quote) quote = 0;
			continue;
		}
		if (code === 34 || code === 39) {
			let closing = source.indexOf(String.fromCharCode(code), index + 1);
			let candidate = source.indexOf(delimiter, index + 1);
			if (closing !== -1 && (candidate === -1 || closing < candidate)) {
				quote = code;
			}
			continue;
		}
		if (code === first && source.charCodeAt(index + 1) === second) return index;
	}
	return -1;
}

/** Pushes the text between two tags, as written. */
function pushText(tokens: Token[], source: string, start: number, end: number): void {
	if (start === end) return;
	tokens.push({ kind: "text", value: source.slice(start, end), start, end });
}

/** Where a `raw`, `comment` or `doc` body ends, and the whitespace control on its end tag. */
interface VerbatimBody {
	contentEnd: number;
	end: number;
	trimLeft: boolean;
	trimRight: boolean;
}

/** The end of a `raw` body: the first `endraw` tag, whatever comes before it. */
const END_RAW = /\{%(-?)\s*endraw\s*(-?)%\}/g;

/** A tag inside a `comment` or `doc` body, read only for its name and whitespace control. */
interface InnerTag {
	index: number;
	end: number;
	text: string;
	trimLeft: boolean;
	trimRight: boolean;
}

/**
 * Finds the next tag from `from`, spanning its `{%` to the first `%}` after it. A body with
 * no `%}` left holds no further tag, so the search ends there and stays linear in the source.
 */
function nextInnerTag(source: string, from: number): InnerTag | null {
	let index = source.indexOf("{%", from);
	if (index === -1) return null;
	let close = source.indexOf("%}", index + 2);
	if (close === -1) return null;
	let trimLeft = source[index + 2] === "-";
	let trimRight = close > index + 2 + (trimLeft ? 1 : 0) && source[close - 1] === "-";
	return { index, end: close + 2, text: source.slice(index, close + 2), trimLeft, trimRight };
}

/** The first word of a tag, as `comment` reads it. */
function firstName(tag: InnerTag): string {
	return /^\{%-?\s*(\w*)/.exec(tag.text)?.[1] ?? "";
}

/** The word after the last `{%` of a tag, as `doc` reads its end tag. */
function lastName(tag: InnerTag): string | undefined {
	return /^\{%-?\s*(\w+)/.exec(tag.text.slice(tag.text.lastIndexOf("{%")))?.[1];
}

/**
 * Reads past the body of `raw`, `comment` or `doc`. A raw body ends at the first
 * `endraw`. A comment nests, so a `{% comment %}` inside one needs its own end tag, and
 * a `raw` inside it hides its body; a doc ends at the first `enddoc`, ignoring the rest.
 */
function readVerbatim(source: string, from: number, name: string): VerbatimBody | null {
	if (name === "raw") return endRaw(source, from);
	let depth = 1;
	let tag = nextInnerTag(source, from);
	while (tag) {
		let next = tag.end;
		let tagName = name === "doc" ? lastName(tag) : firstName(tag);
		if (name === "comment" && tagName === "raw") {
			let raw = endRaw(source, tag.end);
			if (!raw) return null;
			next = raw.end;
		} else if (name === "comment" && tagName === "comment") {
			depth++;
		} else if (tagName === `end${name}` && --depth === 0) {
			return {
				contentEnd: tag.index,
				end: tag.end,
				trimLeft: tag.trimLeft,
				trimRight: tag.trimRight,
			};
		}
		tag = nextInnerTag(source, next);
	}
	return null;
}

/** Finds the `endraw` that closes a raw body starting at `from`. */
function endRaw(source: string, from: number): VerbatimBody | null {
	END_RAW.lastIndex = from;
	let match = END_RAW.exec(source);
	if (!match) return null;
	return {
		contentEnd: match.index,
		end: match.index + match[0].length,
		trimLeft: match[1] === "-",
		trimRight: match[2] === "-",
	};
}

/**
 * Splits the body of `{% liquid %}` into one token per line, reading a nested `liquid`
 * line as the lines of its own markup, a `#` line as an inline comment, and the lines
 * from `comment` to its `endcomment` as one block comment. Every line takes the enclosing
 * tag's span, since a line has no delimiters of its own to point at.
 */
function pushLiquidLines(tokens: Token[], markup: string, start: number, end: number): void {
	let depthComment = 0;
	let commentLines: string[] = [];
	for (let raw of markup.split("\n")) {
		let line = raw.trim();
		if (!line) continue;
		let name = TAG_NAME.exec(line);
		if (depthComment > 0) {
			let inner = name?.[1];
			if (inner === "comment") depthComment++;
			if (inner === "endcomment" && --depthComment === 0) {
				tokens.push(liquidComment(commentLines, start, end));
				commentLines = [];
				continue;
			}
			commentLines.push(line);
			continue;
		}
		if (!name) continue;
		let tagName = name[1]!;
		if (tagName === "#") {
			let text = line.slice(name[0].length);
			tokens.push({ kind: "comment", comment: "inline", text, start, end });
			continue;
		}
		if (tagName === "liquid") {
			pushLiquidLines(tokens, line.slice(name[0].length), start, end);
			continue;
		}
		if (tagName === "comment") {
			depthComment = 1;
			continue;
		}
		if (tagName === "endcomment") continue;
		tokens.push({
			kind: "tag",
			name: tagName,
			markup: line.slice(name[0].length).trimEnd(),
			start,
			end,
		});
	}
	if (depthComment > 0) tokens.push(liquidComment(commentLines, start, end));
}

/** A block comment read from the lines of `{% liquid %}`, its text the lines it held. */
function liquidComment(lines: string[], start: number, end: number): CommentToken {
	return { kind: "comment", comment: "block", text: lines.join("\n"), start, end };
}
