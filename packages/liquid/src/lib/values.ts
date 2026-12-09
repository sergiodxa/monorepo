/**
 * How Liquid values behave at runtime: truth, printing, lookups, equality, ordering
 * and iteration. Only `false` and `nil` are false, a printed array joins without a
 * separator, and `size`, `first` and `last` read off collections like properties.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Liquid } from "../index.js";

/** A string labeled as HTML, which every renderer emits without escaping. */
export class Markup {
	/** @param html - The markup */
	constructor(readonly html: string) {}

	/** The markup itself, so string concatenation keeps working on it. */
	toString(): string {
		return this.html;
	}
}

/** What `capture` stores: the segments it captured and their text, kept apart. */
export class Captured {
	/** @param segments - The segments, kept so printing the variable emits them as they were */
	constructor(readonly segments: Liquid.Segment[]) {}

	/** The captured text, as every filter and comparison reads it. */
	get text(): string {
		let text = "";
		for (let segment of this.segments) text += segment.text;
		return text;
	}

	/** The captured text. */
	toString(): string {
		return this.text;
	}
}

/** An inclusive integer range, iterated without allocating its members. */
export class LiquidRange {
	/**
	 * @param start - First member
	 * @param end - Last member
	 */
	constructor(
		readonly start: number,
		readonly end: number,
	) {}

	/** Members in the range, 0 when `end` is before `start`. */
	get size(): number {
		return Math.max(0, this.end - this.start + 1);
	}

	/** `start..end`, as Liquid prints a range. */
	toString(): string {
		return `${this.start}..${this.end}`;
	}
}

/**
 * What `self` reads: the variables in scope where it was read, looked up when a key is
 * read, so a variable assigned later is seen. It prints as its class name and, as a
 * drop, has no size, first or last of its own.
 */
export class SelfDrop {
	/** @param read - Resolves a variable name in the scope `self` was read in */
	constructor(readonly read: (name: string) => unknown) {}

	/** The name Liquid prints for it. */
	toString(): string {
		return "Liquid::SelfDrop";
	}
}

/** Unwraps `Markup` and `Captured` into the string filters and comparisons read. */
export function plain(value: unknown): unknown {
	if (value instanceof Markup) return value.html;
	if (value instanceof Captured) return value.text;
	return value;
}

/** Liquid's truth: everything but `false` and `nil` is true, `""` and `0` included. */
export function isTruthy(value: unknown): boolean {
	return value !== false && value !== null && value !== undefined;
}

/**
 * Prints a value as Liquid does: `nil` as nothing, arrays joined with no separator, and
 * objects through their own string form; an object with none, such as a hash, prints as JSON.
 */
export function toText(value: unknown): string {
	if (typeof value === "string") return value;
	if (value === null || value === undefined) return "";
	if (typeof value === "number" || typeof value === "boolean") return String(value);
	if (Array.isArray(value)) {
		let text = "";
		for (let item of value) text += toText(item);
		return text;
	}
	if (value instanceof Markup) return value.html;
	if (value instanceof Captured) return value.text;
	if (
		typeof value === "object" &&
		typeof (value as { toLiquid?: unknown }).toLiquid === "function"
	) {
		return toText((value as { toLiquid(): unknown }).toLiquid());
	}
	let stringify = (value as { toString?: () => string }).toString;
	if (typeof stringify === "function" && stringify !== Object.prototype.toString) {
		return stringify.call(value);
	}
	return typeof value === "object" ? toJSON(value) : "";
}

/**
 * An object as JSON. A BigInt prints as its digits, and when the object holds a cycle, a
 * second visit to an object already printed is left out, so printing never throws.
 */
function toJSON(value: object): string {
	try {
		return JSON.stringify(value, bigints) ?? "";
	} catch {
		let seen = new WeakSet<object>();
		try {
			return (
				JSON.stringify(value, (key, item: unknown) => {
					if (typeof item !== "object" || item === null) return bigints(key, item);
					if (seen.has(item)) return undefined;
					seen.add(item);
					return item;
				}) ?? ""
			);
		} catch {
			return "";
		}
	}
}

/** A JSON replacer that writes a BigInt as its digits, which JSON has no form for. */
function bigints(_key: string, item: unknown): unknown {
	return typeof item === "bigint" ? item.toString() : item;
}

/**
 * Reads one key off a value; arrays take indexes, negative ones from the end. As a
 * property (`commands`), `size`, `first` and `last` read collections and a hash's first
 * pair; a bracketed `["size"]` reads only a key. A function found is called, as a method.
 *
 * @param value - The value to read from
 * @param key - The key, index or property name
 * @param commands - Whether `size`, `first` and `last` read as properties, true by default
 */
export function lookup(value: unknown, key: unknown, commands = true): unknown {
	if (value === null || value === undefined) return undefined;
	if (
		typeof key === "string" &&
		typeof value === "object" &&
		Object.getPrototypeOf(value) === Object.prototype &&
		typeof (value as { toLiquid?: unknown }).toLiquid !== "function"
	) {
		return readRecord(value as Record<string, unknown>, key, commands);
	}
	let target = toLiquid(value);
	if (target instanceof SelfDrop) return target.read(String(key));
	if (Array.isArray(target)) {
		if (typeof key === "number") return target[key < 0 ? target.length + key : key];
		if (!commands) return undefined;
		if (key === "size") return target.length;
		if (key === "first") return target[0];
		if (key === "last") return target[target.length - 1];
		return undefined;
	}
	if (typeof target === "string") {
		if (!commands) return undefined;
		if (key === "size") return target.length;
		if (key === "first") return target[0];
		if (key === "last") return target[target.length - 1];
		return undefined;
	}
	if (target instanceof Captured || target instanceof Markup)
		return lookup(plain(target), key, commands);
	if (target instanceof LiquidRange) {
		if (!commands) return undefined;
		if (key === "size") return target.size;
		if (key === "first") return target.start;
		if (key === "last") return target.end;
		return undefined;
	}
	if (target instanceof Map) {
		if (target.has(key)) return target.get(key);
		return commands && key === "size" ? target.size : undefined;
	}
	if (typeof target === "object") {
		if (typeof key === "object" && key !== null) return undefined;
		return readRecord(target as Record<string, unknown>, String(key), commands);
	}
	return undefined;
}

/**
 * Reads a property of a hash or object. A function found is called as a method, and as
 * properties `size` counts its keys and `first` reads a plain hash's first pair.
 */
function readRecord(record: Record<string, unknown>, name: string, commands: boolean): unknown {
	let found = record[name];
	if (found !== undefined) {
		return typeof found === "function" ? (found as () => unknown).call(record) : found;
	}
	if (!commands || name in record) return undefined;
	if (name === "size") return Object.keys(record).length;
	if (name === "first" && Object.getPrototypeOf(record) === Object.prototype) {
		for (let first in record) return [first, record[first]];
	}
	return undefined;
}

/** Resolves a value's `toLiquid()`, the hook an object uses to present itself to templates. */
function toLiquid(value: unknown): unknown {
	if (
		typeof value === "object" &&
		value !== null &&
		typeof (value as { toLiquid?: unknown }).toLiquid === "function"
	) {
		return (value as { toLiquid(): unknown }).toLiquid();
	}
	return value;
}

/** Whether a value equals `empty`: an empty string, array, hash or map. */
export function isEmpty(value: unknown): boolean {
	let target = plain(value);
	if (typeof target === "string" || Array.isArray(target)) return target.length === 0;
	if (target instanceof Map) return target.size === 0;
	if (target instanceof LiquidRange) return target.size === 0;
	if (
		typeof target === "object" &&
		target !== null &&
		Object.getPrototypeOf(target) === Object.prototype
	) {
		for (let _ in target) return false;
		return true;
	}
	return false;
}

/** Whether a value equals `blank`: `nil`, `false`, empty, or a string of whitespace. */
export function isBlank(value: unknown): boolean {
	let target = plain(value);
	if (target === null || target === undefined || target === false) return true;
	if (typeof target === "string") return target.trim().length === 0;
	return isEmpty(target);
}

/** Liquid's `==`: by value for primitives and collections, `nil` equal to undefined. */
export function equals(left: unknown, right: unknown): boolean {
	let a = plain(left);
	let b = plain(right);
	if (a === b) return true;
	if (a === null || a === undefined) return b === null || b === undefined;
	if (a instanceof SelfDrop) return b instanceof SelfDrop;
	if (Array.isArray(a) && Array.isArray(b)) {
		if (a.length !== b.length) return false;
		for (let index = 0; index < a.length; index++) {
			if (!equals(a[index], b[index])) return false;
		}
		return true;
	}
	if (a instanceof LiquidRange && b instanceof LiquidRange)
		return a.start === b.start && a.end === b.end;
	return false;
}

/**
 * Orders two values with `<`, `>`, `<=` or `>=`. Numbers compare with numbers and strings
 * with strings; any other pair is unordered and the comparison is false.
 */
export function compare(left: unknown, right: unknown, operator: "<" | ">" | "<=" | ">="): boolean {
	let a = plain(left);
	let b = plain(right);
	if (
		!(
			(typeof a === "number" && typeof b === "number") ||
			(typeof a === "string" && typeof b === "string")
		)
	) {
		return false;
	}
	switch (operator) {
		case "<":
			return a < b;
		case ">":
			return a > b;
		case "<=":
			return a <= b;
		default:
			return a >= b;
	}
}

/**
 * Whether ordering two values is an error in Liquid, as a number against a string is:
 * the comparison cannot be made, which the evaluator reports.
 */
export function incomparable(left: unknown, right: unknown): boolean {
	let a = plain(left);
	let b = plain(right);
	return (
		(typeof a === "number" && typeof b === "string") ||
		(typeof a === "string" && typeof b === "number")
	);
}

/**
 * `contains`: a substring of a string, a member of an array, or a key of a hash; `nil`
 * is contained in nothing.
 */
export function contains(left: unknown, right: unknown): boolean {
	if (right === null || right === undefined) return false;
	let a = plain(left);
	if (typeof a === "string")
		return right !== null && right !== undefined && a.includes(toText(right));
	if (Array.isArray(a)) return a.some((item) => equals(item, right));
	if (a instanceof Map) return a.has(plain(right));
	if (typeof a === "object" && a !== null) return String(plain(right)) in a;
	return false;
}

/**
 * The members a `for` loop visits: an array as is, a range's integers, a hash's
 * `[key, value]` pairs, a string once as itself, and nothing for anything else.
 */
export function toCollection(value: unknown): unknown[] | LiquidRange {
	let target = toLiquid(plain(value));
	if (Array.isArray(target)) return target;
	if (target instanceof LiquidRange) return target;
	if (typeof target === "string") return target ? [target] : [];
	if (target instanceof SelfDrop) return [];
	if (target instanceof Map) return [...target.entries()];
	if (typeof target === "object" && target !== null) {
		if (Symbol.iterator in target) return [...(target as Iterable<unknown>)];
		return Object.entries(target);
	}
	return [];
}

/**
 * Reads a loop attribute as an integer: numbers truncate, integer strings parse, and
 * any other string is `null`, the invalid integer Liquid reports as an error.
 */
export function toIntegerStrict(value: unknown): number | null {
	let target = plain(value);
	if (typeof target === "string") {
		let trimmed = target.trim();
		return /^[-+]?\d+$/.test(trimmed) ? Number.parseInt(trimmed, 10) : null;
	}
	return toInteger(target);
}

/** Coerces a value to an integer the way loop attributes and ranges read them. */
export function toInteger(value: unknown): number {
	let target = plain(value);
	if (typeof target === "number") return Math.trunc(target);
	if (typeof target === "string") {
		let parsed = Number.parseInt(target, 10);
		return Number.isNaN(parsed) ? 0 : parsed;
	}
	return 0;
}
