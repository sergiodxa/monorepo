/**
 * A `@remix-run/data-schema` schema of the whole document tree, so a server can take a
 * document posted as JSON, refuse a malformed one, and stringify or render what passes.
 * Positions are optional on input and come out as zero positions, since an editor drops them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Schema } from "@remix-run/data-schema";

import * as s from "@remix-run/data-schema";
import { lazy } from "@remix-run/data-schema/lazy";

import type { Markdown } from "../index.js";

import { elementShape } from "../lib/elements.js";

/** A zero point, the start of a document no source was read for. */
function zeroPosition(): Markdown.Position {
	return { start: { line: 1, column: 1, offset: 0 }, end: { line: 1, column: 1, offset: 0 } };
}

/** A line, column and offset in the source a node was read from. */
const POINT = s.object({
	line: s.number(),
	column: s.number(),
	offset: s.number(),
});

/** A node's position, filled with a zero position when the posted node has none. */
const POSITION: Schema<unknown, Markdown.Position> = s.defaulted(
	s.object({ start: POINT, end: POINT }),
	zeroPosition,
);

/** A `{{name}}` reference, as it stands in text and in attribute values. */
const VARIABLE: Schema<unknown, Markdown.Variable> = s.object({
	type: s.literal("variable"),
	name: s.string(),
	position: POSITION,
});

/** An attribute value: scalars, variables, and arrays or objects of attribute values. */
const ATTRIBUTE_VALUE: Schema<unknown, Markdown.AttributeValue> = lazy(() =>
	s.union([
		s.string(),
		s.number(),
		s.boolean(),
		s.null_(),
		VARIABLE,
		s.array(ATTRIBUTE_VALUE),
		s.record(s.string(), ATTRIBUTE_VALUE),
	]),
);

/** A node's attributes, empty when the posted node leaves them out. */
const ATTRIBUTES: Schema<unknown, Markdown.Attributes> = s.defaulted(
	s.record(s.string(), ATTRIBUTE_VALUE),
	() => ({}),
);

/** An HTML element name the allowlist accepts, so a posted tree names only elements a renderer draws. */
const ELEMENT_NAME = s
	.string()
	.refine((name) => elementShape(name) !== undefined, "Unknown element") as Schema<
	unknown,
	Markdown.HtmlElement
>;

/** Any inline node. */
const INLINE: Schema<unknown, Markdown.Inline> = lazy(() => INLINE_VARIANTS);

/** Any block node. */
const BLOCK: Schema<unknown, Markdown.Block> = lazy(() => BLOCK_VARIANTS);

/** Children that are all blocks or all inline nodes, as an element's or a tag's are. */
const MIXED_CHILDREN: Schema<unknown, Markdown.Block[] | Markdown.Inline[]> = s.union([
	s.array(BLOCK),
	s.array(INLINE),
]);

/** A comment, which stands among blocks and inside text alike. */
const COMMENT: Schema<unknown, Markdown.Comment> = s.object({
	type: s.literal("comment"),
	value: s.string(),
	position: POSITION,
});

/** An allowlisted HTML element, block or inline. */
const ELEMENT: Schema<unknown, Markdown.Element> = s.object({
	type: s.literal("element"),
	name: ELEMENT_NAME,
	attributes: ATTRIBUTES,
	children: MIXED_CHILDREN,
	position: POSITION,
});

/** A registered tag or island, block or inline. */
const TAG: Schema<unknown, Markdown.Tag> = s.object({
	type: s.literal("tag"),
	name: s.string(),
	attributes: ATTRIBUTES,
	children: MIXED_CHILDREN,
	display: s.optional(s.enum_(["block", "inline"])),
	position: POSITION,
});

/** A node that only wraps inline children. */
function wrapper<Type extends "emphasis" | "strong" | "strikethrough">(type: Type) {
	return s.object({ type: s.literal(type), children: s.array(INLINE), position: POSITION });
}

/** A node that holds a string value and nothing else. */
function leaf<Type extends "text" | "inlineCode" | "inlineHtml">(type: Type) {
	return s.object({ type: s.literal(type), value: s.string(), position: POSITION });
}

/**
 * Every inline node by its `type`. A cross-reference keeps the fields its syntax read, so its
 * unknown keys pass through.
 */
const INLINE_VARIANTS: Schema<unknown, Markdown.Inline> = s.variant("type", {
	text: leaf("text"),
	emphasis: wrapper("emphasis"),
	strong: wrapper("strong"),
	strikethrough: wrapper("strikethrough"),
	inlineCode: leaf("inlineCode"),
	link: s.object({
		type: s.literal("link"),
		href: s.string(),
		title: s.optional(s.string()),
		attributes: s.optional(s.record(s.string(), ATTRIBUTE_VALUE)),
		children: s.array(INLINE),
		position: POSITION,
	}),
	image: s.object({
		type: s.literal("image"),
		src: s.string(),
		title: s.optional(s.string()),
		attributes: s.optional(s.record(s.string(), ATTRIBUTE_VALUE)),
		children: s.array(INLINE),
		position: POSITION,
	}),
	softBreak: s.object({ type: s.literal("softBreak"), position: POSITION }),
	hardBreak: s.object({ type: s.literal("hardBreak"), position: POSITION }),
	inlineHtml: leaf("inlineHtml"),
	footnoteReference: s.object({
		type: s.literal("footnoteReference"),
		identifier: s.string(),
		position: POSITION,
	}),
	variable: VARIABLE,
	crossReference: s.object(
		{
			type: s.literal("crossReference"),
			source: s.string(),
			kind: s.string(),
			written: s.string(),
			fields: s.record(s.string(), s.union([s.string(), s.number()])),
			position: POSITION,
		},
		{ unknownKeys: "passthrough" },
	),
	comment: COMMENT,
	element: ELEMENT,
	tag: TAG,
}) as Schema<unknown, Markdown.Inline>;

/** A block holding inline children. */
function textblock<Type extends "paragraph" | "tableCell">(type: Type) {
	return s.object({
		type: s.literal(type),
		attributes: ATTRIBUTES,
		children: s.array(INLINE),
		position: POSITION,
	});
}

/** A list item; a `checked` boolean makes it a task. */
const LIST_ITEM = s.object({
	type: s.literal("listItem"),
	checked: s.optional(s.boolean()),
	attributes: ATTRIBUTES,
	children: s.array(BLOCK),
	position: POSITION,
});

/** A table row, the header row flagged. */
const TABLE_ROW = s.object({
	type: s.literal("tableRow"),
	header: s.boolean(),
	attributes: ATTRIBUTES,
	children: s.array(textblock("tableCell")),
	position: POSITION,
});

/** Every block node by its `type`. */
const BLOCK_VARIANTS: Schema<unknown, Markdown.Block> = s.variant("type", {
	heading: s.object({
		type: s.literal("heading"),
		level: s.enum_([1, 2, 3, 4, 5, 6]),
		attributes: ATTRIBUTES,
		children: s.array(INLINE),
		position: POSITION,
	}),
	paragraph: textblock("paragraph"),
	code: s.object({
		type: s.literal("code"),
		language: s.optional(s.string()),
		content: s.string(),
		attributes: ATTRIBUTES,
		position: POSITION,
	}),
	list: s.object({
		type: s.literal("list"),
		ordered: s.boolean(),
		start: s.optional(s.number()),
		tight: s.boolean(),
		attributes: ATTRIBUTES,
		children: s.array(LIST_ITEM),
		position: POSITION,
	}),
	listItem: LIST_ITEM,
	blockquote: s.object({
		type: s.literal("blockquote"),
		attributes: ATTRIBUTES,
		children: s.array(BLOCK),
		position: POSITION,
	}),
	alert: s.object({
		type: s.literal("alert"),
		kind: s.enum_(["note", "tip", "important", "warning", "caution"]),
		attributes: ATTRIBUTES,
		children: s.array(BLOCK),
		position: POSITION,
	}),
	table: s.object({
		type: s.literal("table"),
		align: s.array(s.enum_(["left", "center", "right", null])),
		attributes: ATTRIBUTES,
		children: s.array(TABLE_ROW),
		position: POSITION,
	}),
	tableRow: TABLE_ROW,
	tableCell: textblock("tableCell"),
	thematicBreak: s.object({
		type: s.literal("thematicBreak"),
		attributes: ATTRIBUTES,
		position: POSITION,
	}),
	html: s.object({
		type: s.literal("html"),
		value: s.string(),
		attributes: ATTRIBUTES,
		position: POSITION,
	}),
	footnoteDefinition: s.object({
		type: s.literal("footnoteDefinition"),
		identifier: s.string(),
		attributes: ATTRIBUTES,
		children: s.array(BLOCK),
		position: POSITION,
	}),
	comment: COMMENT,
	element: ELEMENT,
	tag: TAG,
}) as Schema<unknown, Markdown.Block>;

/**
 * A whole document. Unknown keys are dropped, a missing position or `attributes` is filled
 * in, and the output is a `Markdown.Document` ready for `Markdown.stringify` or a renderer.
 *
 * @example let document = s.parse(documentSchema, JSON.parse(form.get("body")))
 */
export const documentSchema: Schema<unknown, Markdown.Document> = s.object({
	type: s.literal("document"),
	children: s.array(BLOCK),
	position: POSITION,
});

/** A single block node, for a server that takes blocks one at a time. */
export const blockSchema: Schema<unknown, Markdown.Block> = BLOCK;

/** A single inline node. */
export const inlineSchema: Schema<unknown, Markdown.Inline> = INLINE;
