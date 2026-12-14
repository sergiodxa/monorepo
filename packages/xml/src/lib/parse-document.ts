/**
 * Parses XML text into plain document data by scanning the source directly, so
 * the package runs anywhere JavaScript does, workerd included. Covers the subset
 * RSS and similar feeds use: one root, attributes, text, CDATA, prefixed names.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";

import type { XML } from "../index.js";

import { decodeText } from "./decode-entities.js";
import { isNameCode, matchName } from "./xml-names.js";

/**
 * One whitespace character opens the declaration's body and the rest stays in the
 * capture, so no two quantifiers compete for the same run and matching stays linear.
 */
const XML_DECLARATION_PATTERN = /^\s*<\?xml(\s[^?]*)\?>/i;

const DECLARATION_NAME_START_PATTERN = /[a-zA-Z_:]/;

const DECLARATION_NAME_PATTERN = /[\w:.-]/;

/** Line terminators end a declaration value unclosed, so its attribute is skipped. */
const LINE_TERMINATOR_PATTERN = /[\n\r\u2028\u2029]/;

/**
 * Literal tabs and line breaks inside an attribute value are collapsed to spaces
 * before references are resolved, so `&#10;` still survives as a line break.
 */
const ATTRIBUTE_WHITESPACE_PATTERN = /[\t\n\r]/g;

const WHITESPACE_PATTERN = /\s/;

const NON_WHITESPACE_PATTERN = /\S/;

/**
 * The state one parse threads through its readers: the source, where reading
 * continues, and the first failure, which ends the parse.
 */
interface Reader {
	source: string;
	index: number;
	error: Error | undefined;
}

/** Character codes the scanner dispatches on. */
const LESS_THAN = 60;
const GREATER_THAN = 62;
const SLASH = 47;
const EXCLAMATION = 33;
const QUESTION = 63;
const EQUALS = 61;
const DOUBLE_QUOTE = 34;
const SINGLE_QUOTE = 39;
const SPACE = 32;
const TAB = 9;
const CARRIAGE_RETURN = 13;
const LEFT_BRACKET = 91;
const RIGHT_BRACKET = 93;

/**
 * Parses XML into plain document data.
 *
 * @param source - Raw XML text to parse
 * @param whitespace - Whether whitespace-only character data reaches the tree
 * @returns A Result containing XML document data or an error
 */
export function parseDocument(
	source: string,
	whitespace: XML.Whitespace = "collapse",
): Result<XML.Document, Error> {
	let root = parseRoot(source, whitespace === "preserve");
	if (root.status === "failure") return root;

	return success({ declaration: parseDeclaration(source), root: root.data });
}

/**
 * Walks the source once, building the element tree on a stack of open elements.
 * Under `collapse` the tree holds elements and meaningful text alone, which is
 * what feed traversal wants; under `preserve` it holds the source's own spacing.
 */
function parseRoot(source: string, preserve: boolean): Result<XML.Element, Error> {
	let reader: Reader = { source, index: 0, error: undefined };
	let stack: XML.Element[] = [];
	let parent: XML.Element | undefined;
	let root: XML.Element | undefined;
	let length = source.length;

	while (reader.index < length) {
		let index = reader.index;

		if (source.charCodeAt(index) !== LESS_THAN) {
			let end = source.indexOf("<", index);
			let stop = end === -1 ? length : end;
			if (!preserve && isBlankRange(source, index, stop)) {
				reader.index = stop;
				continue;
			}

			let text = decodeText(source.slice(index, stop));
			if (typeof text !== "string") return failure(text);

			reader.index = stop;
			if (text.length === 0 || (!preserve && isBlank(text))) continue;
			if (parent) parent.children?.push(text);
			else if (!isBlank(text)) return failure(strayContent(root, text));
			continue;
		}

		let next = source.charCodeAt(index + 1);

		if (next === EXCLAMATION) {
			if (source.startsWith("<!--", index)) {
				if (!skipUntil(reader, "-->", "comment")) return failure(reader.error as Error);
			} else if (source.startsWith("<![CDATA[", index)) {
				let start = index + "<![CDATA[".length;
				let end = source.indexOf("]]>", start);
				if (end === -1) return failure(new Error("Unterminated CDATA section"));

				let content = source.slice(start, end);
				let kept = content.length > 0 && (preserve || !isBlank(content));
				if (kept) parent?.children?.push(content);
				reader.index = end + "]]>".length;
			} else if (!skipDoctype(reader)) return failure(reader.error as Error);
			continue;
		}

		if (next === QUESTION) {
			if (!skipUntil(reader, "?>", "processing instruction")) {
				return failure(reader.error as Error);
			}
			continue;
		}

		if (next === SLASH) {
			if (parent && closesByName(reader, parent.name)) {
				stack.pop();
				parent = stack.at(-1);
				continue;
			}

			let name = readClosingTag(reader);
			if (name === undefined) return failure(reader.error as Error);
			if (!parent) return failure(new Error(`Unexpected closing tag "${name}".`));
			if (parent.name !== name) {
				return failure(new Error(`Opening and ending tag mismatch: "${parent.name}" != "${name}"`));
			}

			stack.pop();
			parent = stack.at(-1);
			continue;
		}

		let element = readOpeningTag(reader);
		if (!element) return failure(reader.error as Error);

		if (parent) parent.children?.push(element);
		else if (root) return failure(new Error("Extra content at the end of the document"));
		else root = element;

		if (source.charCodeAt(reader.index - 2) !== SLASH) {
			stack.push(element);
			parent = element;
		}
	}

	if (stack.length > 0) {
		return failure(new Error(`unclosed xml tag(s): ${stack.map((open) => open.name).join(", ")}`));
	}

	if (!root) return failure(new Error("missing root element"));
	return success(root);
}

/**
 * Reports whether a run holds whitespace alone, the run `collapse` leaves out and
 * the only run allowed beside the root. Printable ASCII answers at once; anything
 * else is judged by `\s`, the same set `String.prototype.trim` removes.
 */
function isBlank(text: string): boolean {
	for (let index = 0; index < text.length; index++) {
		let code = text.charCodeAt(index);
		if (code === SPACE || (code >= TAB && code <= CARRIAGE_RETURN)) continue;
		if (code < 128) return false;
		return !NON_WHITESPACE_PATTERN.test(text.slice(index));
	}
	return true;
}

/**
 * Reports whether `source` holds whitespace alone from `start` up to `end`, so
 * indentation `collapse` drops is never copied out. A run holding a reference is
 * never blank here, which leaves `&#32;` to be judged once it is decoded.
 */
function isBlankRange(source: string, start: number, end: number): boolean {
	for (let index = start; index < end; index++) {
		let code = source.charCodeAt(index);
		if (code === SPACE || (code >= TAB && code <= CARRIAGE_RETURN)) continue;
		if (code < 128) return false;
		return isBlank(source.slice(index, end));
	}
	return true;
}

/**
 * Skips past a construct the tree leaves out, such as a comment or a processing
 * instruction, and names it when the source leaves it unterminated.
 */
function skipUntil(reader: Reader, terminator: string, label: string): boolean {
	let end = reader.source.indexOf(terminator, reader.index);
	if (end === -1) {
		reader.error = new Error(`Unterminated ${label}`);
		return false;
	}
	reader.index = end + terminator.length;
	return true;
}

/**
 * Skips a doctype declaration, tracking the internal subset so the declaration
 * ends at the `>` that closes it.
 */
function skipDoctype(reader: Reader): boolean {
	let { source } = reader;
	let depth = 0;

	for (let cursor = reader.index; cursor < source.length; cursor++) {
		let code = source.charCodeAt(cursor);
		if (code === LEFT_BRACKET) depth++;
		else if (code === RIGHT_BRACKET) depth--;
		else if (code === GREATER_THAN && depth <= 0) {
			reader.index = cursor + 1;
			return true;
		}
	}

	reader.error = new Error("Unterminated doctype declaration");
	return false;
}

/**
 * Reads the closing tag of the open element named `name` in place, without
 * copying its name out of the source. Anything else, a different or longer name
 * included, answers false and is left for `readClosingTag` to read and name.
 */
function closesByName(reader: Reader, name: string): boolean {
	let { source } = reader;
	let start = reader.index + "</".length;
	if (!source.startsWith(name, start)) return false;

	let after = start + name.length;
	let code = source.charCodeAt(after);
	if (code >= 128 || isNameCode(code)) return false;

	let cursor = skipWhitespace(source, after);
	if (source.charCodeAt(cursor) !== GREATER_THAN) return false;

	reader.index = cursor + 1;
	return true;
}

/**
 * Reads a closing tag and reports the name it closes.
 */
function readClosingTag(reader: Reader): string | undefined {
	let { source } = reader;
	let start = reader.index + "</".length;
	let name = matchName(source, start);
	if (!name) {
		reader.error = new Error("Expected an element name after `</`.");
		return undefined;
	}

	let cursor = skipWhitespace(source, start + name.length);
	if (source.charCodeAt(cursor) !== GREATER_THAN) {
		reader.error = new Error(`Unterminated closing tag "${name}".`);
		return undefined;
	}

	reader.index = cursor + 1;
	return name;
}

/**
 * Reads a start tag with its attributes into a new element, leaving the reader
 * after its `>`, so a self-closing tag is the one whose `>` follows a `/`.
 */
function readOpeningTag(reader: Reader): XML.Element | undefined {
	let { source } = reader;
	let name = matchName(source, reader.index + 1);
	if (!name) {
		reader.error = new Error("Expected an element name after `<`.");
		return undefined;
	}

	let attributes: Record<string, string> = {};
	let cursor = reader.index + 1 + name.length;

	while (cursor < source.length) {
		let afterWhitespace = skipWhitespace(source, cursor);
		let code = source.charCodeAt(afterWhitespace);

		if (code === SLASH && source.charCodeAt(afterWhitespace + 1) === GREATER_THAN) {
			reader.index = afterWhitespace + 2;
			return { name, attributes, children: [] };
		}

		if (code === GREATER_THAN) {
			reader.index = afterWhitespace + 1;
			return { name, attributes, children: [] };
		}

		if (afterWhitespace === cursor) {
			reader.error = new Error(`Expected whitespace between attributes of "${name}".`);
			return undefined;
		}

		cursor = readAttribute(reader, afterWhitespace, name, attributes);
		if (cursor === -1) return undefined;
	}

	reader.error = new Error(`Unterminated opening tag "${name}".`);
	return undefined;
}

/**
 * Reads one `name="value"` pair into `attributes`. The value keeps its quote
 * style out of the tree and arrives with whitespace normalized and references
 * resolved.
 *
 * @returns The offset after the closing quote, or -1 with the reader's error set
 */
function readAttribute(
	reader: Reader,
	index: number,
	elementName: string,
	attributes: Record<string, string>,
): number {
	let { source } = reader;
	let name = matchName(source, index);
	if (!name) {
		reader.error = new Error(`Expected an attribute name in "${elementName}".`);
		return -1;
	}

	let cursor = skipWhitespace(source, index + name.length);
	if (source.charCodeAt(cursor) !== EQUALS) {
		reader.error = new Error(`attribute "${name}" missed value!`);
		return -1;
	}

	cursor = skipWhitespace(source, cursor + 1);
	let quote = source.charCodeAt(cursor);
	let end = -1;
	if (quote === DOUBLE_QUOTE) end = source.indexOf('"', cursor + 1);
	else if (quote === SINGLE_QUOTE) end = source.indexOf("'", cursor + 1);
	if (end === -1) {
		reader.error = new Error(`attribute "${name}" missed quot(")!`);
		return -1;
	}

	let raw = source.slice(cursor + 1, end).replace(ATTRIBUTE_WHITESPACE_PATTERN, " ");
	let decoded = decodeText(raw);
	if (typeof decoded !== "string") {
		reader.error = decoded;
		return -1;
	}

	if (Object.hasOwn(attributes, name)) {
		reader.error = new Error(`Attribute ${name} redefined`);
		return -1;
	}

	setAttribute(attributes, name, decoded);
	return end + 1;
}

/**
 * Stores one attribute as an own property. Assigning `__proto__` would replace the
 * object's prototype and drop the attribute, so that one name is defined instead.
 */
function setAttribute(attributes: Record<string, string>, name: string, value: string): void {
	if (name === "__proto__") {
		Object.defineProperty(attributes, name, {
			value,
			enumerable: true,
			writable: true,
			configurable: true,
		});
	} else attributes[name] = value;
}

/**
 * Advances past any run of whitespace and reports where it ended. ASCII is
 * decided by code; anything past it by `\s`, so every Unicode space counts.
 */
function skipWhitespace(source: string, index: number): number {
	let cursor = index;
	while (cursor < source.length) {
		let code = source.charCodeAt(cursor);
		if (code === SPACE || (code >= TAB && code <= CARRIAGE_RETURN)) cursor++;
		else if (code >= 128 && WHITESPACE_PATTERN.test(source.charAt(cursor))) cursor++;
		else break;
	}
	return cursor;
}

/**
 * Names the failure for text found outside the root, which reads differently
 * depending on whether the root has already been opened.
 */
function strayContent(root: XML.Element | undefined, text: string): Error {
	if (root) return new Error("Extra content at the end of the document");
	return new Error(`Unexpected content outside root element: '${text}'`);
}

/**
 * Extracts the XML declaration, which sits ahead of the tree and so is read
 * straight from the source.
 */
function parseDeclaration(source: string): XML.Declaration | undefined {
	let match = source.match(XML_DECLARATION_PATTERN);
	if (!match?.[1]) return undefined;

	let declaration: XML.Declaration = {};

	for (let [name, value] of readDeclarationAttributes(match[1])) {
		if (name === "version") declaration.version = value;
		if (name === "encoding") declaration.encoding = value;
		if (name === "standalone" && (value === "yes" || value === "no")) {
			declaration.standalone = value;
		}
	}

	if (!declaration.version && !declaration.encoding && !declaration.standalone) {
		return undefined;
	}

	return declaration;
}

/**
 * Reads each `name="value"` pair from a declaration body in order, skipping any
 * text that does not form one. Every character is visited a bounded number of
 * times, so a hostile body costs time linear in its length.
 *
 * @param body - The text between `<?xml` and `?>`
 * @returns The name and unquoted value of each pair
 */
function readDeclarationAttributes(body: string): Array<[string, string]> {
	let attributes: Array<[string, string]> = [];
	let cursor = 0;

	while (cursor < body.length) {
		if (!DECLARATION_NAME_START_PATTERN.test(body[cursor] ?? "")) {
			cursor++;
			continue;
		}

		let nameEnd = cursor + 1;
		while (nameEnd < body.length && DECLARATION_NAME_PATTERN.test(body[nameEnd] ?? "")) nameEnd++;

		let equals = skipWhitespace(body, nameEnd);
		if (body[equals] !== "=") {
			cursor = nameEnd;
			continue;
		}

		let open = skipWhitespace(body, equals + 1);
		let quote = body[open];
		if (quote !== '"' && quote !== "'") {
			cursor = open;
			continue;
		}

		let close = body.indexOf(quote, open + 1);
		let value = close === -1 ? "" : body.slice(open + 1, close);
		if (close === -1 || LINE_TERMINATOR_PATTERN.test(value)) {
			cursor = open + 1;
			continue;
		}

		attributes.push([body.slice(cursor, nameEnd), value]);
		cursor = close + 1;
	}

	return attributes;
}
