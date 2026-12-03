/**
 * A `Markdown.walk` visitor that lifts an image written alone in a paragraph into a
 * `figure` element, with its title or alternative text as the `figcaption`. The result
 * is the same element node an allowlisted `<figure>` parses to, so every renderer draws it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Markdown } from "../index.js";

/** Where a figure's caption comes from, and what happens to a lone image with none. */
export interface FiguresOptions {
	/**
	 * `"title"` captions with the image's title, `"alt"` with its alternative text (which
	 * screen readers then hear twice), and `false` writes no caption.
	 * @default "title"
	 */
	caption?: "title" | "alt" | false;
	/**
	 * A lone image with no caption still becomes a `figure`, so every standalone image
	 * renders as the same block; `false` leaves such a paragraph as written.
	 * @default true
	 */
	unwrap?: boolean;
}

/**
 * Builds the visitor. A paragraph qualifies when, whitespace and soft breaks aside, it
 * holds one image, or one link holding one image; the link then stands in the figure
 * around the image. The paragraph's `id` and `class` move to the figure.
 *
 * @param options - The caption source and whether captionless images are lifted
 * @returns A visitor to pass to `Markdown.walk`, alone or composed with others
 * @example Markdown.walk(document, figures({ caption: "alt" }))
 */
export function figures(options: FiguresOptions = {}) {
	let source = options.caption ?? "title";
	let unwrap = options.unwrap ?? true;

	return {
		/** A paragraph holding a lone image becomes a figure; any other is handed back untouched. */
		paragraph(node) {
			let figured = loneImage(node.children);
			if (figured === undefined) return undefined;

			let caption = captionFor(figured.image, source);
			if (caption === undefined && !unwrap) return undefined;

			let children: Markdown.Inline[] = [figured.content];
			if (caption !== undefined) {
				children.push({
					type: "element",
					name: "figcaption",
					attributes: {},
					children: caption,
					position: figured.image.position,
				});
			}

			let figure: Markdown.Element = {
				type: "element",
				name: "figure",
				attributes: figureAttributes(node.attributes),
				children,
				position: node.position,
			};
			return figure;
		},
	} satisfies Markdown.Visitor;
}

/** The image a figure is made from, and the node that stands in the figure for it. */
interface LoneImage {
	image: Markdown.Image;
	/** The image itself, or the link wrapped around it. */
	content: Markdown.Image | Markdown.Link;
}

/**
 * The single image a run of inline content holds, directly or inside a link that holds
 * nothing else, once whitespace text and soft breaks are set aside.
 */
function loneImage(children: readonly Markdown.Inline[]): LoneImage | undefined {
	let [only, ...rest] = children.filter((child) => !isWhitespace(child));
	if (only === undefined || rest.length > 0) return undefined;
	if (only.type === "image") return { image: only, content: only };
	if (only.type !== "link") return undefined;

	let [inner, ...others] = only.children.filter((child) => !isWhitespace(child));
	if (inner?.type !== "image" || others.length > 0) return undefined;
	return { image: inner, content: only };
}

/** Text of spaces alone, or a soft break, which a reader never sees around a lone image. */
function isWhitespace(node: Markdown.Inline): boolean {
	if (node.type === "softBreak") return true;
	return node.type === "text" && node.value.trim() === "";
}

/**
 * The caption's content, or `undefined` when the chosen source is empty: a blank title
 * or alternative text writes no `figcaption` at all.
 */
function captionFor(
	image: Markdown.Image,
	source: FiguresOptions["caption"],
): Markdown.Inline[] | undefined {
	if (source === "title") {
		let title = image.title?.trim();
		if (title === undefined || title === "") return undefined;
		return [{ type: "text", value: title, position: image.position }];
	}

	if (source === "alt") {
		let blank = image.children.every((child) => child.type === "text" && child.value.trim() === "");
		return blank ? undefined : image.children;
	}

	return undefined;
}

/**
 * A paragraph annotation carried to the figure the way a renderer writes it on a block:
 * `id` and `class` as themselves, every other key as a `data-` attribute.
 */
function figureAttributes(attributes: Markdown.Attributes): Markdown.Attributes {
	let carried: Markdown.Attributes = {};
	for (let [key, value] of Object.entries(attributes)) {
		let name = key === "id" || key === "class" ? key : `data-${kebabCase(key)}`;
		carried[name] = value;
	}
	return carried;
}

/** An annotation key in the dashed spelling a `data-` attribute takes. */
function kebabCase(key: string): string {
	return key
		.replaceAll(/([a-z0-9])([A-Z])/g, "$1-$2")
		.replaceAll(/[\s_]+/g, "-")
		.toLowerCase();
}
