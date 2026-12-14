/**
 * Reads RFC 6570 template text into literal parts and expressions, enforcing the section 2
 * grammar at level 4: the eight operators, dotted variable names, and one `:N` or `*`
 * modifier per variable.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import type { Expression, Operator, TemplatePart, VariableSpec } from "./syntax.js";

import { encodeLiteral } from "./encode.js";
import { UriTemplateError } from "./error.js";

/** For every ASCII code, whether literal text may hold it: section 2.1, plus the `'` RFC errata restore. */
const LITERAL_ASCII = buildLiteralTable();

/** The {@link LITERAL_ASCII} table, built once. */
function buildLiteralTable(): Uint8Array {
	let table = new Uint8Array(128);
	for (let char of "!#$&'()*+,-./0123456789:;=?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[]_abcdefghijklmnopqrstuvwxyz~") {
		table[char.charCodeAt(0)] = 1;
	}
	return table;
}

/** Whether `code` is an ASCII hex digit. */
function isHex(code: number): boolean {
	return (code >= 48 && code <= 57) || (code >= 65 && code <= 70) || (code >= 97 && code <= 102);
}

/** Whether `code` is a letter, digit or underscore, the single-character `varchar`s. */
function isNameChar(code: number): boolean {
	return (
		(code >= 97 && code <= 122) ||
		(code >= 65 && code <= 90) ||
		(code >= 48 && code <= 57) ||
		code === 95
	);
}

/** Whether `code` is a high surrogate and `next` the low surrogate that completes it. */
function isSurrogatePair(code: number, next: number): boolean {
	return code >= 0xd800 && code <= 0xdbff && next >= 0xdc00 && next <= 0xdfff;
}

/**
 * Parses a template into its parts, literal text already percent-encoded for output.
 *
 * @param template - The template text.
 * @returns The parts, or where and why the text is not a URI Template.
 */
export function parseTemplate(template: string): Result<TemplatePart[], UriTemplateError> {
	let parts: TemplatePart[] = [];
	let literalStart = 0;
	let pos = 0;
	let length = template.length;
	while (pos < length) {
		let code = template.charCodeAt(pos);
		if (code === 123) {
			if (pos > literalStart) parts.push(encodeLiteral(template.slice(literalStart, pos)));
			let parsed = parseExpression(template, pos + 1);
			if (isFailure(parsed)) return parsed;
			parts.push(parsed.data.expression);
			pos = parsed.data.end;
			literalStart = pos;
			continue;
		}
		if (code === 37) {
			if (!isHex(template.charCodeAt(pos + 1)) || !isHex(template.charCodeAt(pos + 2))) {
				return fail(pos, "A '%' in literal text must start a percent-encoded octet");
			}
			pos += 3;
			continue;
		}
		if (code < 0x80) {
			if (LITERAL_ASCII[code] === 0) return invalidLiteral(template, pos);
			pos++;
			continue;
		}
		if (isSurrogatePair(code, template.charCodeAt(pos + 1))) pos += 2;
		else if (code >= 0xd800 && code <= 0xdfff) return invalidLiteral(template, pos);
		else pos++;
	}
	if (length > literalStart) parts.push(encodeLiteral(template.slice(literalStart)));
	return success(parts);
}

/** The failure for a character literal text cannot hold. */
function invalidLiteral(template: string, pos: number): Result<never, UriTemplateError> {
	return fail(pos, `${JSON.stringify(template[pos])} cannot appear in literal text`);
}

/** The operator a character code names, `null` for none, or `undefined` for a reserved one. */
function readOperator(code: number): Operator | null | undefined {
	switch (code) {
		case 43:
			return "+";
		case 35:
			return "#";
		case 46:
			return ".";
		case 47:
			return "/";
		case 59:
			return ";";
		case 63:
			return "?";
		case 38:
			return "&";
		case 61:
		case 44:
		case 33:
		case 64:
		case 124:
			return undefined;
		default:
			return null;
	}
}

/** The expression starting just after its `{`, and the offset just after its `}`. */
function parseExpression(
	template: string,
	start: number,
): Result<{ expression: Expression; end: number }, UriTemplateError> {
	let pos = start;
	let operator: Operator = "";
	let read = readOperator(template.charCodeAt(pos));
	if (read === undefined) {
		return fail(pos, `The operator ${JSON.stringify(template[pos])} is reserved`);
	}
	if (read !== null) {
		operator = read;
		pos++;
	}
	let variables: VariableSpec[] = [];
	for (;;) {
		let nameEnd = readName(template, pos);
		if (nameEnd === pos) return fail(pos, "Expected a variable name");
		let name = template.slice(pos, nameEnd);
		pos = nameEnd;
		let prefix: number | null = null;
		let explode = false;
		let code = template.charCodeAt(pos);
		if (code === 58) {
			let digits = pos + 1;
			let first = template.charCodeAt(digits);
			if (!(first >= 49 && first <= 57)) return fail(pos + 1, "A prefix length is 1 to 9999");
			let end = digits + 1;
			while (end < digits + 4 && isDigit(template.charCodeAt(end))) end++;
			prefix = Number(template.slice(digits, end));
			pos = end;
		} else if (code === 42) {
			explode = true;
			pos++;
		}
		variables.push({ name, prefix, explode });
		code = template.charCodeAt(pos);
		if (code === 44) {
			pos++;
			continue;
		}
		if (code === 125)
			return success({ expression: { operator, variables, offset: start - 1 }, end: pos + 1 });
		if (pos >= template.length) return fail(start - 1, "Unclosed expression");
		return fail(pos, "Expected ',' or '}'");
	}
}

/** Whether `code` is an ASCII digit. */
function isDigit(code: number): boolean {
	return code >= 48 && code <= 57;
}

/** The width of the `varchar` at `pos`: 1 for a letter, digit or `_`, 3 for `%XX`, else 0. */
function varcharWidth(template: string, pos: number): number {
	let code = template.charCodeAt(pos);
	if (isNameChar(code)) return 1;
	if (code === 37 && isHex(template.charCodeAt(pos + 1)) && isHex(template.charCodeAt(pos + 2))) {
		return 3;
	}
	return 0;
}

/** Where the `varname` at `start` ends: varchars, with single dots between them. */
function readName(template: string, start: number): number {
	let pos = start;
	for (;;) {
		let width = varcharWidth(template, pos);
		if (width === 0) return pos;
		pos += width;
		if (template.charCodeAt(pos) === 46 && varcharWidth(template, pos + 1) !== 0) pos++;
	}
}

/** The failure at `offset`. */
function fail(offset: number, message: string): Result<never, UriTemplateError> {
	return failure(new UriTemplateError(offset, message));
}
