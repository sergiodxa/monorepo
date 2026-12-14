/**
 * Serializes plain XML document data into text, emitting the markup directly so
 * the package runs anywhere JavaScript does, workerd included. Namespace prefixes
 * are checked against the declarations in scope, names against `Name`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";

import type { XML } from "../index.js";

import { escapeAttribute, escapeText } from "./escape-xml.js";
import { isValidName } from "./xml-names.js";

/**
 * `xml` and `xmlns` are bound by the specification itself, so every document may
 * use them directly.
 */
const BUILT_IN_PREFIXES = ["xml", "xmlns"];

/**
 * The text written so far and the first failure, which ends the walk.
 */
interface Writer {
	out: string;
	error: Error | undefined;
}

/**
 * Serializes plain XML document data into a string.
 *
 * @param input - The document data to serialize
 * @returns A Result containing the XML string or an error
 */
export function stringifyDocument(input: XML.Document): Result<string, Error> {
	if (!isValidName(input.root.name)) {
		return failure(new Error(`Invalid root element name "${input.root.name}".`));
	}

	let writer: Writer = { out: "", error: undefined };
	if (!writeElement(writer, input.root, new Set(BUILT_IN_PREFIXES))) {
		return failure(writer.error as Error);
	}

	let declaration = stringifyDeclaration(input.declaration);
	if (!declaration) return success(writer.out);

	return success(`${declaration}\n${writer.out}`);
}

/**
 * Writes one element and everything under it, threading the namespace prefixes
 * declared so far down the tree so a child can use a prefix an ancestor declared.
 * Every check runs before the element's own text is written, in document order,
 * so the failure reported is the first one a reader of the tree would meet.
 */
function writeElement(writer: Writer, element: XML.Element, inherited: Set<string>): boolean {
	let attributes = Object.entries(element.attributes ?? {});
	let children = element.children ?? [];
	let prefixes = extendPrefixes(attributes, inherited);

	let elementPrefix = prefixOf(element.name);
	if (elementPrefix && !prefixes.has(elementPrefix)) {
		writer.error = new Error(
			`Missing namespace declaration for prefix "${elementPrefix}" on element "${element.name}".`,
		);
		return false;
	}

	let open = `<${element.name}`;
	for (let [name, value] of attributes) {
		if (!isValidName(name)) {
			writer.error = new Error(`Invalid attribute name "${name}".`);
			return false;
		}

		let prefix = prefixOf(name);
		if (prefix && !prefixes.has(prefix)) {
			writer.error = new Error(
				`Missing namespace declaration for prefix "${prefix}" on attribute "${name}".`,
			);
			return false;
		}

		open = `${open} ${name}="${escapeAttribute(value)}"`;
	}

	if (children.length === 0) {
		writer.out += `${open}/>`;
		return true;
	}

	writer.out += `${open}>`;
	for (let child of children) {
		if (typeof child === "string") {
			writer.out += escapeText(child);
			continue;
		}

		if (!isValidName(child.name)) {
			writer.error = new Error(`Invalid element name "${child.name}".`);
			return false;
		}

		if (!writeElement(writer, child, prefixes)) return false;
	}

	writer.out += `</${element.name}>`;
	return true;
}

/**
 * Collects the prefixes an element declares, so they cover the element itself
 * and everything nested inside it. An element declaring none shares its
 * parent's set, which nothing below it changes.
 */
function extendPrefixes(attributes: Array<[string, string]>, inherited: Set<string>): Set<string> {
	let prefixes = inherited;

	for (let [name] of attributes) {
		if (!name.startsWith("xmlns:")) continue;
		if (prefixes === inherited) prefixes = new Set(inherited);
		prefixes.add(name.slice("xmlns:".length));
	}

	return prefixes;
}

/**
 * Reads the namespace prefix off a qualified name. An unprefixed name belongs to
 * the default namespace, which every element already has in scope.
 */
function prefixOf(name: string): string | undefined {
	let separator = name.indexOf(":");
	if (separator === -1) return undefined;
	return name.slice(0, separator);
}

/**
 * Converts the declaration object into a stable XML declaration string.
 */
function stringifyDeclaration(declaration?: XML.Declaration): string | undefined {
	if (!declaration) return undefined;

	let attributes = [`version="${declaration.version ?? "1.0"}"`];
	if (declaration.encoding) attributes.push(`encoding="${declaration.encoding}"`);
	if (declaration.standalone) attributes.push(`standalone="${declaration.standalone}"`);

	return `<?xml ${attributes.join(" ")}?>`;
}
