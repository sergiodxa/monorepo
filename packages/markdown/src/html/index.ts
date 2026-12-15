/**
 * Renders a parsed document as static HTML, for a feed item, an email body, or
 * any response that carries markup rather than a component tree. Elements are
 * plain and semantic, and `md-` classes mark what HTML has no element for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Markdown } from "../index.js";
import type { CodeLine, CodeToken } from "../lib/painted-code.js";

import { elementShape, holdsBlocks, isSafeAttributeValue } from "../lib/elements.js";
import { codeLines, codeTokens } from "../lib/painted-code.js";
import { attributeText } from "../lib/stringify/attributes.js";

/** Builds the markup for one registered tag, given its children already rendered. */
export type HTMLTagRenderer = (tag: {
	name: string;
	attributes: Markdown.Attributes;
	children: string;
}) => string;

/** The serialization the markup follows: HTML, or XHTML an XML parser reads. */
export type HTMLSyntax = "html" | "xhtml";

/** Options for {@link toHTML}. */
export interface HTMLOptions {
	/** Keyed by tag name; a tag with no renderer contributes its children alone. */
	tags?: Record<string, HTMLTagRenderer>;
	/**
	 * `xhtml` self-closes every void element and gives every boolean attribute
	 * its name as the value, so an EPUB reader or any other XML consumer parses
	 * the output. Markup a tag renderer returns is written as the renderer built it.
	 *
	 * @default "html"
	 */
	syntax?: HTMLSyntax;
}

/** One attribute of an element, `true` standing for the bare form a boolean takes. */
interface HTMLAttribute {
	name: string;
	value: string | true;
}

/**
 * Travels with the recursion so a footnote reference draws the number its
 * definition holds in the trailing list, which is a fact only the root knows.
 */
interface Context {
	options: HTMLOptions;
	syntax: HTMLSyntax;
	footnotes: ReadonlyMap<string, number>;
	definitions: readonly Markdown.FootnoteDefinition[];
}

/**
 * @param node - Any node, so a caller can render a fragment of a document
 * @param options - Markup for the tags the document uses
 * @returns HTML for that subtree, with no wrapper element of its own
 * @example toHTML(document)
 */
export function toHTML(node: Markdown.Node, options: HTMLOptions = {}): string {
	let syntax = options.syntax ?? "html";
	let definitions = node.type === "document" ? collectFootnotes(node, []) : [];
	return renderNode(node, {
		options,
		syntax,
		footnotes: numberFootnotes(definitions),
		definitions,
	});
}

/**
 * The recursion every other helper goes through, so one place decides what each
 * node type becomes and a fragment renders exactly as it would in place.
 */
function renderNode(node: Markdown.Node, context: Context): string {
	switch (node.type) {
		case "document": {
			return joinBlocks([renderBlocks(node.children, context), renderFootnotes(context)]);
		}

		case "heading": {
			let attributes = elementAttributes(node.attributes, context);
			return `<h${node.level}${attributes}>${renderInline(node.children, context)}</h${node.level}>`;
		}

		case "paragraph":
			return `<p${elementAttributes(node.attributes, context)}>${renderInline(node.children, context)}</p>`;

		case "code":
			return renderCode(node, context);

		case "list":
			return renderList(node, context);

		case "listItem":
			return renderListItem(node, context);

		case "blockquote":
			return `<blockquote${elementAttributes(node.attributes, context)}>${renderBlocks(node.children, context)}</blockquote>`;

		case "alert": {
			let attributes = elementAttributes(
				node.attributes,
				context,
				["md-alert", `md-alert-${node.kind}`],
				[{ name: "data-kind", value: node.kind }],
			);
			return `<aside${attributes}>${renderBlocks(node.children, context)}</aside>`;
		}

		case "table":
			return renderTable(node, context);

		case "tableRow":
			return renderRow(node, [], context);

		case "tableCell":
			return renderCell(node, false, null, context);

		case "thematicBreak":
			return `<hr${elementAttributes(node.attributes, context)} />`;

		case "html":
		case "inlineHtml":
			return escapeText(node.value);

		case "footnoteDefinition":
		case "comment":
			return "";

		case "tag":
			return renderTag(node, context);

		case "element":
			return renderElement(node, context);

		case "text":
			return escapeText(node.value);

		case "emphasis":
			return `<em>${renderInline(node.children, context)}</em>`;

		case "strong":
			return `<strong>${renderInline(node.children, context)}</strong>`;

		case "strikethrough":
			return `<del>${renderInline(node.children, context)}</del>`;

		case "inlineCode":
			return `<code>${escapeText(node.value)}</code>`;

		case "link": {
			let attributes = renderAttributes(
				[
					...urlAttribute("href", node.href),
					...titleAttribute(node.title),
					...verbatimAttributes(node.attributes, LINK_FIELDS),
				],
				context,
			);
			return `<a${attributes}>${renderInline(node.children, context)}</a>`;
		}

		case "image": {
			let attributes = renderAttributes(
				[
					...urlAttribute("src", node.src),
					{ name: "alt", value: plainText(node.children) },
					...titleAttribute(node.title),
					...verbatimAttributes(node.attributes, IMAGE_FIELDS),
				],
				context,
			);
			return `<img${attributes} />`;
		}

		case "softBreak":
			return "\n";

		case "hardBreak":
			return "<br />";

		case "footnoteReference":
			return renderFootnoteReference(node, context);

		case "variable":
			return `<span class="md-variable">{% $${escapeText(node.name)} %}</span>`;

		case "crossReference":
			return escapeText(node.written);
	}
}

/** Blocks read as their own lines, which is what makes a response body legible. */
function renderBlocks(nodes: readonly Markdown.Node[], context: Context): string {
	let html = "";
	for (let child of nodes) {
		let part = renderNode(child, context);
		if (part.length > 0) html = html.length > 0 ? `${html}\n${part}` : part;
	}
	return html;
}

/** A sentence closes back up over its parts, so an inline run carries no separator. */
function renderInline(nodes: readonly Markdown.Node[], context: Context): string {
	let html = "";
	for (let child of nodes) html += renderNode(child, context);
	return html;
}

/** A node that renders to nothing leaves no blank line behind it. */
function joinBlocks(parts: readonly string[]): string {
	return parts.filter((part) => part.length > 0).join("\n");
}

/** A node's children, or nothing for the leaves that hold a value instead. */
function childrenOf(node: Markdown.Node): readonly Markdown.Node[] {
	if ("children" in node) return node.children;
	return [];
}

/** The characters text escapes, so text holding none of them leaves as it came. */
const ESCAPED_TEXT = /[&<>]/;

/**
 * Text lands in a document where `&` and the angle brackets mean markup, so all
 * three leave as entities and a stray `<div>` shows as the author wrote it.
 */
function escapeText(value: string): string {
	if (!ESCAPED_TEXT.test(value)) return value;
	return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

/** An attribute value sits inside quotes, which is one more character to spend. */
function escapeAttribute(value: string): string {
	return escapeText(value).replaceAll('"', "&quot;");
}

/**
 * Writes a list in order. A boolean is simply present: bare in HTML, and in XHTML
 * repeating its name as the value, since XML requires every attribute to carry one.
 */
function renderAttributes(list: readonly HTMLAttribute[], context: Context): string {
	return list
		.map((attribute) => {
			if (attribute.value === true) {
				if (context.syntax === "xhtml") return ` ${attribute.name}="${attribute.name}"`;
				return ` ${attribute.name}`;
			}
			return ` ${attribute.name}="${escapeAttribute(attribute.value)}"`;
		})
		.join("");
}

/**
 * Carries an annotation into the markup: `id` names the element, `class` joins
 * whatever the element already answers to, and every other key becomes a `data-`
 * attribute a stylesheet or a script can select on.
 */
function elementAttributes(
	attributes: Markdown.Attributes,
	context: Context,
	classes: readonly string[] = [],
	extra: readonly HTMLAttribute[] = [],
): string {
	if (classes.length === 0 && extra.length === 0 && isEmpty(attributes)) return "";
	let list: HTMLAttribute[] = [];
	let names = [...classes];

	if (typeof attributes.class === "string" && attributes.class.length > 0) {
		names.push(attributes.class);
	}
	if (names.length > 0) list.push({ name: "class", value: names.join(" ") });

	if (typeof attributes.id === "string" || typeof attributes.id === "number") {
		list.push({ name: "id", value: String(attributes.id) });
	}

	list.push(...extra);

	for (let [key, value] of Object.entries(attributes)) {
		if (key === "class" || key === "id") continue;
		if (value === false || value === null) continue;
		if (value === true) {
			list.push({ name: `data-${kebabCase(key)}`, value: true });
			continue;
		}
		list.push({ name: `data-${kebabCase(key)}`, value: attributeText(value) });
	}

	return renderAttributes(list, context);
}

/** Most elements carry no annotation, and those write no attributes at all. */
function isEmpty(attributes: Markdown.Attributes): boolean {
	for (let key in attributes) if (Object.hasOwn(attributes, key)) return false;
	return true;
}

/** An annotation writes the key an author types, and a `data-` attribute spells it in dashes. */
function kebabCase(key: string): string {
	return key
		.replaceAll(/([a-z0-9])([A-Z])/g, "$1-$2")
		.replaceAll(/[\s_]+/g, "-")
		.toLowerCase();
}

/**
 * A link's or image's own URL, held to the rule an allowlisted element's URL
 * attributes follow: written when it is relative or names a safe scheme, and
 * left off otherwise, so `[x](javascript:…)` renders as an `<a>` with no `href`.
 */
function urlAttribute(name: string, url: string): HTMLAttribute[] {
	return isSafeAttributeValue(name, url) ? [{ name, value: url }] : [];
}

/** A title is optional on both the nodes that carry one, and empty means absent. */
function titleAttribute(title: string | undefined): HTMLAttribute[] {
	if (title === undefined) return [];
	return [{ name: "title", value: title }];
}

/**
 * The class a stylesheet keys on is the language alone, while the node holds the
 * whole info string the fence was opened with.
 */
function languageClass(language: string | undefined): string | undefined {
	if (language === undefined) return undefined;
	let first = language.trim().split(/\s+/u)[0];
	if (first === undefined || first.length === 0) return undefined;
	return first;
}

/**
 * Draws a fence, keeping every character between `<pre>` and `</pre>` part of
 * the source, since whitespace there is content rather than formatting.
 */
function renderCode(node: Markdown.Code, context: Context): string {
	let language = languageClass(node.language);
	let classes = language ? ["md-code", `language-${language}`] : ["md-code"];
	let attributes = elementAttributes(node.attributes, context, classes);
	let inner = language ? ` class="language-${escapeAttribute(language)}"` : "";
	return `<pre${attributes}>${renderCodeHeader(node)}<code${inner}>${renderCodeBody(node)}</code></pre>`;
}

/**
 * The title and file path a fence's annotation wrote, drawn as a header above the
 * source the way the Remix renderer draws one; a fence with neither draws nothing.
 */
function renderCodeHeader(node: Markdown.Code): string {
	let { title, path } = node.attributes;
	let parts = "";
	if (typeof title === "string" && title !== "") {
		parts += `<span class="md-code-title">${escapeText(title)}</span>`;
	}
	if (typeof path === "string" && path !== "") {
		parts += `<span class="md-code-path">${escapeText(path)}</span>`;
	}
	if (parts === "") return "";
	return `<header class="md-code-header">${parts}</header>`;
}

/**
 * Painted runs become the spans a token stylesheet colours; unpainted source stays text.
 * A block painted line by line draws one `md-code-line` span per line, joined by the
 * newlines the source had, so copying the block still copies its lines.
 */
function renderCodeBody(node: Markdown.Code): string {
	let lines = codeLines(node);
	if (lines.length > 0) return `${lines.map(renderCodeLine).join("\n")}\n`;

	let tokens = codeTokens(node);
	if (tokens.length === 0) return escapeText(node.content);
	return renderTokens(tokens);
}

/** One painted line, its number, highlight and diff mark as data attributes a stylesheet reads. */
function renderCodeLine(line: CodeLine): string {
	let attributes = "";
	if (line.number !== undefined) attributes += ` data-line="${line.number}"`;
	if (line.highlighted === true) attributes += " data-highlighted";
	if (line.diff !== undefined) attributes += ` data-diff="${line.diff}"`;
	return `<span class="md-code-line"${attributes}>${renderTokens(line.tokens)}</span>`;
}

/** The runs as escaped text and `token` spans. */
function renderTokens(tokens: readonly CodeToken[]): string {
	return tokens
		.map((token) => {
			if (token.type === "plain") return escapeText(token.value);
			return `<span class="token ${escapeAttribute(token.type)}">${escapeText(token.value)}</span>`;
		})
		.join("");
}

/** The counter a reader sees belongs to the ordered list, and `start` is where the source put it. */
function renderList(node: Markdown.List, context: Context): string {
	let items = renderBlocks(node.children, context);

	if (node.ordered) {
		let start: HTMLAttribute[] =
			typeof node.start === "number" ? [{ name: "start", value: String(node.start) }] : [];
		return `<ol${elementAttributes(node.attributes, context, [], start)}>${items}</ol>`;
	}

	return `<ul${elementAttributes(node.attributes, context)}>${items}</ul>`;
}

/** A task item states its state in a control a reader recognizes and cannot change. */
function renderListItem(node: Markdown.ListItem, context: Context): string {
	let children = renderBlocks(node.children, context);

	if (typeof node.checked !== "boolean") {
		return `<li${elementAttributes(node.attributes, context)}>${children}</li>`;
	}

	let attributes: HTMLAttribute[] = [
		{ name: "class", value: "md-task-box" },
		{ name: "type", value: "checkbox" },
		{ name: "disabled", value: true },
	];
	if (node.checked) attributes.push({ name: "checked", value: true });
	let close = context.syntax === "xhtml" ? " />" : ">";
	let box = `<input${renderAttributes(attributes, context)}${close}`;
	return `<li${elementAttributes(node.attributes, context, ["md-task"])}>${box}${children}</li>`;
}

/**
 * Splits the rows at the one the delimiter row marked, so the header lands in a
 * `<thead>` and everything else in a `<tbody>`.
 */
function renderTable(node: Markdown.Table, context: Context): string {
	let header = node.children.filter((row) => row.header);
	let body = node.children.filter((row) => !row.header);
	let sections: string[] = [];

	if (header.length > 0) {
		let rows = joinBlocks(header.map((row) => renderRow(row, node.align, context)));
		sections.push(`<thead>${rows}</thead>`);
	}

	if (body.length > 0) {
		let rows = joinBlocks(body.map((row) => renderRow(row, node.align, context)));
		sections.push(`<tbody>${rows}</tbody>`);
	}

	return `<table${elementAttributes(node.attributes, context, ["md-table"])}>${joinBlocks(sections)}</table>`;
}

/** Each cell takes the alignment of the column it sits in, which the table carries once. */
function renderRow(
	node: Markdown.TableRow,
	align: Markdown.Table["align"],
	context: Context,
): string {
	let cells = node.children
		.map((cell, index) => renderCell(cell, node.header, align[index] ?? null, context))
		.join("");

	return `<tr${elementAttributes(node.attributes, context)}>${cells}</tr>`;
}

/** A header row's cells are the table's column headings, so they are marked as such. */
function renderCell(
	node: Markdown.TableCell,
	header: boolean,
	align: "left" | "center" | "right" | null,
	context: Context,
): string {
	let name = header ? "th" : "td";
	let classes = align ? [`md-align-${align}`] : [];
	let attributes = elementAttributes(node.attributes, context, classes);
	return `<${name}${attributes}>${renderInline(node.children, context)}</${name}>`;
}

/** A tag with no renderer drops its chrome and keeps the content the author wrote. */
function renderTag(node: Markdown.Tag, context: Context): string {
	let children = renderTagChildren(node, context);
	let renderer = context.options.tags?.[node.name];
	if (!renderer) return children;
	return renderer({ name: node.name, attributes: node.attributes, children });
}

/** What a tag was written around decides whether its children read as lines or as a sentence. */
function renderTagChildren(node: Markdown.Tag, context: Context): string {
	if (holdsBlocks(node.children)) return renderBlocks(node.children, context);
	return renderInline(node.children, context);
}

/**
 * An allowlisted element as itself, carrying the attributes it was written with.
 * The rules the parser applies hold here too, so a hand-built tree cannot slip an
 * event handler or a script URL into the markup.
 */
function renderElement(node: Markdown.Element, context: Context): string {
	let attributes = renderAttributes(verbatimAttributes(node.attributes), context);
	if (elementShape(node.name)?.content === "none") return `<${node.name}${attributes} />`;

	let children = holdsBlocks(node.children)
		? renderBlocks(node.children, context)
		: renderInline(node.children, context);

	return `<${node.name}${attributes}>${children}</${node.name}>`;
}

/** The attributes a link's own fields write, which its `attributes` cannot replace. */
const LINK_FIELDS: ReadonlySet<string> = new Set(["href", "title"]);

/** The attributes an image's own fields write, which its `attributes` cannot replace. */
const IMAGE_FIELDS: ReadonlySet<string> = new Set(["src", "alt", "title"]);

/**
 * Attributes written by name, as an allowlisted element's are: event handlers and
 * script URLs are refused, so a hand-built tree cannot slip them into the markup.
 *
 * @param attributes - The node's attributes, if it has any
 * @param skip - Names the node's own fields already write
 * @returns The attributes to write, in the order they were set
 */
function verbatimAttributes(
	attributes: Markdown.Attributes | undefined,
	skip?: ReadonlySet<string>,
): HTMLAttribute[] {
	let list: HTMLAttribute[] = [];
	if (!attributes) return list;

	for (let [name, value] of Object.entries(attributes)) {
		if (value === false || value === null || /^on/i.test(name) || skip?.has(name)) continue;
		if (!isSafeAttributeValue(name, value)) continue;
		list.push({ name, value: value === true ? true : attributeText(value) });
	}

	return list;
}

/** Numbering is the document's to assign, so a fragment draws the identifier it was given. */
function renderFootnoteReference(node: Markdown.FootnoteReference, context: Context): string {
	let number = context.footnotes.get(node.identifier);
	let label = number === undefined ? node.identifier : String(number);
	let id = escapeAttribute(node.identifier);
	return `<sup class="md-footnote-ref"><a id="md-fnref-${id}" href="#md-fn-${id}">${escapeText(label)}</a></sup>`;
}

/**
 * Draws every definition the document holds as one trailing section, which is
 * where a footnote belongs however deep in the prose its body was written.
 */
function renderFootnotes(context: Context): string {
	let definitions = context.definitions;
	if (definitions.length === 0) return "";

	let items = definitions.map((definition) => {
		let identifier = escapeAttribute(definition.identifier);
		let attributes = elementAttributes(
			{ ...definition.attributes, id: `md-fn-${definition.identifier}` },
			context,
		);
		let back = `<a class="md-footnote-back" href="#md-fnref-${identifier}">↩</a>`;
		return `<li${attributes}>${renderBlocks(definition.children, context)}${back}</li>`;
	});

	return `<section class="md-footnotes"><ol class="md-footnote-list">${joinBlocks(items)}</ol></section>`;
}

/** A reference draws the place its definition takes in the trailing list. */
function numberFootnotes(
	definitions: readonly Markdown.FootnoteDefinition[],
): ReadonlyMap<string, number> {
	let numbers = new Map<string, number>();
	for (let [index, definition] of definitions.entries()) {
		numbers.set(definition.identifier, index + 1);
	}

	return numbers;
}

/**
 * Gathers definitions in document order, so the trailing list reads the way the source
 * wrote it. A definition is a block, so the walk stays out of paragraphs, headings and
 * tables, whose children are inline.
 */
function collectFootnotes(
	node: Markdown.Node,
	found: Markdown.FootnoteDefinition[],
): Markdown.FootnoteDefinition[] {
	if (node.type === "footnoteDefinition") {
		found.push(node);
		return found;
	}
	if (node.type === "paragraph" || node.type === "heading" || node.type === "table") return found;

	for (let child of childrenOf(node)) collectFootnotes(child, found);
	return found;
}

/** An image's alternative text is inline content in the source and an attribute in the markup. */
function plainText(nodes: readonly Markdown.Node[]): string {
	return nodes.map(textOf).join("");
}

/** Reads the prose out of one node, breaks becoming the space they stand for. */
function textOf(node: Markdown.Node): string {
	if (node.type === "text" || node.type === "inlineCode" || node.type === "inlineHtml") {
		return node.value;
	}
	if (node.type === "softBreak" || node.type === "hardBreak") return " ";
	if (node.type === "variable") return `{% $${node.name} %}`;
	if (node.type === "crossReference") return node.written;
	return plainText(childrenOf(node));
}
