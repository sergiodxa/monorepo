/**
 * Data model validation: the checks the MessageFormat 2 specification requires before a
 * well-formed message may be formatted, applied alike to parsed source and to data model
 * objects handed to the constructor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";

import type { CatchallKey, Declaration, Expression, Literal, MessageData } from "./data-model.js";

import { MessageError } from "./errors.js";
import { nfc } from "./nfc.js";

/**
 * Checks declarations for duplicates (a variable used before its `.local` or `.input` counts
 * as declared), then a select message's variants: key count, duplicate key lists, a
 * catch-all variant, and an annotation behind every selector.
 */
export function validate(message: MessageData): Result<MessageData, MessageError> {
	let declarationError = checkDeclarations(message.declarations);
	if (declarationError) return failure(declarationError);
	if (message.type === "message") return success(message);

	let count = message.selectors.length;
	let seen = new Set<unknown>();
	let hasFallback = false;
	for (let variant of message.variants) {
		if (variant.keys.length !== count) {
			return failure(
				new MessageError(
					"variant-key-mismatch",
					`Variant has ${variant.keys.length} keys for ${count} selectors`,
				),
			);
		}
		let id = count === 1 ? keyId(variant.keys[0]) : variantId(variant.keys);
		if (seen.has(id)) {
			return failure(new MessageError("duplicate-variant", "Two variants have the same keys"));
		}
		seen.add(id);
		if (variant.keys.every((key) => key.type === "*")) hasFallback = true;
	}
	if (!hasFallback) {
		return failure(new MessageError("missing-fallback-variant", "No variant has only `*` keys"));
	}
	for (let selector of message.selectors) {
		if (!isAnnotated(message.declarations, selector.name)) {
			return failure(
				new MessageError(
					"missing-selector-annotation",
					`Selector \`$${selector.name}\` has no function annotation`,
					{ source: `$${selector.name}` },
				),
			);
		}
	}
	return success(message);
}

/**
 * Finds the first redeclared variable. Every variable an expression references becomes
 * implicitly declared, so a later declaration of it, or a `.local` referencing itself, fails.
 */
function checkDeclarations(declarations: Declaration[]) {
	let declared = new Set<string>();
	for (let declaration of declarations) {
		let name = declaration.name;
		let references = collectReferences(declaration.value);
		if (declaration.type === "local" && references.includes(name)) return duplicate(name);
		if (declared.has(name)) return duplicate(name);
		for (let reference of references) declared.add(reference);
		declared.add(name);
	}
}

/** Stands for the catch-all key of a one-selector message, which no literal key equals. */
const CATCHALL = Symbol("catchall");

/** A one-selector variant's key, compared as its NFC value. */
function keyId(key: Literal | CatchallKey | undefined): unknown {
	return key?.type === "*" ? CATCHALL : nfc(key?.value ?? "");
}

/**
 * A variant's keys as one string that two key lists share only when they match the same
 * values: `*` for a catch-all, else the NFC key's length, `:` and the key.
 */
function variantId(keys: Array<Literal | CatchallKey>) {
	let id = "";
	for (let key of keys) {
		if (key.type === "*") id += "*";
		else {
			let value = nfc(key.value);
			id += `${value.length}:${value}`;
		}
	}
	return id;
}

/** Builds the error for a redeclared variable. */
function duplicate(name: string) {
	return new MessageError("duplicate-declaration", `Variable \`$${name}\` is declared twice`, {
		source: `$${name}`,
	});
}

/** The names of the variables an expression's operand and options reference. */
function collectReferences(expression: Expression): string[] {
	let references: string[] = [];
	if (expression.arg?.type === "variable") references.push(expression.arg.name);
	let options = expression.function?.options;
	if (options) {
		for (let value of Object.values(options)) {
			if (value.type === "variable") references.push(value.name);
		}
	}
	return references;
}

/**
 * True when the variable's declaration has a function, directly or through a chain of
 * `.local` declarations that each reference the previous variable.
 */
function isAnnotated(declarations: Declaration[], name: string): boolean {
	let declaration = declarations.find((candidate) => candidate.name === name);
	if (!declaration) return false;
	if (declaration.value.function) return true;
	let arg = declaration.value.arg;
	if (declaration.type === "input" || arg?.type !== "variable") return false;
	return isAnnotated(declarations, arg.name);
}
