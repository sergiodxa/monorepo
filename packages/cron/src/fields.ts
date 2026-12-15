/**
 * The field grammar: one cron field of comma-separated values, ranges, and steps
 * expanded into the sorted set of numbers it stands for. Every rejection carries
 * the index inside the original expression, which is why offsets travel with text.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";

import type { InvalidCronReason } from "./invalid-cron-expression.js";
import type { CronFieldName } from "./types.js";

import { InvalidCronExpression } from "./invalid-cron-expression.js";

/**
 * Month abbreviations cron accepts, lowercased, mapped to month numbers. A `Map` holds only
 * these, so a name like `constructor` finds nothing and is rejected as unknown.
 */
const MONTH_NAMES: ReadonlyMap<string, number> = new Map([
	["jan", 1],
	["feb", 2],
	["mar", 3],
	["apr", 4],
	["may", 5],
	["jun", 6],
	["jul", 7],
	["aug", 8],
	["sep", 9],
	["oct", 10],
	["nov", 11],
	["dec", 12],
]);

/** Weekday abbreviations cron accepts, lowercased, with Sunday at `0`. */
const WEEKDAY_NAMES: ReadonlyMap<string, number> = new Map([
	["sun", 0],
	["mon", 1],
	["tue", 2],
	["wed", 3],
	["thu", 4],
	["fri", 5],
	["sat", 6],
]);

/** Character codes the scanner tells apart. */
const COMMA = 44;
const SLASH = 47;
const DASH = 45;
const STAR = 42;
const DIGIT_ZERO = 48;
const DIGIT_NINE = 57;

/** What reading a single value answers in place of a value, all negative. */
const OUT_OF_RANGE = -1;
const UNKNOWN_NAME = -2;
const SYNTAX = -3;

/** The bounds and name table a field's values are checked against. */
export interface CronFieldSpec {
	/** Which field this is, carried into failures. */
	field: CronFieldName;
	min: number;
	/** Largest value the field accepts, before any folding. */
	max: number;
	/** Largest value the field's set can hold, after folding (day of week). */
	limit: number;
	/** Accepted abbreviations, or `null` for numeric-only fields. */
	names: ReadonlyMap<string, number> | null;
}

/**
 * The five fields in expression order with their accepted values. Day of week
 * takes `7` for Sunday as well as `0`, and folds it to `0`, which is why its
 * parsing bound and its set bound differ.
 */
export const FIELD_SPECS: readonly CronFieldSpec[] = [
	{ field: "minute", min: 0, max: 59, limit: 59, names: null },
	{ field: "hour", min: 0, max: 23, limit: 23, names: null },
	{ field: "dayOfMonth", min: 1, max: 31, limit: 31, names: null },
	{ field: "month", min: 1, max: 12, limit: 12, names: MONTH_NAMES },
	{ field: "dayOfWeek", min: 0, max: 7, limit: 6, names: WEEKDAY_NAMES },
];

/**
 * A parsed expression: the values each field stands for, plus whether the two day
 * fields were written as anything other than `*`. That distinction decides how a
 * date is matched, so parsing records it once alongside the value sets.
 */
export interface CronFieldSet {
	minutes: readonly number[];
	hours: readonly number[];
	daysOfMonth: readonly number[];
	months: readonly number[];
	daysOfWeek: readonly number[];
	dayOfMonthRestricted: boolean;
	dayOfWeekRestricted: boolean;
	/** Minutes 0-29 as bits, so the occurrence search tests and finds them without a scan. */
	minuteMaskLow: number;
	/** Minutes 30-59 as bits 0-29. */
	minuteMaskHigh: number;
	/** Hours as bits 0-23. */
	hourMask: number;
	/** Days of the month 1-31 as bits 0-30. */
	dayOfMonthMask: number;
	/** Months 1-12 as bits 0-11. */
	monthMask: number;
	/** Days of the week as bits 0-6, Sunday at 0. */
	dayOfWeekMask: number;
}

/**
 * A field's values as bits, split in two so each half stays a positive small integer: bit
 * `v` of `low` for values 0-29, bit `v - 30` of `high` for 30-59.
 */
export interface FieldBits {
	low: number;
	high: number;
}

/**
 * Whether a field narrows the dates a schedule can fire on. Only a bare `*` leaves
 * a field open: a star with a step names specific days, so it takes part in the
 * either-or rule the two day fields follow.
 *
 * @param text - The field as written.
 * @returns `true` for anything other than `*`.
 */
export function isRestrictedField(text: string): boolean {
	return text !== "*";
}

/**
 * Expand one cron field into the sorted, deduplicated values it stands for.
 *
 * @param spec - Bounds and names for the field being parsed.
 * @param expression - The whole expression, kept so failures can quote it.
 * @param text - The field as written.
 * @param offset - Index of `text` inside `expression`, added to every reported
 * position so a caret lands on the offending character and not on the field.
 * @returns The field's values, or the first failure found reading left to right.
 *
 * @example
 * parseCronField(FIELD_SPECS[0], "0,30 * * * *", "0,30", 0); // [0, 30]
 */
export function parseCronField(
	spec: CronFieldSpec,
	expression: string,
	text: string,
	offset: number,
): Result<readonly number[], InvalidCronExpression> {
	let bits: FieldBits = { low: 0, high: 0 };
	let error = scanField(spec, expression, text, 0, text.length, offset, bits);
	if (error !== null) return failure(error);
	return success(valuesOf(bits));
}

/**
 * Read one field of comma-separated items, written in `source` between `start` and `end`,
 * into bits, in one pass and without slicing. Items are read left to right and the first
 * failure wins, each pointing at the character a validation message should mark.
 *
 * @param spec - Bounds and names for the field being parsed.
 * @param expression - The whole expression, quoted in failures.
 * @param source - The text the field is read from.
 * @param start - Index of the field's first character in `source`.
 * @param end - Index just past its last character.
 * @param base - Added to an index in `source` to make a position in `expression`.
 * @param out - Overwritten with the field's values.
 * @returns The first failure, or `null` once `out` holds every value.
 */
export function scanField(
	spec: CronFieldSpec,
	expression: string,
	source: string,
	start: number,
	end: number,
	base: number,
	out: FieldBits,
): InvalidCronExpression | null {
	out.low = 0;
	out.high = 0;
	let itemStart = start;
	for (let index = start; index <= end; index++) {
		if (index < end && source.charCodeAt(index) !== COMMA) continue;
		let error = scanItem(spec, expression, source, itemStart, index, base, out);
		if (error !== null) return error;
		itemStart = index + 1;
	}
	return null;
}

/**
 * Read one item: `*`, a value, a range, or any of those with a `/step` suffix. A step
 * written on a single value runs from it to the field's maximum, which is how `5/10`
 * reaches every tenth minute from the fifth. The step is checked before the range.
 *
 * @param spec - Bounds and names for the field being parsed.
 * @param expression - The whole expression, quoted in failures.
 * @param source - The text the item is read from.
 * @param start - Index of the item's first character.
 * @param end - Index just past its last character.
 * @param base - Added to an index in `source` to make a position in `expression`.
 * @param out - Gains a bit for every value the item names.
 * @returns A failure pointing inside the item, or `null`.
 */
function scanItem(
	spec: CronFieldSpec,
	expression: string,
	source: string,
	start: number,
	end: number,
	base: number,
	out: FieldBits,
): InvalidCronExpression | null {
	let slash = -1;
	let dash = -1;
	for (let index = start; index < end; index++) {
		let code = source.charCodeAt(index);
		if (code === SLASH) {
			if (slash !== -1) return fail(spec, expression, "invalid-step", base + index);
			slash = index;
		} else if (code === DASH && slash === -1) {
			if (dash !== -1) return pendingStep(spec, expression, source, index, end, base);
			dash = index;
		}
	}

	let rangeEnd = slash === -1 ? end : slash;
	let step = 1;
	if (slash !== -1) {
		step = readStep(source, slash + 1, end);
		if (step <= 0) return fail(spec, expression, "invalid-step", base + slash + 1);
	}

	let first = spec.min;
	let last = spec.max;
	if (rangeEnd - start !== 1 || source.charCodeAt(start) !== STAR) {
		first = readValue(spec, source, start, dash === -1 ? rangeEnd : dash);
		if (first < 0) return fail(spec, expression, reasonOf(first), base + start);
		if (dash === -1) {
			last = slash === -1 ? first : spec.max;
		} else {
			last = readValue(spec, source, dash + 1, rangeEnd);
			if (last < 0) return fail(spec, expression, reasonOf(last), base + dash + 1);
			if (first > last) return fail(spec, expression, "reversed-range", base + start);
		}
	}

	let modulus = spec.limit + 1;
	for (let value = first; value <= last; value += step) {
		let folded = value <= spec.limit ? value : value % modulus;
		if (folded < 30) out.low |= 1 << folded;
		else out.high |= 1 << (folded - 30);
	}
	return null;
}

/**
 * The failure for an item with a second dash in its range: a malformed step after it
 * still wins, and a second slash before the step does too, so the item is read on to
 * its end before the dash is blamed.
 *
 * @param spec - The field being parsed.
 * @param expression - The whole expression.
 * @param source - The text the item is read from.
 * @param dash - Index of the second dash.
 * @param end - Index just past the item's last character.
 * @param base - Added to an index in `source` to make a position in `expression`.
 * @returns The step's failure when it has one, otherwise a syntax failure at the dash.
 */
function pendingStep(
	spec: CronFieldSpec,
	expression: string,
	source: string,
	dash: number,
	end: number,
	base: number,
): InvalidCronExpression {
	let slash = -1;
	for (let index = dash; index < end; index++) {
		if (source.charCodeAt(index) !== SLASH) continue;
		if (slash !== -1) return fail(spec, expression, "invalid-step", base + index);
		slash = index;
	}
	if (slash !== -1 && readStep(source, slash + 1, end) <= 0) {
		return fail(spec, expression, "invalid-step", base + slash + 1);
	}
	return fail(spec, expression, "syntax", base + dash);
}

/**
 * Read a step: one or more digits.
 *
 * @returns The step, `0` for a zero step, or `-1` when the text is empty or holds
 * anything but digits.
 */
function readStep(source: string, start: number, end: number): number {
	if (start === end) return -1;
	let step = 0;
	for (let index = start; index < end; index++) {
		let code = source.charCodeAt(index);
		if (code < DIGIT_ZERO || code > DIGIT_NINE) return -1;
		step = step * 10 + (code - DIGIT_ZERO);
	}
	return step;
}

/**
 * Read a single value, numeric or named, and check it against the field's bounds: digits
 * only, so `+1`, `1.5` and `0x1` are syntax errors, and letters only for a name, so an
 * unknown name is told apart from text that is not a value at all.
 *
 * @returns The value, unfolded, or `OUT_OF_RANGE`, `UNKNOWN_NAME` or `SYNTAX`.
 */
function readValue(spec: CronFieldSpec, source: string, start: number, end: number): number {
	if (start === end) return SYNTAX;
	let code = source.charCodeAt(start);
	if (code >= DIGIT_ZERO && code <= DIGIT_NINE) {
		let value = 0;
		for (let index = start; index < end; index++) {
			code = source.charCodeAt(index);
			if (code < DIGIT_ZERO || code > DIGIT_NINE) return SYNTAX;
			value = value * 10 + (code - DIGIT_ZERO);
		}
		return value < spec.min || value > spec.max ? OUT_OF_RANGE : value;
	}

	for (let index = start; index < end; index++) {
		let letter = source.charCodeAt(index) | 0x20;
		if (letter < 97 || letter > 122) return SYNTAX;
	}
	if (spec.names === null) return UNKNOWN_NAME;
	return spec.names.get(source.slice(start, end).toLowerCase()) ?? UNKNOWN_NAME;
}

/**
 * The reason a negative `readValue` answer stands for.
 *
 * @param code - `OUT_OF_RANGE`, `UNKNOWN_NAME` or `SYNTAX`.
 * @returns The machine-readable cause.
 */
function reasonOf(code: number): InvalidCronReason {
	if (code === OUT_OF_RANGE) return "out-of-range";
	if (code === UNKNOWN_NAME) return "unknown-name";
	return "syntax";
}

/**
 * A field's values in ascending order, each once.
 *
 * @param bits - The field's bits.
 * @returns The sorted values.
 */
export function valuesOf(bits: FieldBits): number[] {
	let values: number[] = [];
	for (let value = 0; value < 30; value++) if ((bits.low & (1 << value)) !== 0) values.push(value);
	for (let value = 0; value < 30; value++) {
		if ((bits.high & (1 << value)) !== 0) values.push(value + 30);
	}
	return values;
}

/**
 * Build a field failure, so every rejection in this module reports the same shape.
 *
 * @param spec - The field being parsed.
 * @param expression - The whole expression.
 * @param reason - Machine-readable cause.
 * @param position - Index inside `expression`.
 * @returns The error to return inside a `Failure`.
 */
function fail(
	spec: CronFieldSpec,
	expression: string,
	reason: InvalidCronReason,
	position: number,
): InvalidCronExpression {
	return new InvalidCronExpression({ expression, reason, field: spec.field, position });
}
