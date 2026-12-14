/**
 * The lexical pass that turns JSONC into JSON: of exactly the same length for `strip`, so an
 * offset into the result is an offset into the text the user wrote, or as short as it can be
 * for `parse`, so `JSON.parse` reads as little as possible.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** A problem at a position in the text, before it is turned into a line and column. */
export interface Issue {
	offset: number;
	reason: string;
}

/** The stripped text, and the unterminated block comment that cut it short, when there is one. */
export interface Scan {
	text: string;
	issue: Issue | null;
}

/**
 * JSONC text as same-length JSON: `//` and `/* *\/` comments and trailing commas in objects and
 * arrays become spaces, outside strings only, with the line breaks inside a block comment kept
 * so line numbers survive. A comma counts as trailing only after a value, so `[,]` stays invalid.
 *
 * @example strip('{ "a": 1, // one\n}') // '{ "a": 1         \n}'
 */
export function strip(text: string): string {
	return rewrite(text, true).text;
}

/** {@link strip}, also reporting a block comment that never closes, which `parse` rejects. */
export function scan(text: string): Scan {
	return rewrite(text, true);
}

/**
 * JSONC text as JSON that `JSON.parse` reads to the same value as {@link strip}'s, written as
 * short as it can be: each comment becomes one space, so the tokens around it stay apart, and
 * each trailing comma is dropped. A text with nothing to remove comes back as the same string.
 */
export function compact(text: string): Scan {
	return rewrite(text, false);
}

/**
 * The single pass behind {@link strip} and {@link compact}. Text is copied in slices between
 * the comments and trailing commas it replaces, strings are skipped by their closing quote, and
 * `previous` holds the last significant character, which decides whether a comma is trailing.
 */
function rewrite(text: string, sameLength: boolean): Scan {
	let length = text.length;
	let output = "";
	let copied = 0;
	let issue: Issue | null = null;
	let previous = 0;
	let index = 0;
	if (text.charCodeAt(0) === BYTE_ORDER_MARK) {
		output = " ";
		copied = 1;
		index = 1;
	}
	while (index < length) {
		let code = text.charCodeAt(index);
		if (code === QUOTE) {
			index = stringEnd(text, index);
			previous = QUOTE;
			continue;
		}
		if (code === SPACE || code === LINE_FEED || code === TAB || code === CARRIAGE_RETURN) {
			index += 1;
			continue;
		}
		if (code === SLASH) {
			let next = text.charCodeAt(index + 1);
			if (next === SLASH || next === ASTERISK) {
				let end = commentEnd(text, index, next);
				if (end === -1) {
					issue = { offset: index, reason: "Unterminated block comment" };
					end = length;
				}
				output += text.slice(copied, index) + blank(text, index, end, sameLength);
				copied = end;
				index = end;
				continue;
			}
		} else if (code === COMMA && followsValue(previous)) {
			let next = text.charCodeAt(significantAfter(text, index + 1));
			if (next === CLOSE_BRACE || next === CLOSE_BRACKET) {
				output += sameLength ? `${text.slice(copied, index)} ` : text.slice(copied, index);
				copied = index + 1;
			}
		}
		previous = code;
		index += 1;
	}
	if (copied === 0) return { text, issue };
	return { text: output + text.slice(copied), issue };
}

/** Whether a comma after the significant character `code` closes a value, so it can trail. */
function followsValue(code: number): boolean {
	return (
		code !== 0 && code !== OPEN_BRACKET && code !== OPEN_BRACE && code !== COMMA && code !== COLON
	);
}

/** The index just past the string opening at `start`, or the end of the text when it never closes. */
function stringEnd(text: string, start: number): number {
	let from = start + 1;
	while (true) {
		let close = text.indexOf('"', from);
		if (close === -1) return text.length;
		let before = close - 1;
		while (text.charCodeAt(before) === BACKSLASH) before -= 1;
		if ((close - before) % 2 === 1) return close + 1;
		from = close + 1;
	}
}

/**
 * The index just past the comment opening at `start`, whose second character is `kind`; `-1`
 * for a block comment that never closes. A line comment ends before its line break.
 */
function commentEnd(text: string, start: number, kind: number): number {
	if (kind === SLASH) {
		let index = start + 2;
		while (index < text.length) {
			let code = text.charCodeAt(index);
			if (code === LINE_FEED || code === CARRIAGE_RETURN) return index;
			index += 1;
		}
		return index;
	}
	let close = text.indexOf("*/", start + 2);
	return close === -1 ? -1 : close + 2;
}

/** The index of the first character at or after `start` that is neither whitespace nor a comment. */
function significantAfter(text: string, start: number): number {
	let index = start;
	while (index < text.length) {
		let code = text.charCodeAt(index);
		if (code === SPACE || code === LINE_FEED || code === TAB || code === CARRIAGE_RETURN) {
			index += 1;
			continue;
		}
		let next = text.charCodeAt(index + 1);
		if (code !== SLASH || (next !== SLASH && next !== ASTERISK)) return index;
		let end = commentEnd(text, index, next);
		if (end === -1) return text.length;
		index = end;
	}
	return index;
}

/**
 * What replaces the comment at `[start, end)`: spaces of its length with its line breaks kept
 * when offsets must survive, one space otherwise.
 */
function blank(text: string, start: number, end: number, sameLength: boolean): string {
	if (!sameLength) return " ";
	if (text.charCodeAt(start + 1) === SLASH) return " ".repeat(end - start);
	return text.slice(start, end).replace(NOT_LINE_BREAK, " ");
}

/** JSON's four whitespace characters; anything else between tokens is an error. */
export function isWhitespace(char: string | undefined): boolean {
	return char === " " || char === "\t" || char === "\n" || char === "\r";
}

/** Every character of a block comment that becomes a space. */
const NOT_LINE_BREAK = /[^\n\r]/g;

const BYTE_ORDER_MARK = 0xfeff;
const TAB = 0x09;
const LINE_FEED = 0x0a;
const CARRIAGE_RETURN = 0x0d;
const SPACE = 0x20;
const QUOTE = 0x22;
const ASTERISK = 0x2a;
const COMMA = 0x2c;
const SLASH = 0x2f;
const COLON = 0x3a;
const OPEN_BRACKET = 0x5b;
const BACKSLASH = 0x5c;
const CLOSE_BRACKET = 0x5d;
const OPEN_BRACE = 0x7b;
const CLOSE_BRACE = 0x7d;
