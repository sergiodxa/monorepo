/**
 * The RFC 9651 section 4.1 serialization algorithms: canonical text for the three
 * top-level types, with every range and character-set rule enforced, so a value either
 * serializes to a field any conforming recipient reads or fails with where it went wrong.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";

import base64 from "#platform/base64";

import type { SF } from "./types.js";

import { KEY_CHAR, KEY_START, matchesClasses, TOKEN_CHAR, TOKEN_START } from "./chars.js";
import { StructuredFieldStringifyError } from "./errors.js";
import { Decimal, DisplayString, Token } from "./values.js";

/** Where in the input a value sits. */
type Path = Array<string | number>;

/** The largest magnitude an Integer may carry: fifteen nines. */
const MAX_INTEGER = 999_999_999_999_999;

/** A Decimal's integer part may carry at most twelve digits. */
const MAX_DECIMAL_INTEGER_DIGITS = 12;

/** A UTF-16 surrogate without its pair, which has no UTF-8 encoding. */
const LONE_SURROGATE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;

/** Encodes a Display String's text into the octets it percent-encodes. */
const UTF8 = new TextEncoder();

/** Each octet's lowercase `%xx` escape. */
const PERCENT_ESCAPES: string[] = Array.from(
	{ length: 256 },
	(_, octet) => `%${octet.toString(16).padStart(2, "0")}`,
);

/**
 * The serialization in progress: the first failure, `null` while every step succeeded,
 * and the path to the value being written, pushed and popped around each nested value so
 * only a failure copies it.
 */
interface State {
	error: StructuredFieldStringifyError | null;
	path: Path;
}

/**
 * Serializes a value as its definition's top-level type (RFC 9651 section 4.1). An empty
 * List or Dictionary serializes as `""`, which RFC 9651 reads as "do not send the field".
 *
 * @param value - The model, or members written in their shorthand forms
 * @param type - The top-level type the field's definition fixes
 * @returns The canonical text, or the path to the value with no representation
 */
export function stringifyField<Type extends SF.FieldType>(
	value: SF.InputOf[Type],
	type: Type,
): Result<string, StructuredFieldStringifyError> {
	let state: State = { error: null, path: [] };
	let text: string;
	if (type === "list") text = serializeList(value as SF.InputOf["list"], state);
	else if (type === "dictionary")
		text = serializeDictionary(value as SF.InputOf["dictionary"], state);
	else text = serializeItem(value as SF.InputOf["item"], state);
	return state.error ? failure(state.error) : success(text);
}

/**
 * Records a failure at the current path unless an earlier one is already recorded.
 *
 * @param state - The serialization in progress
 * @param message - Why the value has no representation
 * @returns `""`, so a serializer writes `return reject(…)`
 */
function reject(state: State, message: string): string {
	state.error ??= new StructuredFieldStringifyError(message, state.path.slice());
	return "";
}

/**
 * @param value - Anything
 * @returns Whether it is a plain object usable as Parameters or a Dictionary
 */
function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * @param value - Anything
 * @returns Whether it is one of the bare item types
 */
function isBareItem(value: unknown): value is SF.BareItem {
	return (
		typeof value === "number" ||
		typeof value === "string" ||
		typeof value === "boolean" ||
		value instanceof Token ||
		value instanceof Decimal ||
		value instanceof DisplayString ||
		value instanceof Uint8Array ||
		value instanceof Date
	);
}

/**
 * @param value - A member in any accepted form
 * @returns Whether it is an Inner List, the one form carrying `items`
 */
function isInnerList(value: unknown): value is SF.InnerListInput {
	return isRecord(value) && !isBareItem(value) && "items" in value;
}

/**
 * Serializes a List (section 4.1.1), members joined by `, `. A hole in a sparse array
 * writes nothing between its commas.
 *
 * @param list - The members
 * @param state - The serialization in progress
 * @returns The text
 */
function serializeList(list: SF.MemberInput[], state: State): string {
	if (!Array.isArray(list)) return reject(state, "List must be an array");
	let output = "";
	for (let index = 0; index < list.length; index++) {
		if (index > 0) output += ", ";
		let member = list[index];
		if (member === undefined && !(index in list)) continue;
		state.path.push(index);
		output += serializeMember(member as SF.MemberInput, state);
		state.path.pop();
	}
	return output;
}

/**
 * Serializes a Dictionary (section 4.1.2). A member whose value is `true` writes the
 * bare key followed by its parameters.
 *
 * @param dictionary - The members, keyed
 * @param state - The serialization in progress
 * @returns The text
 */
function serializeDictionary(dictionary: Record<string, SF.MemberInput>, state: State): string {
	if (!isRecord(dictionary)) return reject(state, "Dictionary must be an object");
	let output = "";
	let first = true;
	let path = state.path;
	for (let key of Object.keys(dictionary)) {
		let member = dictionary[key] as SF.MemberInput;
		if (first) first = false;
		else output += ", ";
		path.push(key);
		let text = serializeKey(key, state);
		if (member === true) {
			output += text;
		} else if (
			isRecord(member) &&
			!isBareItem(member) &&
			!isInnerList(member) &&
			member.value === true
		) {
			path.push("params");
			output += text + serializeParameters(member.params, state);
			path.pop();
		} else {
			output += `${text}=${serializeMember(member, state)}`;
		}
		path.pop();
	}
	return output;
}

/**
 * Serializes a List or Dictionary member in any of its accepted forms.
 *
 * @param member - A bare item, an Item or an Inner List
 * @param state - The serialization in progress, its path at the member
 * @returns The text
 */
function serializeMember(member: SF.MemberInput, state: State): string {
	if (isInnerList(member)) return serializeInnerList(member, state);
	return serializeItem(member, state);
}

/**
 * Serializes an Inner List (section 4.1.1.1): items separated by spaces inside
 * parentheses, then the list's parameters.
 *
 * @param list - The items and parameters
 * @param state - The serialization in progress, its path at the Inner List
 * @returns The text
 */
function serializeInnerList(list: SF.InnerListInput, state: State): string {
	let items = list.items;
	if (!Array.isArray(items)) return reject(state, "Inner List items must be an array");
	let path = state.path;
	let output = "(";
	path.push("items");
	for (let index = 0; index < items.length; index++) {
		if (index > 0) output += " ";
		let item = items[index];
		if (item === undefined && !(index in items)) continue;
		path.push(index);
		output += serializeItem(item as SF.BareItem | SF.ItemInput, state);
		path.pop();
	}
	path.pop();
	path.push("params");
	output += `)${serializeParameters(list.params, state)}`;
	path.pop();
	return output;
}

/**
 * Serializes an Item (section 4.1.3), written bare or with parameters.
 *
 * @param item - A bare item, or its value with parameters
 * @param state - The serialization in progress, its path at the Item
 * @returns The text
 */
function serializeItem(item: SF.BareItem | SF.ItemInput, state: State): string {
	if (isBareItem(item)) return serializeBareItem(item, state);
	if (!isRecord(item) || !("value" in item)) {
		return reject(state, "Expected a bare item, an Item or an Inner List");
	}
	let path = state.path;
	path.push("value");
	let value = serializeBareItem(item.value, state);
	path[path.length - 1] = "params";
	value += serializeParameters(item.params, state);
	path.pop();
	return value;
}

/**
 * Serializes Parameters (section 4.1.1.2); a `true` value writes the bare key.
 *
 * @param params - The parameters, absent for none
 * @param state - The serialization in progress, its path at the parameters
 * @returns The text, each parameter prefixed with `;`
 */
function serializeParameters(params: SF.Parameters | undefined, state: State): string {
	if (params === undefined) return "";
	if (!isRecord(params)) return reject(state, "Parameters must be an object");
	let output = "";
	let path = state.path;
	for (let key of Object.keys(params)) {
		let value = params[key];
		path.push(key);
		output += `;${serializeKey(key, state)}`;
		if (value !== true) output += `=${serializeBareItem(value, state)}`;
		path.pop();
	}
	return output;
}

/**
 * Serializes a key (section 4.1.1.3).
 *
 * @param key - The key
 * @param state - The serialization in progress, its path at the keyed value
 * @returns The key
 */
function serializeKey(key: string, state: State): string {
	if (!matchesClasses(key, KEY_START, KEY_CHAR)) {
		return reject(state, "Key must be lowercase letters, digits, `_-.*`, first a letter or `*`");
	}
	return key;
}

/**
 * Serializes a bare item (section 4.1.3.1), choosing the type from the JavaScript value.
 * A `number` that is an integer is an Integer, and any other `number` a Decimal.
 *
 * @param value - The bare item
 * @param state - The serialization in progress, its path at the value
 * @returns The text
 */
function serializeBareItem(value: unknown, state: State): string {
	if (typeof value === "number") {
		return Number.isInteger(value)
			? serializeInteger(value, state)
			: serializeDecimal(value, state);
	}
	if (value instanceof Decimal) return serializeDecimal(value.value, state);
	if (typeof value === "string") return serializeString(value, state);
	if (value instanceof Token) return serializeToken(value.value, state);
	if (value instanceof Uint8Array) return `:${base64.encode(value)}:`;
	if (typeof value === "boolean") return value ? "?1" : "?0";
	if (value instanceof Date) return serializeDate(value, state);
	if (value instanceof DisplayString) return serializeDisplayString(value.value, state);
	return reject(state, "Value is not a Structured Field bare item");
}

/**
 * Serializes an Integer (section 4.1.4), at most fifteen digits.
 *
 * @param value - An integral number
 * @param state - The serialization in progress, its path at the value
 * @returns The digits, `-` first when negative
 */
function serializeInteger(value: number, state: State): string {
	if (Math.abs(value) > MAX_INTEGER)
		return reject(state, "Integer is outside ±999,999,999,999,999");
	return String(value + 0);
}

/**
 * Serializes a Decimal (section 4.1.5): rounded half-to-even to three fractional digits,
 * at most twelve integer digits, trailing fractional zeros dropped but one digit kept.
 * Rounding works on the number's shortest decimal representation, so `0.0025` rounds as
 * the decimal text it was written as, to `0.002`.
 *
 * @param value - The number
 * @param state - The serialization in progress, its path at the value
 * @returns The text
 */
function serializeDecimal(value: number, state: State): string {
	if (!Number.isFinite(value)) return reject(state, "Decimal must be a finite number");
	let magnitude = Math.abs(value);
	if (magnitude >= 1e12) return reject(state, "Decimal has more than 12 integer digits");

	let exact = writtenDecimal(magnitude);
	if (exact !== null) return value < 0 ? `-${exact}` : exact;

	let thousandths = roundToThousandths(magnitude);
	let integer = thousandths / 1000n;
	if (integer.toString().length > MAX_DECIMAL_INTEGER_DIGITS) {
		return reject(state, "Decimal has more than 12 integer digits");
	}
	let fraction = (thousandths % 1000n).toString().padStart(3, "0").replace(/0+$/, "") || "0";
	return `${value < 0 ? "-" : ""}${integer}.${fraction}`;
}

/**
 * Writes a magnitude whose shortest representation already has at most three fractional
 * digits and no exponent, which needs no rounding: `toString` never ends a fraction in `0`.
 *
 * @param magnitude - A non-negative number below 1e12
 * @returns The Decimal text without a sign, or `null` when the number needs rounding
 */
function writtenDecimal(magnitude: number): string | null {
	let text = magnitude.toString();
	let dot = text.indexOf(".");
	if (dot === -1) return text.includes("e") ? null : `${text}.0`;
	if (text.length - dot - 1 > 3 || text.includes("e")) return null;
	return text;
}

/**
 * Rounds a non-negative number below 1e12 to a whole count of thousandths, half-to-even,
 * reading its digits from `toString` so the rounding sees the decimal the caller wrote.
 *
 * @param magnitude - The absolute value
 * @returns Thousandths, as a bigint to keep every digit exact
 */
function roundToThousandths(magnitude: number): bigint {
	if (magnitude < 1e-6) return 0n;
	let [whole = "0", fraction = ""] = magnitude.toString().split(".");
	let kept = BigInt(whole + fraction.slice(0, 3).padEnd(3, "0"));
	let rest = fraction.slice(3);
	if (rest === "") return kept;

	let first = rest.charCodeAt(0) - 48;
	let beyondHalf = /[1-9]/.test(rest.slice(1));
	if (first > 5 || (first === 5 && (beyondHalf || kept % 2n === 1n))) return kept + 1n;
	return kept;
}

/**
 * Serializes a String (section 4.1.6): visible ASCII and space, escaping `"` and `\`.
 *
 * @param value - The string
 * @param state - The serialization in progress, its path at the value
 * @returns The quoted text
 */
function serializeString(value: string, state: State): string {
	let escapes = false;
	for (let index = 0; index < value.length; index++) {
		let code = value.charCodeAt(index);
		if (code < 0x20 || code > 0x7e) {
			return reject(state, "String may only carry visible ASCII and space; use DisplayString");
		}
		if (code === 0x22 || code === 0x5c) escapes = true;
	}
	return escapes ? `"${value.replace(/["\\]/g, "\\$&")}"` : `"${value}"`;
}

/**
 * Serializes a Token (section 4.1.7).
 *
 * @param value - The token text
 * @param state - The serialization in progress, its path at the value
 * @returns The token
 */
function serializeToken(value: string, state: State): string {
	if (!matchesClasses(value, TOKEN_START, TOKEN_CHAR)) {
		return reject(state, "Token breaks the token grammar");
	}
	return value;
}

/**
 * Serializes a Date (section 4.1.10): `@` and whole seconds since the epoch.
 *
 * @param value - The Date
 * @param state - The serialization in progress, its path at the value
 * @returns The text
 */
function serializeDate(value: Date, state: State): string {
	let time = value.getTime();
	if (Number.isNaN(time)) return reject(state, "Date is invalid");
	if (time % 1000 !== 0) return reject(state, "Date must be whole seconds");
	return `@${serializeInteger(time / 1000, state)}`;
}

/**
 * Serializes a Display String (section 4.1.11): `%"`, then each UTF-8 octet as itself
 * when it is visible ASCII other than `%` and `"`, and as lowercase `%xx` otherwise.
 * ASCII text is escaped from its characters directly, which are its own octets.
 *
 * @param value - The Unicode text
 * @param state - The serialization in progress, its path at the value
 * @returns The text
 */
function serializeDisplayString(value: string, state: State): string {
	let output = '%"';
	let runStart = 0;
	for (let index = 0; index < value.length; index++) {
		let code = value.charCodeAt(index);
		if (code >= 0x80) return serializeDisplayOctets(value, state);
		if (code === 0x25 || code === 0x22 || code < 0x20 || code > 0x7e) {
			output += value.slice(runStart, index) + PERCENT_ESCAPES[code];
			runStart = index + 1;
		}
	}
	return `${output}${value.slice(runStart)}"`;
}

/**
 * Serializes a Display String carrying non-ASCII text through its UTF-8 octets.
 *
 * @param value - The Unicode text
 * @param state - The serialization in progress, its path at the value
 * @returns The text
 */
function serializeDisplayOctets(value: string, state: State): string {
	if (LONE_SURROGATE.test(value)) return reject(state, "Display String has an unpaired surrogate");
	let output = '%"';
	for (let octet of UTF8.encode(value)) {
		if (octet === 0x25 || octet === 0x22 || octet < 0x20 || octet > 0x7e) {
			output += PERCENT_ESCAPES[octet];
		} else {
			output += String.fromCharCode(octet);
		}
	}
	return `${output}"`;
}
