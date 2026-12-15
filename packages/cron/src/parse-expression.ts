/**
 * Whole-expression parsing: macro expansion, splitting the five standard fields,
 * and the checks that keep an accepted schedule one that can actually happen.
 * Everything reported here is a `Failure`, so validation never needs a try/catch.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";

import type { CronFieldSet, FieldBits } from "./fields.js";

import { longestMonth } from "./calendar.js";
import { FIELD_SPECS, isRestrictedField, scanField, valuesOf } from "./fields.js";
import { InvalidCronExpression } from "./invalid-cron-expression.js";

/**
 * The `@` shorthands this package accepts, expanded to the five-field expression
 * they stand for. `@annually` and `@midnight` are the crontab spec's long spellings
 * of `@yearly` and `@daily`; shorthands with no schedule of their own are rejected.
 */
const MACROS: Record<string, string | undefined> = {
	"@hourly": "0 * * * *",
	"@daily": "0 0 * * *",
	"@midnight": "0 0 * * *",
	"@weekly": "0 0 * * 0",
	"@monthly": "0 0 1 * *",
	"@yearly": "0 0 1 1 *",
	"@annually": "0 0 1 1 *",
};

/** How many fields a standard expression has, seconds excluded by design. */
const FIELD_COUNT = 5;

/** A whitespace-separated field: where it starts in the input and where it ends. */
interface FieldToken {
	offset: number;
	end: number;
}

/**
 * Whether a character is whitespace as a regular expression's `\s` reads it, so a field
 * ends exactly where it always has, at a no-break or ideographic space too.
 *
 * @param code - A UTF-16 code unit.
 * @returns `true` for every code unit `\s` matches.
 */
function isWhitespace(code: number): boolean {
	if (code < 128) return code === 32 || (code >= 9 && code <= 13);
	return (
		code === 0xa0 ||
		code === 0x1680 ||
		(code >= 0x2000 && code <= 0x200a) ||
		code === 0x2028 ||
		code === 0x2029 ||
		code === 0x202f ||
		code === 0x205f ||
		code === 0x3000 ||
		code === 0xfeff
	);
}

/**
 * Split an expression into its whitespace-separated fields, remembering where each
 * one starts so failures can point into the text the user actually typed.
 *
 * @param expression - Raw expression, untrimmed.
 * @returns One token per run of non-whitespace characters, in order.
 */
function tokenize(expression: string): FieldToken[] {
	let tokens: FieldToken[] = [];
	let offset = -1;
	for (let index = 0; index < expression.length; index++) {
		if (isWhitespace(expression.charCodeAt(index))) {
			if (offset !== -1) tokens.push({ offset, end: index });
			offset = -1;
		} else if (offset === -1) {
			offset = index;
		}
	}
	if (offset !== -1) tokens.push({ offset, end: expression.length });
	return tokens;
}

/**
 * Parse a cron expression into the value sets its fields stand for. Five fields
 * are required, since a sub-minute schedule is a promise the runtime cannot keep,
 * and non-standard extensions (`L`, `W`, `#`, `?`) imply semantics this rejects.
 *
 * @param expression - The expression as written, whitespace and case as typed.
 * @returns The field sets, or the first failure with its reason, field, and index.
 *
 * @example
 * parseExpression("0 9 * * 1-5"); // weekday mornings
 * @example
 * parseExpression("@daily"); // same as "0 0 * * *"
 * @example
 * parseExpression("* * * * * *"); // failure: seconds-not-supported
 */
export function parseExpression(expression: string): Result<CronFieldSet, InvalidCronExpression> {
	let tokens = tokenize(expression);

	if (tokens.length === 0) {
		return failure(
			new InvalidCronExpression({ expression, reason: "empty", field: null, position: 0 }),
		);
	}

	let first = tokens[0];
	if (first !== undefined && expression.charCodeAt(first.offset) === 64) {
		let expanded =
			tokens.length === 1
				? MACROS[expression.slice(first.offset, first.end).toLowerCase()]
				: undefined;
		if (expanded === undefined) {
			return failure(
				new InvalidCronExpression({
					expression,
					reason: "unknown-macro",
					field: null,
					position: first.offset,
				}),
			);
		}
		return parseFields(expression, expanded, tokenize(expanded));
	}

	if (tokens.length === FIELD_COUNT + 1) {
		return failure(
			new InvalidCronExpression({
				expression,
				reason: "seconds-not-supported",
				field: null,
				position: first?.offset ?? 0,
			}),
		);
	}

	if (tokens.length !== FIELD_COUNT) {
		let position =
			tokens.length < FIELD_COUNT
				? (tokens[tokens.length - 1]?.end ?? 0)
				: (tokens[FIELD_COUNT]?.offset ?? 0);
		return failure(
			new InvalidCronExpression({ expression, reason: "field-count", field: null, position }),
		);
	}

	return parseFields(expression, expression, tokens);
}

/**
 * Expand five already-counted fields and check the result can occur.
 *
 * @param expression - The original expression, quoted in failures.
 * @param source - The text the tokens index into: the expression itself, or a macro's
 * expansion, which never fails, so every position still refers to what the user typed.
 * @param tokens - Exactly five field tokens, in expression order.
 * @returns The field sets, or the first failure.
 */
function parseFields(
	expression: string,
	source: string,
	tokens: FieldToken[],
): Result<CronFieldSet, InvalidCronExpression> {
	let bits: FieldBits = { low: 0, high: 0 };
	let masks: number[] = [];
	let sets: number[][] = [];

	for (let index = 0; index < FIELD_COUNT; index++) {
		let spec = FIELD_SPECS[index];
		let token = tokens[index];
		if (spec === undefined || token === undefined) {
			return failure(
				new InvalidCronExpression({
					expression,
					reason: "field-count",
					field: null,
					position: expression.trimEnd().length,
				}),
			);
		}

		let error = scanField(spec, expression, source, token.offset, token.end, 0, bits);
		if (error !== null) return failure(error);
		masks.push(bits.low, bits.high);
		sets.push(valuesOf(bits));
	}

	let [minutes = [], hours = [], daysOfMonth = [], months = [], daysOfWeek = []] = sets;
	let [
		minuteLow = 0,
		minuteHigh = 0,
		hourLow = 0,
		,
		dayLow = 0,
		dayHigh = 0,
		monthLow = 0,
		,
		weekdayLow = 0,
	] = masks;
	let dayOfMonthRestricted = isRestricted(source, tokens[2]);
	let dayOfWeekRestricted = isRestricted(source, tokens[4]);

	if (dayOfMonthRestricted && !dayOfWeekRestricted && !isReachable(daysOfMonth, months)) {
		return failure(
			new InvalidCronExpression({
				expression,
				reason: "impossible-date",
				field: "dayOfMonth",
				position: tokens[2]?.offset ?? 0,
			}),
		);
	}

	return success({
		minutes,
		hours,
		daysOfMonth,
		months,
		daysOfWeek,
		dayOfMonthRestricted,
		dayOfWeekRestricted,
		minuteMaskLow: minuteLow,
		minuteMaskHigh: minuteHigh,
		hourMask: hourLow,
		dayOfMonthMask: (dayLow >>> 1) | (dayHigh << 29),
		monthMask: monthLow >>> 1,
		dayOfWeekMask: weekdayLow,
	});
}

/**
 * Whether a day field's token narrows the dates a schedule can fire on.
 *
 * @param source - The text the token indexes into.
 * @param token - The field's token.
 * @returns `true` for anything other than a bare `*`.
 */
function isRestricted(source: string, token: FieldToken | undefined): boolean {
	return token !== undefined && isRestrictedField(source.slice(token.offset, token.end));
}

/**
 * Whether any month the schedule allows is long enough for any day it allows, e.g.
 * the 30th of February never is. Only meaningful when the day of week is open,
 * because a restricted day of week can match a date the day of month never does.
 *
 * @param daysOfMonth - Allowed day-of-month values.
 * @param months - Allowed month numbers.
 * @returns `true` when at least one day and month pair exists on some calendar.
 */
function isReachable(daysOfMonth: readonly number[], months: readonly number[]): boolean {
	return months.some((month) => daysOfMonth.some((day) => day <= longestMonth(month)));
}
