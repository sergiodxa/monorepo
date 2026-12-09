/**
 * Decorations: marks drawn over the document that are not part of it, such as search matches,
 * comments or spelling. Text ranges draw through the CSS Custom Highlight API and blocks take
 * attributes, so nothing wraps the editable text and every position stays where it was.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "./state.js";
import type { Path } from "./tree.js";

import { codeLineElement, domFromPoint, textblockElement } from "./dom.js";
import { comparePoints } from "./state.js";

/**
 * A text range drawn with the highlight named `highlight`, styled with
 * `::highlight(name)`; a block that takes `attributes`, such as `data-comment`; or one line of
 * a code block, counted from 1, that takes them, such as `data-mark` on a highlighted line.
 */
export type Decoration =
	| { from: Point; to: Point; highlight: string }
	| { block: Path; attributes: Record<string, string> }
	| { block: Path; line: number; attributes: Record<string, string> };

/** The ranges one editor added to each named highlight, so it removes only its own. */
interface Drawn {
	ranges: Map<string, Range[]>;
	blocks: { element: Element; names: string[] }[];
}

/**
 * Draws one editor's decorations, replacing the ones it drew before. Highlights are shared
 * by name across the page, so two editors decorating with `search` both show.
 */
export class DecorationLayer {
	#drawn: Drawn = { ranges: new Map(), blocks: [] };

	/** Draws `decorations` into `root`, after removing what this layer drew last time. */
	draw(root: HTMLElement, decorations: Decoration[]): void {
		this.clear();
		for (let decoration of decorations) {
			if ("line" in decoration) {
				let element = codeLineElement(root, decoration.block, decoration.line);
				if (element) this.#attributes(element, decoration.attributes);
			} else if ("block" in decoration) {
				let element = root.querySelector(`[data-path="${decoration.block.join(".")}"]`);
				if (element) this.#attributes(element, decoration.attributes);
			} else this.#range(root, decoration);
		}
	}

	/** Removes everything this layer drew. */
	clear(): void {
		for (let [name, ranges] of this.#drawn.ranges) {
			let highlight = highlights()?.get(name);
			for (let range of ranges) highlight?.delete(range);
			if (highlight?.size === 0) highlights()?.delete(name);
		}
		for (let { element, names } of this.#drawn.blocks) {
			for (let name of names) element.removeAttribute(name);
		}
		this.#drawn = { ranges: new Map(), blocks: [] };
	}

	/** Sets `attributes` on a drawn block or line, recording them for the next clear. */
	#attributes(element: Element, attributes: Record<string, string>): void {
		for (let [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
		this.#drawn.blocks.push({ element, names: Object.keys(attributes) });
	}

	/** Adds the range between two points to its named highlight. */
	#range(root: HTMLElement, decoration: { from: Point; to: Point; highlight: string }): void {
		let registry = highlights();
		if (!registry) return;
		let [from, to] = [decoration.from, decoration.to].sort(comparePoints) as [Point, Point];
		let start = textblockElement(root, from.path);
		let end = textblockElement(root, to.path);
		if (!start || !end) return;
		let range = root.ownerDocument.createRange();
		range.setStart(...domFromPoint(start, from.offset));
		range.setEnd(...domFromPoint(end, to.offset));
		let highlight = registry.get(decoration.highlight);
		if (!highlight) {
			highlight = new Highlight();
			registry.set(decoration.highlight, highlight);
		}
		highlight.add(range);
		let ranges = this.#drawn.ranges.get(decoration.highlight) ?? [];
		ranges.push(range);
		this.#drawn.ranges.set(decoration.highlight, ranges);
	}
}

/** @returns The page's highlight registry, where the browser has one */
function highlights(): HighlightRegistry | undefined {
	return typeof CSS !== "undefined" && "highlights" in CSS ? CSS.highlights : undefined;
}
