/**
 * Liquid's standard filters, plus `raw` and `json`. Filters that return HTML label it:
 * `escape` returns markup, and `newline_to_br` returns the input as values with the
 * `<br />` tags as markup, so the HTML renderer writes Liquid's string and the Remix
 * renderer still escapes the data.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Liquid } from "../index.js";

import type { Zone } from "./strftime.js";

import { strftime } from "./strftime.js";
import {
	Captured,
	equals,
	LiquidRange,
	isEmpty,
	isTruthy,
	lookup,
	Markup,
	plain,
	SelfDrop,
	toText,
} from "./values.js";

/** The moment `date: "now"` reads during the current evaluation, set and restored around it. */
export const CLOCK: { now: Date | undefined } = { now: undefined };

/** Characters `escape` replaces, and their entities. */
const ENTITIES: Record<string, string> = {
	"&": "&amp;",
	"<": "&lt;",
	">": "&gt;",
	'"': "&quot;",
	"'": "&#39;",
};

/**
 * Reads a filter input or argument as a number, as Liquid does: a decimal string parses,
 * any other string reads its leading integer, and anything else is 0.
 */
function toNumber(value: unknown): number {
	if (typeof value === "number") return value;
	if (typeof value === "string") {
		let trimmed = value.trim();
		if (/^-?\d+\.\d+$/.test(trimmed)) return Number(trimmed);
		let leading = /^[-+]?\d+/.exec(trimmed);
		return leading ? Number(leading[0]) : 0;
	}
	return 0;
}

/** Digits after the decimal point in a number's shortest form, or null in exponent form. */
function decimals(value: number): number | null {
	if (Number.isInteger(value) && Math.abs(value) < 1e21) return 0;
	let text = String(value);
	if (text.includes("e")) return null;
	let point = text.indexOf(".");
	return point === -1 ? 0 : text.length - point - 1;
}

/**
 * Rounds a sum, difference or product to the decimals its operands had, so arithmetic on
 * decimals reads as Liquid's decimal arithmetic does: `0.1 | plus: 0.2` is `0.3`.
 */
function decimal(result: number, places: number | null): number {
	if (places === null || places > 20 || !Number.isFinite(result)) return result;
	if (Number.isInteger(result) && result !== 0 && Math.abs(result) < 1e21) return result;
	return Number(result.toFixed(places));
}

/** The larger of two operands' decimal places, for a sum or difference. */
function widest(left: number, right: number): number | null {
	let a = decimals(left);
	let b = decimals(right);
	return a === null || b === null ? null : Math.max(a, b);
}

/**
 * Reads an input as an array: arrays as is, a range as its members, nil as empty, and
 * anything else, a hash included, as one item.
 */
function toArray(value: unknown): unknown[] {
	if (Array.isArray(value)) return value;
	if (value === null || value === undefined) return [];
	if (value instanceof LiquidRange) {
		return Array.from({ length: value.size }, (_, i) => value.start + i);
	}
	if (typeof value === "object" && !(value instanceof SelfDrop) && Symbol.iterator in value) {
		return [...(value as Iterable<unknown>)];
	}
	return [value];
}

/**
 * The first or last member as the `first` and `last` filters read it: of an array, a
 * range or a string, and a hash's first `[key, value]` pair; anything else has none.
 */
function edge(value: unknown, last: boolean): unknown {
	if (typeof value === "string" || Array.isArray(value)) return last ? value.at(-1) : value[0];
	if (value instanceof LiquidRange) return last ? value.end : value.start;
	if (last || typeof value !== "object" || value === null || value instanceof SelfDrop) {
		return undefined;
	}
	return lookup(value, "first");
}

/** Flattens nested arrays, as Liquid does before `map`, `where` and the other array filters. */
function flatten(value: unknown): unknown[] {
	return toArray(value).flat(Infinity);
}

/**
 * Replaces HTML-sensitive characters with entities. A text with none comes back as is, and
 * the scan starts at the first one a regular expression finds, which is faster than a
 * character loop over the clean prefix on both engines.
 */
function escapeHTML(text: string): string {
	let index = text.search(/[&<>"']/);
	if (index === -1) return text;
	let out = "";
	let last = 0;
	for (; index < text.length; index++) {
		let entity = entityOf(text.charCodeAt(index));
		if (entity === undefined) continue;
		out += text.slice(last, index) + entity;
		last = index + 1;
	}
	return out + text.slice(last);
}

/** The entity `escape` writes for a character code, or `undefined` for one it keeps. */
function entityOf(code: number): string | undefined {
	switch (code) {
		case 34:
			return "&quot;";
		case 38:
			return "&amp;";
		case 39:
			return "&#39;";
		case 60:
			return "&lt;";
		case 62:
			return "&gt;";
		default:
			return undefined;
	}
}

/** Rounds half away from zero, as Ruby does, to `digits` places. */
function roundHalfAway(value: number, digits: number): number {
	let factor = 10 ** digits;
	return (Math.sign(value) * Math.round(Math.abs(value) * factor)) / factor;
}

/** A date and, when it was written with one, the zone it keeps when formatted. */
interface Dated {
	date: Date;
	zone?: Zone;
}

/** `YYYY-MM-DD`, with an optional time and zone, which Liquid reads as written. */
const ISO_DATE =
	/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ](\d{1,2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3})\d*)?)?)?\s*(Z|UTC|GMT|[+-]\d{2}:?\d{2})?$/i;

/**
 * Reads a filter input as a date: `now` and `today` in any case, Unix seconds, a date
 * string or a `Date`. A string without a zone is local time, and one with a zone keeps
 * it, so `2020-06-15 14:30 -0400` formats as 14:30 in any runtime.
 */
function toDate(value: unknown): Dated | null {
	if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : { date: value };
	if (typeof value === "number") return { date: new Date(value * 1000) };
	if (typeof value !== "string") return null;
	let text = value.trim();
	let lower = text.toLowerCase();
	if (lower === "now" || lower === "today") return { date: CLOCK.now ?? new Date() };
	if (/^-?\d+$/.test(text)) return { date: new Date(Number(text) * 1000) };
	let iso = ISO_DATE.exec(text);
	if (iso) return isoDate(iso);
	let parsed = new Date(text);
	return Number.isNaN(parsed.getTime()) ? null : { date: parsed };
}

/** Builds a date from the parts of an `ISO_DATE` match. */
function isoDate(match: RegExpExecArray): Dated {
	let [year, month, day, hours, minutes, seconds, milliseconds] = match
		.slice(1, 8)
		.map((part) => Number(part ?? 0)) as [number, number, number, number, number, number, number];
	let zone = match[8];
	if (!zone) {
		let date = new Date(year, month - 1, day, hours, minutes, seconds, milliseconds);
		date.setFullYear(year);
		return { date };
	}
	let utc = Date.UTC(year, month - 1, day, hours, minutes, seconds, milliseconds);
	let date = new Date(utc);
	date.setUTCFullYear(year);
	if (/^(z|utc|gmt)$/i.test(zone)) return { date, zone: { offset: 0, name: "UTC" } };
	let sign = zone.startsWith("-") ? -1 : 1;
	let digits = zone.replace(/[^\d]/g, "");
	let offset = sign * (Number(digits.slice(0, 2)) * 60 + Number(digits.slice(2)));
	return {
		date: new Date(date.getTime() - offset * 60_000),
		zone: { offset, name: "" },
	};
}

/** Orders two values for `sort`, with `nil` after everything else. */
function compareForSort(left: unknown, right: unknown): number {
	if (left === right) return 0;
	if (left === null || left === undefined) return 1;
	if (right === null || right === undefined) return -1;
	if (typeof left === "number" && typeof right === "number") return left - right;
	let a = toText(left);
	let b = toText(right);
	if (a < b) return -1;
	return a > b ? 1 : 0;
}

/** Encodes UTF-8 text as Base64. */
function base64Encode(text: string): string {
	let bytes = new TextEncoder().encode(text);
	let binary = "";
	for (let byte of bytes) binary += String.fromCharCode(byte);
	return btoa(binary);
}

/** Decodes Base64 into UTF-8 text. */
function base64Decode(text: string): string {
	let binary = atob(text);
	let bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
	return new TextDecoder().decode(bytes);
}

/**
 * Reads a property off each item for `map`, `where`, `sort` and their kin. On a string
 * item the key reads as a substring, present or nil, as Liquid's string indexing does.
 */
function property(item: unknown, key: unknown): unknown {
	if (typeof item === "string") {
		let text = toText(key);
		return item.includes(text) ? text : undefined;
	}
	return lookup(item, key);
}

/** `escape` and its alias `h`: the input as markup with HTML characters escaped, nil as is. */
function escape(input: unknown): unknown {
	return input === null || input === undefined ? input : new Markup(escapeHTML(toText(input)));
}

/** The elements `strip_html` drops with their contents, each with the text that closes it. */
const HTML_BLOCKS: [open: string, close: string][] = [
	["<script", "</script>"],
	["<style", "</style>"],
	["<!--", "-->"],
];

/**
 * Drops script, style and comment blocks with their contents across the whole text, then
 * every other tag in what is left, matching element names in any case. Each pass searches a
 * closer at most once per kind, so both stay linear in the input.
 */
function stripHtml(text: string): string {
	return stripTags(stripBlocks(text));
}

/**
 * Removes every {@link HTML_BLOCKS} element whose closer follows it; an unclosed one stays.
 * Only a `<` followed by `s` or `!` can open one, so text without such a tag is never
 * lowercased.
 */
function stripBlocks(text: string): string {
	let lower: string | undefined;
	let missing = new Set<string>();
	let out = "";
	let at = 0;
	let open = text.indexOf("<");
	while (open !== -1) {
		let next = text.charCodeAt(open + 1) | 0x20;
		if (next !== 0x73 && next !== 0x21) {
			open = text.indexOf("<", Math.max(at, open + 1));
			continue;
		}
		let folded = (lower ??= text.toLowerCase());
		let block = HTML_BLOCKS.find(
			([start, close]) => folded.startsWith(start, open) && !missing.has(close),
		);
		let end = block ? folded.indexOf(block[1], open + block[0].length) : -1;
		if (block && end === -1) missing.add(block[1]);
		if (block && end !== -1) {
			out += text.slice(at, open);
			at = end + block[1].length;
		}
		open = text.indexOf("<", Math.max(at, open + 1));
	}
	return out + text.slice(at);
}

/** Removes every `<…>` tag; a `<` with no `>` after it stays as text, so no tag survives. */
function stripTags(text: string): string {
	let out = "";
	let at = 0;
	let open = text.indexOf("<");
	while (open !== -1) {
		let close = text.indexOf(">", open + 1);
		if (close === -1) break;
		out += text.slice(at, open);
		at = close + 1;
		open = text.indexOf("<", at);
	}
	return out + text.slice(at);
}

/** Whether a character code is whitespace as `truncatewords` splits on it: space, \t, \n, \v, \f or \r. */
function isWordSpace(code: number): boolean {
	return code === 32 || (code >= 9 && code <= 13);
}

/**
 * The first `count` words of a text joined by single spaces, or `undefined` when the text
 * has no more words than that and prints whole. The scan stops at the word after the last
 * one kept, so a long text costs only what is kept.
 */
function firstWords(text: string, count: number): string | undefined {
	let out = "";
	let found = 0;
	let index = 0;
	while (index < text.length) {
		while (index < text.length && isWordSpace(text.charCodeAt(index))) index++;
		if (index === text.length) return undefined;
		if (found === count) return out;
		let start = index;
		while (index < text.length && !isWordSpace(text.charCodeAt(index))) index++;
		out = found === 0 ? text.slice(start, index) : `${out} ${text.slice(start, index)}`;
		found++;
	}
	return undefined;
}

/** Adds a line of text as a value segment, printed as itself. */
function pushValue(segments: Liquid.Segment[], line: string): void {
	segments.push({ type: "value", text: line, value: line });
}

/** The standard filters by name; `Liquid.evaluate` puts the caller's filters on top. */
export const STANDARD_FILTERS: Record<string, Liquid.Filter> = {
	abs: (input) => Math.abs(toNumber(input)),
	append: (input, [suffix]) => toText(input) + toText(suffix),
	at_least: (input, [floor]) => Math.max(toNumber(input), toNumber(floor)),
	at_most: (input, [ceiling]) => Math.min(toNumber(input), toNumber(ceiling)),
	base64_decode: (input) => base64Decode(toText(input)),
	base64_encode: (input) => base64Encode(toText(input)),
	base64_url_safe_decode: (input) =>
		base64Decode(toText(input).replace(/-/g, "+").replace(/_/g, "/")),
	base64_url_safe_encode: (input) =>
		base64Encode(toText(input)).replace(/\+/g, "-").replace(/\//g, "_"),
	capitalize: (input) => {
		let text = toText(input);
		return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
	},
	ceil: (input) => Math.ceil(toNumber(input)),
	compact: (input, [key]) =>
		flatten(input).filter((item) => (key === undefined ? item : property(item, key)) != null),
	concat: (input, [other]) => {
		if (!Array.isArray(other)) throw new Error("concat filter requires an array argument");
		return [...toArray(input), ...other];
	},
	date: (input, [format]) => {
		let dated = toDate(input);
		if (!dated || format === undefined || format === null || toText(format) === "") return input;
		return strftime(dated.date, toText(format), dated.zone);
	},
	default: (input, [fallback], keywords) => {
		if (keywords.allow_false && input === false) return input;
		return isTruthy(input) && !isEmpty(input) ? input : fallback;
	},
	divided_by: (input, [divisor]) => {
		let by = toNumber(divisor);
		if (by === 0) throw new Error("divided by 0");
		let value = toNumber(input);
		return Number.isInteger(value) && Number.isInteger(by) ? Math.floor(value / by) : value / by;
	},
	downcase: (input) => toText(input).toLowerCase(),
	escape,
	escape_once: (input) =>
		new Markup(
			toText(input).replace(
				/["><']|&(?!(?:[a-zA-Z]+|#\d+|#x[\da-fA-F]+);)/g,
				(char) => ENTITIES[char]!,
			),
		),
	find: (input, [key, value]) => flatten(input).find((item) => equals(property(item, key), value)),
	find_index: (input, [key, value]) => {
		let index = flatten(input).findIndex((item) => equals(property(item, key), value));
		return index === -1 ? null : index;
	},
	first: (input) => edge(input, false),
	h: escape,
	floor: (input) => Math.floor(toNumber(input)),
	has: (input, [key, value]) =>
		flatten(input).some((item) =>
			value === undefined ? isTruthy(property(item, key)) : equals(property(item, key), value),
		),
	join: (input, [separator]) =>
		toArray(input)
			.map(toText)
			.join(separator === undefined ? " " : toText(separator)),
	json: (input) => JSON.stringify(plain(input) ?? null),
	last: (input) => edge(input, true),
	lstrip: (input) => toText(input).trimStart(),
	map: (input, [key]) => flatten(input).map((item) => property(item, key)),
	minus: (input, [value]) => {
		let a = toNumber(input);
		let b = toNumber(value);
		return decimal(a - b, widest(a, b));
	},
	modulo: (input, [divisor]) => {
		let by = toNumber(divisor);
		if (by === 0) throw new Error("divided by 0");
		let value = toNumber(input);
		return ((value % by) + by) % by;
	},
	newline_to_br: (input) => {
		let text = toText(input);
		let segments: Liquid.Segment[] = [];
		let start = 0;
		let newline = text.indexOf("\n");
		while (newline !== -1) {
			let end = newline > start && text.charCodeAt(newline - 1) === 13 ? newline - 1 : newline;
			if (end > start) pushValue(segments, text.slice(start, end));
			segments.push({ type: "markup", text: "<br />\n" });
			start = newline + 1;
			newline = text.indexOf("\n", start);
		}
		if (start < text.length) pushValue(segments, start === 0 ? text : text.slice(start));
		return new Captured(segments);
	},
	plus: (input, [value]) => {
		let a = toNumber(input);
		let b = toNumber(value);
		return decimal(a + b, widest(a, b));
	},
	prepend: (input, [prefix]) => toText(prefix) + toText(input),
	raw: (input) => new Markup(toText(input)),
	reject: (input, [key, value]) =>
		flatten(input).filter((item) =>
			value === undefined ? !isTruthy(property(item, key)) : !equals(property(item, key), value),
		),
	remove: (input, [target]) => toText(input).replaceAll(toText(target), ""),
	remove_first: (input, [target]) => toText(input).replace(toText(target), ""),
	remove_last: (input, [target]) => {
		let text = toText(input);
		let needle = toText(target);
		let index = text.lastIndexOf(needle);
		return index === -1 ? text : text.slice(0, index) + text.slice(index + needle.length);
	},
	replace: (input, [target, replacement]) =>
		toText(input).replaceAll(toText(target), () => toText(replacement)),
	replace_first: (input, [target, replacement]) => {
		let text = toText(input);
		let needle = toText(target);
		let index = text.indexOf(needle);
		return index === -1
			? text
			: text.slice(0, index) + toText(replacement) + text.slice(index + needle.length);
	},
	replace_last: (input, [target, replacement]) => {
		let text = toText(input);
		let needle = toText(target);
		let index = text.lastIndexOf(needle);
		return index === -1
			? text
			: text.slice(0, index) + toText(replacement) + text.slice(index + needle.length);
	},
	reverse: (input) => [...toArray(input)].reverse(),
	round: (input, [digits]) =>
		roundHalfAway(toNumber(input), digits === undefined ? 0 : toNumber(digits)),
	rstrip: (input) => toText(input).trimEnd(),
	size: (input) => {
		let size = lookup(input, "size");
		return typeof size === "number" ? size : 0;
	},
	slice: (input, [start, length]) => {
		let from = toNumber(start);
		let count = length === undefined ? 1 : toNumber(length);
		let source = Array.isArray(input) ? input : toText(input);
		let begin = from < 0 ? source.length + from : from;
		if (count < 0 || begin < 0) return Array.isArray(input) ? [] : "";
		return source.slice(begin, begin + count);
	},
	sort: (input, [key]) =>
		[...toArray(input)].sort((a, b) =>
			key === undefined ? compareForSort(a, b) : compareForSort(property(a, key), property(b, key)),
		),
	sort_natural: (input, [key]) =>
		[...toArray(input)].sort((a, b) => {
			let left = key === undefined ? a : property(a, key);
			let right = key === undefined ? b : property(b, key);
			if (left == null || right == null) return compareForSort(left, right);
			return compareForSort(toText(left).toLowerCase(), toText(right).toLowerCase());
		}),
	split: (input, [separator]) => {
		let text = toText(input);
		let by = toText(separator);
		if (by === " ") return text.trim() ? text.trim().split(/\s+/) : [];
		let parts = text.split(by);
		while (parts.length && parts.at(-1) === "") parts.pop();
		return parts;
	},
	strip: (input) => toText(input).trim(),
	strip_html: (input) => stripHtml(toText(input)),
	strip_newlines: (input) => toText(input).replace(/\r?\n/g, ""),
	sum: (input, [key]) =>
		flatten(input).reduce<number>((total, item) => {
			let value = toNumber(key === undefined ? item : property(item, key));
			return decimal(total + value, widest(total, value));
		}, 0),
	times: (input, [value]) => {
		let a = toNumber(input);
		let b = toNumber(value);
		let places = decimals(a);
		let more = decimals(b);
		return decimal(a * b, places === null || more === null ? null : places + more);
	},
	truncate: (input, [length, ellipsis]) => {
		let text = toText(input);
		let size = length === undefined ? 50 : toNumber(length);
		let tail = ellipsis === undefined ? "..." : toText(ellipsis);
		if (text.length <= size) return text;
		return text.slice(0, Math.max(0, size - tail.length)) + tail;
	},
	truncatewords: (input, [count, ellipsis]) => {
		let text = toText(input);
		let size = Math.max(1, count === undefined ? 15 : toNumber(count));
		let words = firstWords(text, Math.floor(size));
		if (words === undefined) return text;
		return words + (ellipsis === undefined ? "..." : toText(ellipsis));
	},
	uniq: (input, [key]) => {
		let seen: unknown[] = [];
		return toArray(input).filter((item) => {
			let value = key === undefined ? item : property(item, key);
			if (seen.some((other) => equals(other, value))) return false;
			seen.push(value);
			return true;
		});
	},
	upcase: (input) => toText(input).toUpperCase(),
	url_decode: (input) => decodeURIComponent(toText(input).replace(/\+/g, " ")),
	url_encode: (input) => encodeURIComponent(toText(input)).replace(/%20/g, "+"),
	where: (input, [key, value]) =>
		flatten(input).filter((item) =>
			value === undefined ? isTruthy(property(item, key)) : equals(property(item, key), value),
		),
};
