/**
 * A `Markdown.walk` visitor that gives every heading a unique `id` — the author's own,
 * or a GitHub-compatible slug of its text — and optionally a link to it, plus a table of
 * contents read back from the walked document, so links and navigation share one set of ids.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Markdown } from "../index.js";

import { slug as githubSlug, Slugger } from "../lib/slug.js";
import { toPlainText } from "../plain/index.js";

/** Every heading level, which is what the visitor gives ids to unless told otherwise. */
const ALL_LEVELS: readonly Markdown.Heading["level"][] = [1, 2, 3, 4, 5, 6];

/** The levels an in-page navigation lists by default; deeper ones are detail inside a section. */
const TOC_LEVELS: readonly Markdown.Heading["level"][] = [2, 3];

/** Which headings the visitor gives ids to, and how it turns their text into one. */
export interface HeadingsOptions {
	/**
	 * The levels that get a generated id. Author ids at every level are kept and reserved.
	 * @default [1, 2, 3, 4, 5, 6]
	 */
	levels?: readonly Markdown.Heading["level"][];
	/**
	 * Turns a heading's plain text into its id; repeated results still take a `-1`, `-2`
	 * suffix. GitHub's slug keeps `#fragment` links copied from GitHub working.
	 */
	slug?: (text: string) => string;
	/**
	 * Adds a link to the heading's own `#id` to every heading of a chosen level that has
	 * one; `true` uses the defaults. Walking an anchored document again adds no second link.
	 */
	anchor?: boolean | HeadingAnchorOptions;
}

/** How the self-link a heading carries is placed, labelled and drawn. */
export interface HeadingAnchorOptions {
	/**
	 * `"append"` and `"prepend"` put a link after or before the heading's text; `"wrap"`
	 * makes the heading's text itself the link.
	 * @default "append"
	 */
	position?: "append" | "prepend" | "wrap";
	/** The link's `class`, for a stylesheet to show it on hover. */
	class?: string;
	/**
	 * The link's `aria-label`, from the heading's plain text, so a screen reader announces
	 * the target instead of the symbol. A wrapping link reads as the heading text and
	 * carries a label only when this is given.
	 * @default (text) => `Link to ${text}`
	 */
	label?: (text: string) => string;
	/**
	 * What an appended or prepended link shows, as text or as inline nodes.
	 * @default "#"
	 */
	content?: string | Markdown.Inline[];
}

/** Which headings a table of contents lists. */
export interface TableOfContentsOptions {
	/** @default [2, 3] */
	levels?: readonly Markdown.Heading["level"][];
}

/** One heading in a table of contents, with the deeper headings of its section nested inside. */
export interface TableOfContentsEntry {
	/** The heading's `id`, the `#fragment` a link to it uses. */
	id: string;
	/** The heading's plain text, inline markup dropped. */
	text: string;
	level: Markdown.Heading["level"];
	children: TableOfContentsEntry[];
}

/**
 * Builds the visitor for one walk. A `document` walk first reserves every author-written
 * id in it, wherever it stands, so a generated slug never takes one; each document walk
 * starts with no ids taken, while a walk from a subtree keeps the ids of earlier ones.
 *
 * @param options - The levels that get ids and the slug function
 * @returns A visitor to pass to `Markdown.walk`, alone or spread beside others
 * @example Markdown.walk(document, headings({ levels: [2, 3] }))
 */
export function headings(options: HeadingsOptions = {}) {
	let levels = new Set(options.levels ?? ALL_LEVELS);
	let toSlug = options.slug ?? githubSlug;
	let anchor = resolveAnchor(options.anchor);
	let slugger = new Slugger();

	/**
	 * The heading's slug, numbered past every id already taken. An empty slug yields
	 * `undefined`, so a heading of punctuation alone goes without an anchor.
	 */
	function claim(heading: Markdown.Heading): string | undefined {
		let base = toSlug(toPlainText(heading));
		if (base === "") return undefined;
		return slugger.claim(base);
	}

	return {
		/** Resets the taken ids to the author ids this document holds. */
		document(node) {
			slugger = new Slugger();
			for (let id of explicitIds(node)) slugger.reserve(id);
			return undefined;
		},
		/**
		 * A heading of a chosen level with no `id` gains one, and with `anchor` a link to it.
		 * An author's string `id` is kept, and a variable `id` hands the heading back untouched.
		 */
		heading(node) {
			if (typeof node.attributes.id === "string") {
				slugger.reserve(node.attributes.id);
				if (!levels.has(node.level)) return undefined;
				return anchored(node, node.attributes.id, anchor);
			}
			if (node.attributes.id !== undefined || !levels.has(node.level)) return undefined;

			let id = claim(node);
			if (id === undefined) return undefined;
			let named = { ...node, attributes: { ...node.attributes, id } };
			return anchored(named, id, anchor) ?? named;
		},
	} satisfies Markdown.Visitor;
}

/**
 * Lists a walked document's headings as a tree: each heading holds the deeper ones that
 * follow it until the next heading at its level or shallower. Ids are read as present,
 * so it runs after `headings()`, and a heading with no string `id` is left out.
 *
 * @param node - The document, or any part of one, to read the headings of
 * @param options - The levels to list
 * @returns The top-level entries, in document order
 * @example tableOfContents(unwrap(Markdown.walk(document, headings())))
 */
export function tableOfContents(
	node: Markdown.Node,
	options: TableOfContentsOptions = {},
): TableOfContentsEntry[] {
	let levels = new Set(options.levels ?? TOC_LEVELS);
	let root: TableOfContentsEntry[] = [];
	let open: TableOfContentsEntry[] = [];

	for (let heading of headingsIn(node)) {
		let id = heading.attributes.id;
		if (typeof id !== "string" || !levels.has(heading.level)) continue;

		let entry: TableOfContentsEntry = {
			id,
			text: headingText(heading),
			level: heading.level,
			children: [],
		};

		while (open.length > 0 && (open.at(-1)?.level ?? 0) >= heading.level) open.pop();
		let parent = open.at(-1);
		if (parent) parent.children.push(entry);
		else root.push(entry);
		open.push(entry);
	}

	return root;
}

/** The anchor options with every default filled in, or `undefined` when anchors are off. */
interface ResolvedAnchor {
	position: NonNullable<HeadingAnchorOptions["position"]>;
	class: string | undefined;
	label: ((text: string) => string) | undefined;
	content: string | Markdown.Inline[];
}

/** Fills in the anchor defaults; a wrapping link keeps a label only when the caller wrote one. */
function resolveAnchor(option: HeadingsOptions["anchor"]): ResolvedAnchor | undefined {
	if (option === undefined || option === false) return undefined;
	let given = option === true ? {} : option;
	let position = given.position ?? "append";
	return {
		position,
		class: given.class,
		label: given.label ?? (position === "wrap" ? undefined : (text) => `Link to ${text}`),
		content: given.content ?? "#",
	};
}

/**
 * The heading with its self-link added, or `undefined` when anchors are off or a direct
 * child already links to `#id`, which is what keeps a second walk from adding another.
 */
function anchored(
	heading: Markdown.Heading,
	id: string,
	anchor: ResolvedAnchor | undefined,
): Markdown.Heading | undefined {
	if (anchor === undefined) return undefined;
	if (heading.children.some((child) => isAnchor(child, id))) return undefined;

	let attributes: Markdown.Attributes = {};
	if (anchor.class !== undefined) attributes.class = anchor.class;
	if (anchor.label !== undefined) attributes["aria-label"] = anchor.label(toPlainText(heading));

	/** The self-link around the given content. */
	function link(children: Markdown.Inline[]): Markdown.Link {
		return { type: "link", href: `#${id}`, attributes, children, position: heading.position };
	}

	if (anchor.position === "wrap") return { ...heading, children: [link(heading.children)] };

	let content: Markdown.Inline[] =
		typeof anchor.content === "string"
			? [{ type: "text", value: anchor.content, position: heading.position }]
			: anchor.content;
	let children =
		anchor.position === "prepend"
			? [link(content), ...heading.children]
			: [...heading.children, link(content)];
	return { ...heading, children };
}

/** A link pointing at the heading's own id, which is the link `anchor` adds. */
function isAnchor(node: Markdown.Inline, id: string): node is Markdown.Link {
	return node.type === "link" && node.href === `#${id}`;
}

/**
 * A heading's plain text with its self-link's symbol left out: a link standing beside
 * the text drops out, and a link wrapping the whole heading reads as the text it wraps.
 */
function headingText(heading: Markdown.Heading): string {
	let id = heading.attributes.id;
	if (typeof id !== "string") return toPlainText(heading);

	let [only] = heading.children;
	if (heading.children.length === 1 && only !== undefined && isAnchor(only, id)) {
		return toPlainText(heading);
	}

	let children = heading.children.filter((child) => !isAnchor(child, id));
	return toPlainText({ ...heading, children });
}

/**
 * Every id an author wrote on any node under this one, since an id is unique across the
 * page whichever block carries it.
 *
 * @yields Each explicit string id, depth first
 */
function* explicitIds(node: Markdown.Node): Generator<string> {
	if ("attributes" in node && typeof node.attributes?.id === "string") yield node.attributes.id;
	if (!("children" in node)) return;
	for (let child of node.children) yield* explicitIds(child);
}

/**
 * Every heading under a node in document order, the node itself included, nested ones
 * inside blockquotes, list items and tags as well as top-level ones.
 *
 * @yields Each heading, depth first
 */
function* headingsIn(node: Markdown.Node): Generator<Markdown.Heading> {
	if (node.type === "heading") {
		yield node;
		return;
	}
	if (!("children" in node)) return;
	for (let child of node.children) yield* headingsIn(child);
}
