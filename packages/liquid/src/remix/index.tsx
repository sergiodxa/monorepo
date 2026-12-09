/**
 * Renders evaluated segments as Remix nodes. Markup segments are read as HTML, value
 * segments only ever become text or attribute values, and an element whose name has a
 * registered component renders it with its children and the attributes its schema passed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Handle, RemixNode } from "@remix-run/component";
import type { Result } from "@sdxc/result";
import type { StandardSchemaV1 } from "@standard-schema/spec";

import { createElement } from "@remix-run/component";
import { failure, isFailure, success } from "@sdxc/result";

import type { Liquid } from "../index.js";

import { LiquidRenderError } from "../lib/errors.js";
import { toText } from "../lib/values.js";

import { decodeEntities, validateAttributes } from "./attributes.js";

/**
 * A component a caller registers for an element name; it receives attributes and children.
 * Any `Handle` component fits, whatever its props, since the attribute schema is what
 * vouches for the props the element passes.
 */
export type LiquidComponent = {
	/** @param handle - The component handle, with the element's attributes as props */
	component(handle: Handle<never>): () => RemixNode;
}["component"];

/** A component registered for an element name, with the schema its attributes must meet. */
export interface LiquidComponentDefinition {
	/** Rendered with the element's resolved attributes as props and its children. */
	component: LiquidComponent;
	/**
	 * Validates the element's attributes before the component renders; the schema's
	 * output becomes the props, so it may coerce. It must answer synchronously.
	 */
	attributes?: StandardSchemaV1;
}

/** Options for {@link toRemix}. */
export interface RemixOptions {
	/** Components keyed by element name, lowercased as HTML reads tag names. */
	components?: Record<string, LiquidComponentDefinition>;
	/**
	 * Keeps the `<script>` elements a template writes, for templates as trusted as the app's
	 * own code; by default they are left out, so a template cannot run script in the page.
	 *
	 * @default false
	 */
	allowScripts?: boolean;
}

/** Elements that never have children or an end tag. */
const VOID_ELEMENTS = new Set([
	"area",
	"base",
	"br",
	"col",
	"embed",
	"hr",
	"img",
	"input",
	"link",
	"meta",
	"source",
	"track",
	"wbr",
]);

/**
 * An attribute name a plain element accepts: ASCII letters, digits and `_ : . -`, starting
 * with a letter, `_` or `:`, which every DOM's `setAttribute` takes.
 */
const ATTRIBUTE_NAME = /^[A-Za-z_:][\w:.-]*$/;

/**
 * Names, lowercased, the renderer reads as instructions instead of attributes (raw HTML,
 * mixins, keys, children) or that write raw HTML; a plain element never receives them.
 */
const RENDERER_PROPS = new Set([
	"__proto__",
	"animate",
	"children",
	"connect",
	"innerhtml",
	"innertext",
	"key",
	"mix",
	"outerhtml",
	"ref",
	"setup",
	"srcdoc",
	"textcontent",
]);

/** Attributes, lowercased, whose value is a URL the browser may navigate to or load. */
const URL_ATTRIBUTES = new Set([
	"action",
	"background",
	"cite",
	"data",
	"formaction",
	"href",
	"poster",
	"src",
	"xlink:href",
]);

/** Elements whose content is text up to their own end tag, never markup. */
const RAW_TEXT_ELEMENTS = new Set(["script", "style", "textarea", "title"]);

/** Elements an opening tag of the same group closes implicitly, as HTML parsers do. */
const IMPLIED_CLOSE: Record<string, ReadonlySet<string>> = {
	li: new Set(["li"]),
	dt: new Set(["dt", "dd"]),
	dd: new Set(["dt", "dd"]),
	tr: new Set(["tr", "td", "th"]),
	td: new Set(["td", "th"]),
	th: new Set(["td", "th"]),
	option: new Set(["option"]),
	p: new Set(["p"]),
};

/** Block elements whose opening tag closes an open `<p>`. */
const CLOSES_PARAGRAPH = new Set([
	"address",
	"article",
	"aside",
	"blockquote",
	"div",
	"dl",
	"fieldset",
	"figure",
	"footer",
	"form",
	"h1",
	"h2",
	"h3",
	"h4",
	"h5",
	"h6",
	"header",
	"hr",
	"main",
	"nav",
	"ol",
	"p",
	"pre",
	"section",
	"table",
	"ul",
]);

/** One piece of an attribute value: author text, already decoded, or a printed value. */
type AttributePart =
	| { kind: "text"; text: string }
	| { kind: "value"; text: string; value: unknown };

/** An element being built: its name, attributes in order, and children so far. */
interface OpenElement {
	name: string;
	attributes: Array<[string, AttributePart[] | true]>;
	children: RemixNode[];
}

/** Where the tokenizer is inside the markup. */
type State =
	| "text"
	| "tagOpen"
	| "tagName"
	| "endTagName"
	| "beforeAttributeName"
	| "attributeName"
	| "afterAttributeName"
	| "beforeAttributeValue"
	| "doubleQuoted"
	| "singleQuoted"
	| "unquoted"
	| "selfClosing"
	| "markupDeclaration"
	| "comment"
	| "bogus"
	| "rawText";

/**
 * Renders segments as Remix nodes.
 *
 * @param segments - What `Liquid.evaluate` returned
 * @param options - Components by element name
 * @returns The nodes, the error for a value printed where markup structure belongs, or a
 *   `LiquidRenderError`, with the schema's `issues`, for a registered element whose schema rejects its attributes
 * @example toRemix(segments, { components: { "monitor-card": { component: MonitorCard, attributes } } })
 */
export function toRemix(
	segments: Liquid.Segment[],
	options: RemixOptions = {},
): Result<RemixNode, LiquidRenderError> {
	let builder = new TreeBuilder(options.components ?? {}, options.allowScripts === true);
	for (let segment of segments) {
		if (segment.type === "markup") builder.markup(segment.text);
		else builder.value(segment);
		if (builder.error) return failure(builder.error);
	}
	let tree = builder.finish();
	if (builder.error) return failure(builder.error);
	return success(tree);
}

/** Whether a character is HTML whitespace. */
function isSpace(char: string): boolean {
	return char === " " || char === "\n" || char === "\t" || char === "\r" || char === "\f";
}

/** Whether the tokenizer is at or inside an attribute value, where a printed value belongs. */
function isAttributeValueState(state: State): boolean {
	return (
		state === "beforeAttributeValue" ||
		state === "doubleQuoted" ||
		state === "singleQuoted" ||
		state === "unquoted"
	);
}

/**
 * The attributes a plain element receives: valid names only, never an event handler, a
 * renderer instruction or raw HTML, and never a URL that runs script.
 *
 * @param props - The element's resolved attributes
 */
function safeProps(props: Record<string, unknown>): Record<string, unknown> {
	let safe: Record<string, unknown> = {};
	for (let name in props) {
		if (!ATTRIBUTE_NAME.test(name)) continue;
		let lower = name.toLowerCase();
		if (lower.startsWith("on") || RENDERER_PROPS.has(lower)) continue;
		let value = props[name];
		if (URL_ATTRIBUTES.has(lower) && isScriptURL(value)) continue;
		safe[name] = value;
	}
	return safe;
}

/**
 * Whether a value is a URL that runs script, read as browsers read one: leading controls
 * and spaces skipped, tabs and newlines ignored. A value that cannot become text counts as one.
 */
function isScriptURL(value: unknown): boolean {
	if (typeof value !== "string" && (typeof value !== "object" || value === null)) return false;
	let text: string;
	try {
		text = toText(value);
	} catch {
		return true;
	}
	return /^(?:javascript|vbscript):/i.test(text.replace(/^[\0- ]+|[\t\n\r]/g, ""));
}

/**
 * Reads markup a chunk at a time, keeping its place across segments, and builds the
 * element tree as tags open and close. A value arriving mid-markup lands in the text or
 * attribute value the tokenizer is in, or fails anywhere else.
 */
class TreeBuilder {
	/** The first value found where markup structure belongs, or the first attributes a schema rejected. */
	error: LiquidRenderError | null = null;

	/** Top-level nodes. */
	private root: RemixNode[] = [];

	/** Open elements, innermost last. */
	private stack: OpenElement[] = [];

	/** Tokenizer state. */
	private state: State = "text";

	/** Text read in `text` or `rawText` state and not yet flushed. */
	private text = "";

	/** Name of the tag being read. */
	private tagName = "";

	/** Attributes of the start tag being read. */
	private attributes: Array<[string, AttributePart[] | true]> = [];

	/** Name of the attribute being read. */
	private attributeName = "";

	/** Parts of the attribute value being read. */
	private parts: AttributePart[] = [];

	/** Author text of the attribute value being read, not yet a part. */
	private partText = "";

	/** Characters of a comment or declaration, to find where it ends. */
	private skipped = "";

	/** The raw-text element being read, whose end tag ends `rawText`. */
	private rawName = "";

	/**
	 * @param components - Components by element name
	 * @param allowScripts - Whether `<script>` elements stay in the tree
	 */
	constructor(
		private components: Record<string, LiquidComponentDefinition>,
		private allowScripts: boolean,
	) {}

	/** Reads author markup. */
	markup(chunk: string): void {
		for (let index = 0; index < chunk.length && !this.error; index++) this.step(chunk[index]!);
	}

	/**
	 * Places a printed value where the tokenizer is. A value that printed as nothing matters
	 * only as an attribute value, where it keeps the original value; anywhere else it is skipped.
	 */
	value(segment: Liquid.ValueSegment): void {
		let state = this.state;
		if (state === "comment" || state === "bogus") return;
		if (!segment.text && !isAttributeValueState(state)) return;
		if (state === "text" || state === "tagOpen") {
			if (state === "tagOpen") this.text += "<";
			this.state = "text";
			this.flushText();
			this.append(segment.text);
			return;
		}
		if (state === "rawText") {
			this.text += segment.text;
			return;
		}
		if (state === "beforeAttributeValue") this.state = "unquoted";
		if (
			this.state === "doubleQuoted" ||
			this.state === "singleQuoted" ||
			this.state === "unquoted"
		) {
			this.pushValue(segment);
			return;
		}
		this.error = new LiquidRenderError("value-in-tag", { text: segment.text });
	}

	/** Closes every open element and returns the tree. */
	finish(): RemixNode {
		if (this.state === "rawText" || this.state === "text") this.flushText();
		while (this.stack.length) this.close();
		return this.root;
	}

	/** Advances the tokenizer by one character of markup. */
	private step(char: string): void {
		switch (this.state) {
			case "text":
				if (char === "<") this.state = "tagOpen";
				else this.text += char;
				return;
			case "tagOpen":
				return this.tagOpen(char);
			case "tagName":
				return this.inTagName(char);
			case "endTagName":
				return this.inEndTagName(char);
			case "beforeAttributeName":
				return this.beforeAttributeName(char);
			case "attributeName":
				return this.inAttributeName(char);
			case "afterAttributeName":
				return this.afterAttributeName(char);
			case "beforeAttributeValue":
				return this.beforeAttributeValue(char);
			case "doubleQuoted":
			case "singleQuoted":
				return this.inQuoted(char, this.state === "doubleQuoted" ? '"' : "'");
			case "unquoted":
				return this.inUnquoted(char);
			case "selfClosing":
				if (char === ">") this.emitStart(true);
				else if (!isSpace(char)) {
					this.state = "beforeAttributeName";
					this.beforeAttributeName(char);
				}
				return;
			case "markupDeclaration":
				return this.inDeclaration(char);
			case "comment":
				this.skipped += char;
				if (this.skipped.endsWith("-->")) this.state = "text";
				return;
			case "bogus":
				if (char === ">") this.state = "text";
				return;
			case "rawText":
				return this.inRawText(char);
		}
	}

	/** After `<`: a start tag, an end tag, a comment or declaration, or a literal `<`. */
	private tagOpen(char: string): void {
		if (/[A-Za-z]/.test(char)) {
			this.flushText();
			this.tagName = char.toLowerCase();
			this.attributes = [];
			this.state = "tagName";
			return;
		}
		if (char === "/") {
			this.flushText();
			this.tagName = "";
			this.state = "endTagName";
			return;
		}
		if (char === "!" || char === "?") {
			this.flushText();
			this.skipped = "";
			this.state = char === "!" ? "markupDeclaration" : "bogus";
			return;
		}
		this.text += `<${char}`;
		this.state = "text";
	}

	/** Reads a start tag's name. */
	private inTagName(char: string): void {
		if (isSpace(char)) this.state = "beforeAttributeName";
		else if (char === "/") this.state = "selfClosing";
		else if (char === ">") this.emitStart(false);
		else this.tagName += char.toLowerCase();
	}

	/** Reads an end tag's name, ignoring anything after it up to `>`. */
	private inEndTagName(char: string): void {
		if (char === ">") {
			this.emitEnd(this.tagName);
			this.state = "text";
		} else if (!isSpace(char) && !this.tagName.endsWith(" ")) {
			this.tagName += char.toLowerCase();
		} else if (isSpace(char) && this.tagName) {
			this.tagName += " ";
		}
	}

	/** Between attributes. */
	private beforeAttributeName(char: string): void {
		if (isSpace(char)) return;
		if (char === "/") this.state = "selfClosing";
		else if (char === ">") this.emitStart(false);
		else {
			this.attributeName = char;
			this.state = "attributeName";
		}
	}

	/** Reads an attribute's name. */
	private inAttributeName(char: string): void {
		if (isSpace(char)) this.state = "afterAttributeName";
		else if (char === "=") this.state = "beforeAttributeValue";
		else if (char === "/") {
			this.attributes.push([this.attributeName, true]);
			this.state = "selfClosing";
		} else if (char === ">") {
			this.attributes.push([this.attributeName, true]);
			this.emitStart(false);
		} else this.attributeName += char;
	}

	/** After a name: `=`, another attribute, or the end of the tag. */
	private afterAttributeName(char: string): void {
		if (isSpace(char)) return;
		if (char === "=") {
			this.state = "beforeAttributeValue";
			return;
		}
		this.attributes.push([this.attributeName, true]);
		this.state = "beforeAttributeName";
		this.beforeAttributeName(char);
	}

	/** After `=`: a quote, or the start of an unquoted value. */
	private beforeAttributeValue(char: string): void {
		if (isSpace(char)) return;
		this.parts = [];
		this.partText = "";
		if (char === '"') this.state = "doubleQuoted";
		else if (char === "'") this.state = "singleQuoted";
		else if (char === ">") {
			this.attributes.push([this.attributeName, [{ kind: "text", text: "" }]]);
			this.emitStart(false);
		} else {
			this.state = "unquoted";
			this.partText = char;
		}
	}

	/** Inside a quoted value. */
	private inQuoted(char: string, quote: string): void {
		if (char === quote) {
			this.endAttributeValue();
			this.state = "beforeAttributeName";
		} else this.partText += char;
	}

	/** Inside an unquoted value. */
	private inUnquoted(char: string): void {
		if (isSpace(char)) {
			this.endAttributeValue();
			this.state = "beforeAttributeName";
		} else if (char === ">") {
			this.endAttributeValue();
			this.emitStart(false);
		} else this.partText += char;
	}

	/** After `<!`: a comment when it starts `--`, any other declaration skipped to `>`. */
	private inDeclaration(char: string): void {
		this.skipped += char;
		if (this.skipped === "--") {
			this.skipped = "";
			this.state = "comment";
		} else if (!"--".startsWith(this.skipped)) {
			this.state = char === ">" ? "text" : "bogus";
		}
	}

	/** Inside a raw-text element, which only its own end tag ends. */
	private inRawText(char: string): void {
		this.text += char;
		if (char !== ">") return;
		let match = /<\/([A-Za-z]+)\s*>$/.exec(this.text);
		if (!match || match[1]!.toLowerCase() !== this.rawName) return;
		this.text = this.text.slice(0, match.index);
		this.flushText();
		this.close();
		this.state = "text";
	}

	/** Stores a printed value as a part of the attribute value being read. */
	private pushValue(segment: Liquid.ValueSegment): void {
		if (this.partText) this.parts.push({ kind: "text", text: decodeEntities(this.partText) });
		this.partText = "";
		this.parts.push({ kind: "value", text: segment.text, value: segment.value });
	}

	/** Ends the attribute value being read. */
	private endAttributeValue(): void {
		if (this.partText || this.parts.length === 0) {
			this.parts.push({ kind: "text", text: decodeEntities(this.partText) });
		}
		this.attributes.push([this.attributeName, this.parts]);
		this.parts = [];
		this.partText = "";
	}

	/** Opens the element just read, closing what HTML closes implicitly first. */
	private emitStart(selfClosing: boolean): void {
		let name = this.tagName;
		this.state = "text";
		this.closeImplied(name);
		let element: OpenElement = { name, attributes: this.attributes, children: [] };
		this.attributes = [];
		this.stack.push(element);
		let isCustom = name.includes("-") || Object.hasOwn(this.components, name);
		if (VOID_ELEMENTS.has(name) || (selfClosing && isCustom)) {
			this.close();
			return;
		}
		if (RAW_TEXT_ELEMENTS.has(name)) {
			this.rawName = name;
			this.state = "rawText";
		}
	}

	/** Closes elements an opening tag of `name` ends, as `<li>` ends an open `<li>`. */
	private closeImplied(name: string): void {
		let current = this.stack.at(-1);
		if (!current) return;
		let siblings = IMPLIED_CLOSE[name];
		if (siblings?.has(current.name)) {
			this.close();
			return;
		}
		if (current.name === "p" && CLOSES_PARAGRAPH.has(name)) this.close();
	}

	/** Pops to the nearest open element named `name`, or ignores a stray end tag. */
	private emitEnd(written: string): void {
		let name = written.trim();
		let index = this.stack.length - 1;
		while (index >= 0 && this.stack[index]!.name !== name) index--;
		if (index === -1) return;
		while (this.stack.length > index) this.close();
	}

	/**
	 * Builds the innermost open element and appends it to its parent. A registered
	 * element renders its component with the props its schema produced; once a schema
	 * fails, elements still open are dropped, since the result is the failure. A plain
	 * element keeps only safe attributes, and a `<script>` only when scripts are allowed.
	 */
	private close(): void {
		let element = this.stack.pop()!;
		if (this.error) return;
		let props = this.props(element);
		let definition = Object.hasOwn(this.components, element.name)
			? this.components[element.name]
			: undefined;
		if (!definition) {
			if (element.name === "script" && !this.allowScripts) return;
			this.append(createElement(element.name, safeProps(props), ...element.children));
			return;
		}
		if (definition.attributes) {
			let validated = validateAttributes(element.name, definition.attributes, props);
			if (isFailure(validated)) {
				this.error = validated.error;
				return;
			}
			props = validated.data;
		}
		this.append(createElement(definition.component, props, ...element.children));
	}

	/**
	 * Resolves attributes to props. A value written as a single `{{ }}` keeps what was
	 * printed; any other value joins its parts as text; a bare attribute is `true`.
	 */
	private props(element: OpenElement): Record<string, unknown> {
		let props: Record<string, unknown> = {};
		for (let [name, parts] of element.attributes) {
			if (name === "__proto__") continue;
			if (parts === true) {
				props[name] = true;
				continue;
			}
			let only = parts.length === 1 ? parts[0]! : null;
			if (only?.kind === "value") {
				props[name] = only.value;
				continue;
			}
			props[name] = parts.map((part) => part.text).join("");
		}
		return props;
	}

	/** Writes pending text as a text node, decoding entities everywhere but scripts and styles. */
	private flushText(): void {
		if (!this.text) return;
		let verbatim =
			this.state === "rawText" && (this.rawName === "script" || this.rawName === "style");
		let text = verbatim ? this.text : decodeEntities(this.text);
		this.text = "";
		this.append(text);
	}

	/** Appends a node to the innermost open element, or to the root. */
	private append(node: RemixNode): void {
		let parent = this.stack.at(-1);
		if (parent) parent.children.push(node);
		else this.root.push(node);
	}
}
