/**
 * Renders a parsed document into Remix UI nodes. It lives behind its own entry
 * point so a bundle that only parses never pays for the UI runtime, and a view
 * composes the result into markup it owns.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/* @jsxImportSource @remix-run/component */

import type { Handle, RemixNode } from "@remix-run/component";

import { attrs, createElement, css } from "@remix-run/component";

import type { Markdown } from "../index.js";

import { elementShape, isSafeAttributeValue } from "../lib/elements.js";
import { codeLines, codeTokens } from "../lib/painted-code.js";
import { attributeText } from "../lib/stringify/attributes.js";

import { Fence } from "./fence.js";

export { FrameTag } from "./frame.js";

/** A component a caller supplies for a tag name, or for one of the nodes it may take over. */
export type MarkdownComponent = {
	/**
	 * Written as a method so a component typed with the props it reads, as an
	 * inline type or a named interface, is accepted when it declares `children`
	 * as a `RemixNode` (optional or required) or takes no props at all.
	 */
	component(handle: Handle<{ children?: RemixNode }>): () => RemixNode;
}["component"];

/** Options for {@link toRemix}. */
export interface RemixOptions {
	/** Keyed by tag name, or by a node type a caller wants to draw itself. */
	components?: Record<string, MarkdownComponent>;
	/**
	 * Draws every element with no style of its own, so the element wrapping the output sets
	 * its headings, rules, lists and spacing; a code block still draws its own frame.
	 *
	 * @default false
	 */
	unstyled?: boolean;
}

/**
 * The fields that describe a node's place in the tree rather than its content,
 * so a component takes over a node with the same props a tag's own attributes
 * would have given it.
 */
const STRUCTURAL_FIELDS = new Set(["type", "children", "position", "attributes"]);

/**
 * @param node - Any node, so a caller can render a fragment of a document
 * @param options - Components for the tags the document uses
 * @returns Remix output for that subtree
 * @example <article>{toRemix(props.document)}</article>
 */
export function toRemix(node: Markdown.Node, options: RemixOptions = {}): RemixNode {
	return renderNode(node, options);
}

/**
 * The recursion every other helper goes through, so a component a caller
 * supplied wins over the built-in drawing for the same node wherever it sits.
 */
function renderNode(node: Markdown.Node, options: RemixOptions): RemixNode {
	if (node.type === "footnoteDefinition") return null;

	let Custom = componentFor(node, options.components);
	if (Custom) {
		return <Custom {...componentProps(node)}>{renderChildren(childrenOf(node), options)}</Custom>;
	}

	switch (node.type) {
		case "document": {
			return (
				<>
					{renderChildren(node.children, options)}
					{renderFootnotes(node, options)}
				</>
			);
		}

		case "heading":
			return renderHeading(node, options);

		case "paragraph":
			return (
				<p mix={look(options, { margin: "0 0 1rem" })}>{renderChildren(node.children, options)}</p>
			);

		case "code":
			return (
				<Fence
					tokens={codeTokens(node)}
					lines={codeLines(node)}
					content={node.content}
					language={node.language ?? "plain"}
					path={stringAttribute(node.attributes.path)}
					title={stringAttribute(node.attributes.title)}
				/>
			);

		case "list": {
			if (node.ordered) {
				return (
					<ol
						start={node.start}
						mix={look(options, { margin: "0 0 1rem", paddingLeft: "1.25rem" })}
					>
						{renderChildren(node.children, options)}
					</ol>
				);
			}
			return (
				<ul mix={look(options, { margin: "0 0 1rem", paddingLeft: "1.25rem" })}>
					{renderChildren(node.children, options)}
				</ul>
			);
		}

		case "listItem":
			return (
				<li mix={look(options, { marginBottom: "0.4rem" })}>
					{typeof node.checked === "boolean" && (
						<input
							type="checkbox"
							checked={node.checked}
							disabled
							mix={look(options, { marginRight: "0.4rem" })}
						/>
					)}
					{renderChildren(node.children, options)}
				</li>
			);

		case "blockquote":
			return (
				<blockquote
					mix={look(options, {
						margin: "0 0 1rem",
						padding: "0 0 0 1rem",
						borderLeft: "3px solid var(--ui-neutral-border-strong)",
						color: "var(--ui-neutral-fg)",
					})}
				>
					{renderChildren(node.children, options)}
				</blockquote>
			);

		case "alert":
			return (
				<aside
					data-kind={node.kind}
					mix={look(options, {
						margin: "0 0 1rem",
						padding: "0.75rem 1rem",
						borderLeft: "3px solid var(--ui-neutral-border-strong)",
						borderRadius: "0.25rem",
						backgroundColor: "var(--ui-neutral-bg-tint)",
						color: "var(--ui-neutral-fg)",
					})}
				>
					{renderChildren(node.children, options)}
				</aside>
			);

		case "table":
			return renderTable(node, options);

		case "tableRow":
			return renderRow(node, [], options);

		case "tableCell":
			return renderCell(node, false, null, options);

		case "thematicBreak":
			return (
				<hr
					mix={look(options, {
						margin: "2rem 0",
						border: 0,
						borderTop: "1px solid var(--ui-neutral-border)",
					})}
				/>
			);

		case "html":
		case "inlineHtml":
			return node.value;

		case "tag":
			return renderChildren(node.children, options);

		case "text":
			return node.value;

		case "emphasis":
			return <em>{renderChildren(node.children, options)}</em>;

		case "strong":
			return <strong>{renderChildren(node.children, options)}</strong>;

		case "strikethrough":
			return <s>{renderChildren(node.children, options)}</s>;

		case "inlineCode":
			return (
				<code
					mix={look(options, {
						fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
						fontSize: "0.9em",
						padding: "0.125rem 0.3rem",
						borderRadius: "0.25rem",
						backgroundColor: "var(--ui-neutral-bg-tint-hover)",
					})}
				>
					{node.value}
				</code>
			);

		case "link":
			return (
				<a
					href={isSafeAttributeValue("href", node.href) ? node.href : undefined}
					title={node.title}
					mix={[
						...(look(options, {
							color: "var(--ui-primary-fg)",
							textDecoration: "underline",
							textUnderlineOffset: "0.15em",
						}) ?? []),
						attrs(verbatimProps(node.attributes, LINK_FIELDS)),
					]}
				>
					{renderChildren(node.children, options)}
				</a>
			);

		case "image":
			return (
				<img
					src={isSafeAttributeValue("src", node.src) ? node.src : undefined}
					alt={plainText(node.children)}
					title={node.title}
					mix={[attrs(verbatimProps(node.attributes, IMAGE_FIELDS))]}
				/>
			);

		case "softBreak":
			return "\n";

		case "hardBreak":
			return <br />;

		case "footnoteReference":
			return (
				<sup>
					<a
						id={`fnref-${node.identifier}`}
						href={`#fn-${node.identifier}`}
						mix={look(options, {
							color: "var(--ui-primary-fg)",
							textDecoration: "underline",
							textUnderlineOffset: "0.15em",
						})}
					>
						{node.identifier}
					</a>
				</sup>
			);

		case "variable":
			return `{% $${node.name} %}`;

		case "crossReference":
			return node.written;

		case "comment":
			return null;

		case "element":
			return renderElement(node, options);
	}
}

/**
 * An allowlisted element as itself. The parser's rules hold here too, so a
 * hand-built tree cannot slip an event handler or a script URL into the markup.
 */
function renderElement(node: Markdown.Element, options: RemixOptions): RemixNode {
	let props = verbatimProps(node.attributes);

	if (elementShape(node.name)?.content === "none") return createElement(node.name, props);

	return createElement(node.name, props, renderChildren(node.children, options));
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
 * @returns The props to set on the element
 */
function verbatimProps(
	attributes: Markdown.Attributes | undefined,
	skip?: ReadonlySet<string>,
): Record<string, string | true> {
	let props: Record<string, string | true> = {};
	if (!attributes) return props;

	for (let [name, value] of Object.entries(attributes)) {
		if (value === false || value === null || /^on/i.test(name) || skip?.has(name)) continue;
		if (!isSafeAttributeValue(name, value)) continue;
		props[name] = value === true ? true : attributeText(value);
	}

	return props;
}

/** Renders a run of nodes in order, which is what every parent does with its children. */
function renderChildren(nodes: readonly Markdown.Node[], options: RemixOptions): RemixNode {
	return nodes.map((child) => renderNode(child, options));
}

/** A node's children, or nothing for the leaves that hold a value instead. */
function childrenOf(node: Markdown.Node): readonly Markdown.Node[] {
	if ("children" in node) return node.children;
	return [];
}

/** A tag's own name selects its component, and any other node its type does. */
function componentFor(
	node: Markdown.Node,
	components?: Record<string, MarkdownComponent>,
): MarkdownComponent | undefined {
	if (!components) return undefined;
	if (node.type === "tag" && components[node.name]) return components[node.name];
	return components[node.type];
}

/**
 * What a component receives besides its children: the node's own content fields
 * and the attributes an annotation wrote, flattened into one bag so a component
 * reads `props.type` for a callout the way the source wrote it.
 */
function componentProps(node: Markdown.Node): Record<string, unknown> {
	let attributes = "attributes" in node ? node.attributes : {};
	let props: Record<string, unknown> = {};

	for (let [key, value] of Object.entries(node)) {
		if (STRUCTURAL_FIELDS.has(key)) continue;
		if (key === "name" && node.type === "tag") continue;
		props[key] = value;
	}

	return { ...props, ...attributes };
}

/** The style shape `css()` accepts. */
type Styles = Parameters<typeof css>[0];

/**
 * An element's built-in look, or none under `unstyled`: each `css()` rule lands in a cascade
 * layer later than the wrapper's, so leaving it off is how the wrapper's rules reach the element.
 */
function look(options: RemixOptions, styles: Styles) {
	if (options.unstyled) return undefined;
	return [css(styles)];
}

/** Attributes hold numbers and booleans too, and only a string is a path or a title. */
function stringAttribute(value: Markdown.AttributeValue | undefined): string | undefined {
	if (typeof value === "string") return value;
	return undefined;
}

/** The six levels differ only in their spacing and size, which is why they are written out. */
function renderHeading(node: Markdown.Heading, options: RemixOptions): RemixNode {
	let id = stringAttribute(node.attributes.id);
	let className = stringAttribute(node.attributes.class);
	let children = renderChildren(node.children, options);

	if (node.level === 1) {
		return (
			<h1
				id={id}
				class={className}
				mix={look(options, {
					color: "var(--ui-neutral-fg-emphasis)",
					fontWeight: 700,
					lineHeight: 1.2,
					margin: "0 0 1rem",
					fontSize: "2.25rem",
				})}
			>
				{children}
			</h1>
		);
	}

	if (node.level === 2) {
		return (
			<h2
				id={id}
				class={className}
				mix={look(options, {
					color: "var(--ui-neutral-fg-emphasis)",
					fontWeight: 700,
					lineHeight: 1.2,
					margin: "2rem 0 1rem",
					fontSize: "1.875rem",
				})}
			>
				{children}
			</h2>
		);
	}

	if (node.level === 3) {
		return (
			<h3
				id={id}
				class={className}
				mix={look(options, {
					color: "var(--ui-neutral-fg-emphasis)",
					fontWeight: 700,
					lineHeight: 1.2,
					margin: "1.75rem 0 0.75rem",
					fontSize: "1.5rem",
				})}
			>
				{children}
			</h3>
		);
	}

	if (node.level === 4) {
		return (
			<h4
				id={id}
				class={className}
				mix={look(options, {
					color: "var(--ui-neutral-fg-emphasis)",
					fontWeight: 700,
					lineHeight: 1.2,
					margin: "1.5rem 0 0.75rem",
					fontSize: "1.25rem",
				})}
			>
				{children}
			</h4>
		);
	}

	if (node.level === 5) {
		return (
			<h5
				id={id}
				class={className}
				mix={look(options, {
					color: "var(--ui-neutral-fg-emphasis)",
					fontWeight: 700,
					lineHeight: 1.2,
					margin: "1.25rem 0 0.5rem",
					fontSize: "1.125rem",
				})}
			>
				{children}
			</h5>
		);
	}

	return (
		<h6
			id={id}
			class={className}
			mix={look(options, {
				color: "var(--ui-neutral-fg-emphasis)",
				fontWeight: 700,
				lineHeight: 1.2,
				margin: "1.25rem 0 0.5rem",
				fontSize: "1rem",
			})}
		>
			{children}
		</h6>
	);
}

/**
 * Splits the rows at the one the delimiter row marked, so the header lands in a
 * `<thead>` and everything else in a `<tbody>`. The table itself stays unstyled
 * for an ancestor to own its sizing, scrolling and borders.
 */
function renderTable(node: Markdown.Table, options: RemixOptions): RemixNode {
	let header = node.children.filter((row) => row.header);
	let body = node.children.filter((row) => !row.header);

	return (
		<table>
			{header.length > 0 && (
				<thead mix={look(options, { backgroundColor: "var(--ui-neutral-bg-tint)" })}>
					{header.map((row) => renderRow(row, node.align, options))}
				</thead>
			)}
			{body.length > 0 && <tbody>{body.map((row) => renderRow(row, node.align, options))}</tbody>}
		</table>
	);
}

/** Each cell takes the alignment of the column it sits in, which the table carries once. */
function renderRow(
	node: Markdown.TableRow,
	align: Markdown.Table["align"],
	options: RemixOptions,
): RemixNode {
	return (
		<tr mix={look(options, { borderBottom: "1px solid var(--ui-neutral-border)" })}>
			{node.children.map((cell, index) =>
				renderCell(cell, node.header, align[index] ?? null, options),
			)}
		</tr>
	);
}

/** A header row's cells are the table's column headings, so they carry the scope a reader needs. */
function renderCell(
	node: Markdown.TableCell,
	header: boolean,
	align: "left" | "center" | "right" | null,
	options: RemixOptions,
): RemixNode {
	let children = renderChildren(node.children, options);
	let mix = align ? [css({ textAlign: align })] : undefined;

	if (header) return <th mix={mix}>{children}</th>;
	return <td mix={mix}>{children}</td>;
}

/**
 * Draws every definition the document holds as one trailing list, which is where
 * a footnote belongs however deep in the prose its body was written.
 */
function renderFootnotes(node: Markdown.Document, options: RemixOptions): RemixNode {
	let definitions = collectFootnotes(node, []);
	if (definitions.length === 0) return null;

	return (
		<ol
			mix={look(options, {
				margin: "2rem 0 0",
				paddingLeft: "1.25rem",
				borderTop: "1px solid var(--ui-neutral-border)",
				paddingTop: "1rem",
				fontSize: "0.875rem",
			})}
		>
			{definitions.map((definition) => (
				<li id={`fn-${definition.identifier}`} mix={look(options, { marginBottom: "0.4rem" })}>
					{renderChildren(definition.children, options)}
				</li>
			))}
		</ol>
	);
}

/** Gathers definitions in document order, so the trailing list reads the way the source wrote it. */
function collectFootnotes(
	node: Markdown.Node,
	found: Markdown.FootnoteDefinition[],
): Markdown.FootnoteDefinition[] {
	if (node.type === "footnoteDefinition") {
		found.push(node);
		return found;
	}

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
