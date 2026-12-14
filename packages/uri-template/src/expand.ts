/**
 * Expands parsed template parts with variable values, following RFC 6570 Appendix A for
 * strings, lists and associative arrays, so undefined values vanish and every operator
 * writes its own prefix, separators and names.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";

import type { Expression, OperatorRules, TemplatePart, VariableSpec } from "./syntax.js";

import { encodeValue } from "./encode.js";
import { UriTemplateError } from "./error.js";
import { OPERATORS } from "./syntax.js";

/** A scalar a template writes as text. */
export type Scalar = string | number | boolean;

/**
 * A variable's value: a scalar, a list, or an associative array (an object, or `[key, value]`
 * pairs to fix their order). `null`, `undefined`, an empty list and an empty object are undefined.
 */
export type VariableValue =
	| Scalar
	| null
	| undefined
	| readonly Scalar[]
	| readonly (readonly [string, Scalar])[]
	| Readonly<Record<string, Scalar>>;

/** Values by variable name. */
export type Variables = Readonly<Record<string, VariableValue>>;

/**
 * Expands `parts` with `variables`.
 *
 * @param parts - The parsed template.
 * @param variables - Values by name; names the template does not use are ignored.
 * @returns The URI reference, or a failure when a prefix modifier meets a composite value.
 */
export function expandParts(
	parts: readonly TemplatePart[],
	variables: Variables,
): Result<string, UriTemplateError> {
	let out = "";
	for (let index = 0; index < parts.length; index++) {
		let part = parts[index] as TemplatePart;
		if (typeof part === "string") {
			out += part;
			continue;
		}
		let expanded = expandExpression(part, variables);
		if (typeof expanded !== "string") {
			return failure(
				new UriTemplateError(
					part.offset,
					`The prefix modifier on "${expanded.name}" needs a string value`,
				),
			);
		}
		out += expanded;
	}
	return success(out);
}

/**
 * Appendix A for one expression: each defined variable expanded, joined by the separator, or
 * the variable whose prefix modifier met a list or associative array.
 */
function expandExpression(expression: Expression, variables: Variables): string | VariableSpec {
	let rules = OPERATORS[expression.operator];
	let specs = expression.variables;
	let out = "";
	let written = false;
	for (let index = 0; index < specs.length; index++) {
		let spec = specs[index] as VariableSpec;
		let value = variables[spec.name];
		if (value === undefined || value === null || !Object.hasOwn(variables, spec.name)) continue;
		let text: string;
		if (typeof value !== "object") {
			text = expandString(spec, typeof value === "string" ? value : String(value), rules);
		} else if (Array.isArray(value)) {
			if (value.length === 0) continue;
			if (spec.prefix !== null) return spec;
			text = isPairs(value)
				? expandPairs(spec, value as readonly (readonly [string, Scalar])[], rules)
				: expandList(spec, value as readonly Scalar[], rules);
		} else {
			let pairs = Object.entries(value as Readonly<Record<string, Scalar>>);
			if (pairs.length === 0) continue;
			if (spec.prefix !== null) return spec;
			text = expandPairs(spec, pairs, rules);
		}
		out += (written ? rules.separator : rules.first) + text;
		written = true;
	}
	return out;
}

/** Whether every item of a list is a `[key, value]` pair, which makes it an associative array. */
function isPairs(list: readonly unknown[]): boolean {
	for (let index = 0; index < list.length; index++) {
		let item = list[index];
		if (!Array.isArray(item) || item.length !== 2) return false;
	}
	return true;
}

/** `name=value` for named operators, with the operator's form for an empty value. */
function named(name: string, text: string, rules: OperatorRules): string {
	if (!rules.named) return text;
	return text === "" ? name + rules.ifEmpty : `${name}=${text}`;
}

/** A string value, cut to its prefix length in code points when the variable has one. */
function expandString(spec: VariableSpec, value: string, rules: OperatorRules): string {
	let text = spec.prefix !== null && value.length > spec.prefix ? cut(value, spec.prefix) : value;
	return named(spec.name, encodeValue(text, rules.allowReserved), rules);
}

/** The first `count` code points of `value`, a lone surrogate counting as one. */
function cut(value: string, count: number): string {
	let end = 0;
	for (let taken = 0; taken < count && end < value.length; taken++) {
		let code = value.charCodeAt(end);
		let next = value.charCodeAt(end + 1);
		end += code >= 0xd800 && code <= 0xdbff && next >= 0xdc00 && next <= 0xdfff ? 2 : 1;
	}
	return value.slice(0, end);
}

/** A list: its items joined by `,`, or with `*` each item as its own named or separated item. */
function expandList(spec: VariableSpec, items: readonly Scalar[], rules: OperatorRules): string {
	let out = "";
	for (let index = 0; index < items.length; index++) {
		let text = encodeValue(String(items[index]), rules.allowReserved);
		if (!spec.explode) out += index === 0 ? text : `,${text}`;
		else {
			let item = named(spec.name, text, rules);
			out += index === 0 ? item : rules.separator + item;
		}
	}
	return spec.explode ? out : named(spec.name, out, rules);
}

/**
 * An associative array: keys and values alternating with `,`, or with `*` each member as
 * `key=value`, named by its key for the named operators.
 */
function expandPairs(
	spec: VariableSpec,
	pairs: readonly (readonly [string, Scalar])[],
	rules: OperatorRules,
): string {
	let out = "";
	for (let index = 0; index < pairs.length; index++) {
		let [rawKey, rawValue] = pairs[index] as readonly [string, Scalar];
		let key = encodeValue(String(rawKey), rules.allowReserved);
		let text = encodeValue(String(rawValue), rules.allowReserved);
		if (!spec.explode) out += index === 0 ? `${key},${text}` : `,${key},${text}`;
		else {
			let item = rules.named ? named(key, text, rules) : `${key}=${text}`;
			out += index === 0 ? item : rules.separator + item;
		}
	}
	return spec.explode ? out : named(spec.name, out, rules);
}
