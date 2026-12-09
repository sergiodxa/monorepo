/**
 * Checks a template against what it will run with: filters it calls, partials it renders,
 * custom tags it uses and the literal attributes of its components. Every problem comes
 * back with its position, so a template is validated once, when someone saves it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { StandardSchemaV1 } from "@standard-schema/spec";

import type { Liquid } from "../index.js";
import type { LiquidProblemCode, LiquidProblemDetails } from "../lib/errors.js";

import { problemMessage } from "../lib/errors.js";
import { STANDARD_FILTERS } from "../lib/filters.js";
import { walkNode } from "../lib/walk.js";
import { decodeEntities, issueAttribute, issuePath } from "../remix/attributes.js";

/** Stands in for every character Liquid writes, so scanning the text sees where it goes. */
const LIQUID = "\0";

/** An element name at the start of an opening tag. */
const TAG_NAME = /<([A-Za-z][^\s/>\0]*)/y;

/** Elements whose content is text, so a tag-like run inside them is no element. */
const RAW_TEXT_ELEMENTS = new Set(["script", "style", "textarea", "title"]);

/** A component's attribute schema, the shape `toRemix` registers components with. */
export interface CheckComponent {
	attributes?: StandardSchemaV1;
}

/** What a template will be evaluated with. */
export interface CheckOptions {
	/** Filters added to the standard set, as passed to `Liquid.evaluate`. */
	filters?: Record<string, Liquid.Filter>;
	/** Names of the partials that will be passed; absent skips the partial check. */
	partials?: string[];
	/**
	 * Custom tags with handlers, as names or as the handlers by name `Liquid.evaluate` takes;
	 * absent skips the tag check.
	 */
	tags?: string[] | Record<string, Liquid.TagHandler>;
	/**
	 * Components by element name, whose schemas validate the attributes written as
	 * literal text. Missing attributes are reported only when no attribute holds Liquid.
	 */
	components?: Record<string, CheckComponent>;
}

/**
 * One thing the template uses that its evaluation will not have. `code` and `details` are
 * stable, for an app to translate; `message` is the English text built from them.
 */
export type Problem = {
	[C in LiquidProblemCode]: {
		code: C;
		details: LiquidProblemDetails[C];
		message: string;
		position: Liquid.Position;
	};
}[LiquidProblemCode];

/**
 * Builds a problem, its English message included.
 *
 * @param code - What is wrong
 * @param details - The values the message names
 * @param position - Where in the template
 */
function problem<C extends LiquidProblemCode>(
	code: C,
	details: LiquidProblemDetails[C],
	position: Liquid.Position,
): Problem {
	return { code, details, message: problemMessage(code, details), position } as Problem;
}

/**
 * Lists every problem in a template.
 *
 * @param template - A parsed template
 * @param options - The filters, partials, tags and components it will run with
 * @returns The problems, empty when the template is sound
 * @example check(template, { partials: ["card"], filters: shopify.filters })
 */
export function check(template: Liquid.Template, options: CheckOptions = {}): Problem[] {
	let problems: Problem[] = [];
	let filters = new Set([...Object.keys(STANDARD_FILTERS), ...Object.keys(options.filters ?? {})]);
	let partials = options.partials ? new Set(options.partials) : null;
	let tags = tagNames(options.tags);

	/** Reports each filter in a chain the evaluation will not define. */
	function filtersOf(value: Liquid.Filtered, position: Liquid.Position): void {
		for (let call of value.filters) {
			if (!filters.has(call.name))
				problems.push(problem("unknown-filter", { name: call.name }, position));
		}
	}

	walkNode(template, {
		output(node) {
			filtersOf(node.value, node.position);
		},
		assign(node) {
			filtersOf(node.value, node.position);
		},
		render(node) {
			if (partials && !partials.has(node.name)) {
				problems.push(problem("unknown-partial", { name: node.name }, node.position));
			}
		},
		include(node) {
			let { name } = node;
			if (partials && name.type === "literal" && !partials.has(String(name.value))) {
				problems.push(problem("unknown-partial", { name: String(name.value) }, node.position));
			}
		},
		tag(node) {
			if (tags && !tags.has(node.name)) {
				problems.push(problem("unknown-tag", { name: node.name }, node.position));
			}
		},
	});

	if (options.components) problems.push(...checkComponents(template, options.components));

	return problems.sort((a, b) => a.position.start.offset - b.position.start.offset);
}

/** The tag names a check accepts, or null to accept every tag. */
function tagNames(tags: CheckOptions["tags"]): Set<string> | null {
	if (!tags) return null;
	return new Set(Array.isArray(tags) ? tags : Object.keys(tags));
}

/** Literal template text, written at its offset in the source. */
interface TextPiece {
	start: number;
	end: number;
	node: Liquid.Text;
}

/** An opening tag read from the masked source. */
interface OpeningTag {
	/** Attributes whose names and values are literal text, decoded. */
	attributes: Record<string, string | true>;
	/** Whether Liquid writes any part of the attribute list. */
	partial: boolean;
	/** Offset just past the closing `>`. */
	end: number;
}

/**
 * Validates every registered element's literal attributes. An attribute holding Liquid
 * has a value only at evaluate time, so it is skipped, and a schema issue about an
 * attribute the tag never wrote counts only when the whole attribute list is literal.
 */
function checkComponents(
	template: Liquid.Template,
	components: Record<string, CheckComponent>,
): Problem[] {
	let problems: Problem[] = [];
	let pieces = textPieces(template);
	let masked = maskedSource(pieces);
	let index = masked.indexOf("<");
	while (index !== -1) {
		let next = scanAt(masked, index, pieces, components, problems);
		index = masked.indexOf("<", next);
	}
	return problems;
}

/**
 * Reads what starts at a `<` and validates it when it opens a registered element.
 *
 * @returns The offset to continue scanning from
 */
function scanAt(
	masked: string,
	index: number,
	pieces: TextPiece[],
	components: Record<string, CheckComponent>,
	problems: Problem[],
): number {
	if (masked.startsWith("<!--", index)) {
		let close = masked.indexOf("-->", index + 4);
		return close === -1 ? masked.length : close + 3;
	}
	TAG_NAME.lastIndex = index;
	let match = TAG_NAME.exec(masked);
	if (!match || masked[TAG_NAME.lastIndex] === LIQUID) return index + 1;
	let name = match[1]!.toLowerCase();
	let tag = readTag(masked, TAG_NAME.lastIndex);
	if (!tag) return index + 1;
	if (RAW_TEXT_ELEMENTS.has(name)) {
		let close = masked.toLowerCase().indexOf(`</${name}`, tag.end);
		return close === -1 ? masked.length : close;
	}
	let schema = Object.hasOwn(components, name) ? components[name]!.attributes : undefined;
	if (!schema) return tag.end;
	let position = { start: pointAt(pieces, index), end: pointAt(pieces, tag.end) };
	problems.push(...attributeProblems(name, schema, tag, position));
	return tag.end;
}

/** What a schema says about a tag's literal attributes, one problem per issue that counts. */
function attributeProblems(
	element: string,
	schema: StandardSchemaV1,
	tag: OpeningTag,
	position: Liquid.Position,
): Problem[] {
	let result = schema["~standard"].validate(tag.attributes);
	if (result instanceof Promise) return [problem("async-attribute-schema", { element }, position)];
	let found: Problem[] = [];
	for (let issue of result.issues ?? []) {
		let attribute = issueAttribute(issue);
		if (tag.partial && (attribute === undefined || !Object.hasOwn(tag.attributes, attribute)))
			continue;
		let details = { element, path: issuePath(issue), issue: issue.message };
		found.push(problem("invalid-attributes", details, position));
	}
	return found;
}

/** Reads an opening tag's attributes from just after its name; null when it never closes. */
function readTag(masked: string, from: number): OpeningTag | null {
	let attributes: Record<string, string | true> = {};
	let partial = false;
	let index = from;
	while (index < masked.length) {
		let char = masked[index]!;
		if (char === ">") return { attributes, partial, end: index + 1 };
		if (isSpace(char) || char === "/") {
			index++;
			continue;
		}
		if (char === LIQUID) {
			partial = true;
			index++;
			continue;
		}
		let start = index;
		while (index < masked.length && !isNameEnd(masked[index]!)) index++;
		let name = masked.slice(start, index);
		if (masked[index] === LIQUID) {
			partial = true;
			while (index < masked.length && !isSpace(masked[index]!) && masked[index] !== ">") index++;
			continue;
		}
		let value = readValue(masked, index);
		if (!value) return null;
		index = value.end;
		if (value.text === null) attributes[name] = true;
		else if (value.text.includes(LIQUID)) {
			partial = true;
			delete attributes[name];
		} else attributes[name] = decodeEntities(value.text);
	}
	return null;
}

/**
 * Reads `= value` after an attribute name: `text` is null for a bare attribute, and the
 * whole result is null for a quoted value that never closes.
 */
function readValue(masked: string, from: number): { text: string | null; end: number } | null {
	let index = from;
	while (index < masked.length && isSpace(masked[index]!)) index++;
	if (masked[index] !== "=") return { text: null, end: from };
	index++;
	while (index < masked.length && isSpace(masked[index]!)) index++;
	let quote = masked[index];
	if (quote === '"' || quote === "'") {
		let close = masked.indexOf(quote, index + 1);
		if (close === -1) return null;
		return { text: masked.slice(index + 1, close), end: close + 1 };
	}
	let start = index;
	while (index < masked.length && !isSpace(masked[index]!) && masked[index] !== ">") index++;
	return { text: masked.slice(start, index), end: index };
}

/** Whether a character ends an attribute name. */
function isNameEnd(char: string): boolean {
	return isSpace(char) || char === "=" || char === "/" || char === ">" || char === LIQUID;
}

/** Whether a character is HTML whitespace. */
function isSpace(char: string): boolean {
	return char === " " || char === "\n" || char === "\t" || char === "\r" || char === "\f";
}

/** Every text node of the template, in source order, with the raw body of `raw` among them. */
function textPieces(template: Liquid.Template): TextPiece[] {
	let pieces: TextPiece[] = [];
	walkNode(template, {
		text(node) {
			pieces.push({ start: node.position.start.offset, end: node.position.end.offset, node });
		},
	});
	return pieces.sort((a, b) => a.start - b.start);
}

/** The source with each text node in place and every character Liquid owns as {@link LIQUID}. */
function maskedSource(pieces: TextPiece[]): string {
	let masked = "";
	for (let piece of pieces) {
		if (piece.start > masked.length) masked += LIQUID.repeat(piece.start - masked.length);
		masked += piece.node.value;
	}
	return masked;
}

/** The line and column of an offset that falls inside, or at the end of, a text node. */
function pointAt(pieces: TextPiece[], offset: number): Liquid.Point {
	let piece = pieces.find((each) => offset >= each.start && offset <= each.end) ?? pieces[0]!;
	let before = piece.node.value.slice(0, offset - piece.start).split("\n");
	let { line, column } = piece.node.position.start;
	if (before.length === 1) return { line, column: column + before[0]!.length, offset };
	return { line: line + before.length - 1, column: before.at(-1)!.length + 1, offset };
}
