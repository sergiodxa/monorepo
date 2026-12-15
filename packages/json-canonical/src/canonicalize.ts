/**
 * The RFC 8785 JSON Canonicalization Scheme: one serialization per JSON value, so two
 * parties that hash or sign the same data agree on the bytes regardless of member order,
 * whitespace or number spelling.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { stringify } from "@sdxc/json-pointer";
import { failure, isFailure, success } from "@sdxc/result";

/** A UTF-16 surrogate without its pair; in `u` mode a valid pair reads as one code point. */
const LONE_SURROGATE = /\p{Cs}/u;

/** A character `JSON.stringify` escapes, or any surrogate, paired or not. */
// oxlint-disable-next-line eslint/no-control-regex -- control characters are what JSON escapes
const NEEDS_ESCAPE = /[\u0000-\u001f"\\\ud800-\udfff]/;

/** A value JCS cannot serialize; `pointer` is the RFC 6901 JSON Pointer to it. */
export class CanonicalJsonError extends Error {
	override name = "CanonicalJsonError";

	/** Where the offending value sits in the input, `""` for the input itself. */
	readonly pointer: string;

	/**
	 * @param pointer - The offending value's location.
	 * @param message - What is wrong with it.
	 */
	constructor(pointer: string, message: string) {
		super(pointer === "" ? message : `${pointer}: ${message}`);
		this.pointer = pointer;
	}
}

/** The location of the value being written, outermost segment first. */
type Path = (string | number)[];

/**
 * Serializes `value` per RFC 8785: no whitespace, members sorted by the UTF-16 code units of
 * their names at every depth, numbers and strings as `JSON.stringify` writes them. Input must
 * be I-JSON (RFC 7493); encode the result as UTF-8 before hashing or signing it.
 *
 * @param value - Parsed JSON or a value built in code.
 * @returns The canonical text, or the first value that has none: `NaN`, `Infinity`, a lone
 * surrogate, `undefined`, a cycle, or anything but plain objects, arrays and JSON scalars.
 * @example canonicalize({ b: [1.50, "€"], a: null }); // success('{"a":null,"b":[1.5,"€"]}')
 */
export function canonicalize(value: unknown): Result<string, CanonicalJsonError> {
	let text = serialize(value, 0, undefined);
	if (text !== undefined) return success(text);
	return write(value, [], new Set());
}

/**
 * Depth from which {@link serialize} tracks the containers above it. A cycle repeats without
 * end, so it is caught past any depth, and documents shallower than this skip the bookkeeping.
 */
const TRACKED_DEPTH = 1_000;

/** Objects with at most this many members sort their names by insertion. */
const INSERTION_SORT_LIMIT = 32;

/**
 * The canonical text of valid input, or `undefined` for anything JCS refuses, which
 * {@link write} then serializes again to name the offending value. `ancestors` holds the
 * containers above `value` from {@link TRACKED_DEPTH} down.
 */
function serialize(
	value: unknown,
	depth: number,
	ancestors: Set<object> | undefined,
): string | undefined {
	switch (typeof value) {
		case "string":
			return quote(value);
		case "number":
			if (value - value !== 0) return undefined;
			return `${value}`;
		case "boolean":
			return value ? "true" : "false";
		case "object": {
			if (value === null) return "null";
			if (depth < TRACKED_DEPTH) {
				return Array.isArray(value)
					? serializeArray(value, depth, undefined)
					: serializeObject(value, depth, undefined);
			}
			let tracked = ancestors ?? new Set<object>();
			if (tracked.has(value)) return undefined;
			tracked.add(value);
			let text = Array.isArray(value)
				? serializeArray(value, depth, tracked)
				: serializeObject(value, depth, tracked);
			tracked.delete(value);
			return text;
		}
		default:
			return undefined;
	}
}

/** The elements in order; a hole reads as `undefined` and refuses the array. */
function serializeArray(
	value: unknown[],
	depth: number,
	ancestors: Set<object> | undefined,
): string | undefined {
	let length = value.length;
	if (length === 0) return "[]";
	if (typeof value[0] === "number" && isFiniteNumbers(value)) return JSON.stringify(value);
	let text = serialize(value[0], depth + 1, ancestors);
	if (text === undefined) return undefined;
	text = `[${text}`;
	for (let index = 1; index < length; index++) {
		let item = serialize(value[index], depth + 1, ancestors);
		if (item === undefined) return undefined;
		text = `${text},${item}`;
	}
	return `${text}]`;
}

/**
 * The members sorted by the UTF-16 code units of their names, which `<` compares. Objects that
 * share their member names in the same order share one {@link Shape}, sorted and quoted once.
 */
function serializeObject(
	value: object,
	depth: number,
	ancestors: Set<object> | undefined,
): string | undefined {
	let prototype: unknown = Object.getPrototypeOf(value);
	if (prototype !== Object.prototype && prototype !== null) return undefined;
	let record = value as Record<string, unknown>;
	let keys = Object.keys(record);
	let length = keys.length;
	if (length === 0) return "{}";
	let shape = length > SHAPE_SIZE_LIMIT ? createShape(keys) : findShape(keys);
	if (shape === undefined) return undefined;
	let order = shape.order;
	let prefixes = shape.prefixes;
	let text = "";
	for (let index = 0; index < length; index++) {
		let member = serialize(record[order[index]!], depth + 1, ancestors);
		if (member === undefined) return undefined;
		text = `${text}${prefixes[index]!}${member}`;
	}
	return `${text}}`;
}

/**
 * Whether every element is a finite number, which `JSON.stringify` writes as `Number::toString`
 * does in one native call. A hole fails the check, and so does a `toJSON` it would call.
 */
function isFiniteNumbers(value: unknown[]): value is number[] {
	if ((value as { toJSON?: unknown }).toJSON !== undefined) return false;
	for (let index = 0; index < value.length; index++) {
		let item = value[index];
		if (typeof item !== "number" || item - item !== 0) return false;
	}
	return true;
}

/** An object's member names as listed, sorted, and quoted with what precedes each value. */
interface Shape {
	/** The names as `Object.keys` lists them, to recognize the next object with the same ones. */
	keys: string[];
	/** The names sorted by UTF-16 code units. */
	order: string[];
	/** For each sorted name, `{` or `,`, the quoted name and `:`. */
	prefixes: string[];
}

/** Objects with more members than this are sorted every time rather than remembered. */
const SHAPE_SIZE_LIMIT = 64;

/** Shapes remembered under the same first member name before the oldest is dropped. */
const SHAPES_PER_NAME = 8;

/** First member names remembered before the whole cache is cleared, which bounds its memory. */
const SHAPE_NAME_LIMIT = 512;

/** Recently seen shapes, by their first member name as `Object.keys` lists it. */
const SHAPES = new Map<string, Shape[]>();

/** The remembered shape of `keys`, sorted and remembered now when it is new. */
function findShape(keys: string[]): Shape | undefined {
	let length = keys.length;
	let bucket = SHAPES.get(keys[0]!);
	if (bucket !== undefined) {
		search: for (let candidate of bucket) {
			let known = candidate.keys;
			if (known.length !== length) continue;
			for (let index = 0; index < length; index++) {
				if (known[index] !== keys[index]) continue search;
			}
			return candidate;
		}
	}
	let shape = createShape(keys);
	if (shape === undefined) return undefined;
	if (bucket === undefined) {
		if (SHAPES.size >= SHAPE_NAME_LIMIT) SHAPES.clear();
		SHAPES.set(keys[0]!, [shape]);
	} else {
		if (bucket.length >= SHAPES_PER_NAME) bucket.shift();
		bucket.push(shape);
	}
	return shape;
}

/** The shape of `keys`, or `undefined` when a name holds a lone surrogate. */
function createShape(keys: string[]): Shape | undefined {
	let order = keys.slice();
	if (order.length > INSERTION_SORT_LIMIT) order.sort();
	else sortNames(order);
	let prefixes: string[] = [];
	for (let index = 0; index < order.length; index++) {
		let name = quote(order[index]!);
		if (name === undefined) return undefined;
		prefixes.push(`${index === 0 ? "{" : ","}${name}:`);
	}
	return { keys, order, prefixes };
}

/** Sorts a short list of distinct names in place, by UTF-16 code units. */
function sortNames(keys: string[]): void {
	for (let index = 1; index < keys.length; index++) {
		let key = keys[index]!;
		let position = index - 1;
		while (position >= 0 && keys[position]! > key) {
			keys[position + 1] = keys[position]!;
			position--;
		}
		keys[position + 1] = key;
	}
}

/**
 * A string as `JSON.stringify` writes it, or `undefined` when it holds a lone surrogate. Text
 * with nothing to escape and no surrogate at all is quoted as it is.
 */
function quote(value: string): string | undefined {
	if (!NEEDS_ESCAPE.test(value)) return `"${value}"`;
	return LONE_SURROGATE.test(value) ? undefined : JSON.stringify(value);
}

/** The canonical text of one value at `path`; `ancestors` holds the containers above it. */
function write(
	value: unknown,
	path: Path,
	ancestors: Set<object>,
): Result<string, CanonicalJsonError> {
	if (value === null) return success("null");
	switch (typeof value) {
		case "boolean":
			return success(value ? "true" : "false");
		case "number":
			if (!Number.isFinite(value)) return refuse(path, `${value} is not a JSON number.`);
			return success(JSON.stringify(value));
		case "string":
			return writeString(value, path);
		case "object":
			if (ancestors.has(value)) return refuse(path, "The value contains itself.");
			ancestors.add(value);
			let text = Array.isArray(value)
				? writeArray(value, path, ancestors)
				: writeObject(value, path, ancestors);
			ancestors.delete(value);
			return text;
		default:
			return refuse(path, `A ${typeof value} is not a JSON value.`);
	}
}

/** Section 3.2.2.2: `JSON.stringify`'s escaping, once the string is known to be well-formed. */
function writeString(value: string, path: Path): Result<string, CanonicalJsonError> {
	if (LONE_SURROGATE.test(value)) return refuse(path, "The string holds a lone surrogate.");
	return success(JSON.stringify(value));
}

/** Section 3.2.3: elements keep their order; a hole in a sparse array is `undefined`. */
function writeArray(
	value: unknown[],
	path: Path,
	ancestors: Set<object>,
): Result<string, CanonicalJsonError> {
	let items: string[] = [];
	for (let index = 0; index < value.length; index++) {
		let item = write(value[index], [...path, index], ancestors);
		if (isFailure(item)) return item;
		items.push(item.data);
	}
	return success(`[${items.join(",")}]`);
}

/**
 * Section 3.2.3: members sorted by name, where the default sort already compares UTF-16
 * code units as unsigned integers, independent of locale.
 */
function writeObject(
	value: object,
	path: Path,
	ancestors: Set<object>,
): Result<string, CanonicalJsonError> {
	let prototype: unknown = Object.getPrototypeOf(value);
	if (prototype !== Object.prototype && prototype !== null) {
		return refuse(path, "Only plain objects and arrays are JSON containers.");
	}
	let record = value as Record<string, unknown>;
	let members: string[] = [];
	for (let key of Object.keys(record).sort()) {
		let name = writeString(key, [...path, key]);
		if (isFailure(name)) return name;
		let member = write(record[key], [...path, key], ancestors);
		if (isFailure(member)) return member;
		members.push(`${name.data}:${member.data}`);
	}
	return success(`{${members.join(",")}}`);
}

/** The failure for the value at `path`. */
function refuse(path: Path, message: string): Result<never, CanonicalJsonError> {
	return failure(new CanonicalJsonError(stringify(path), message));
}
