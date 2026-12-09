/**
 * Draws a document into a `contenteditable` root and maps between DOM positions and editor
 * points. Every textblock element carries its node path in `data-path`, and an inline
 * atom is one character, so a DOM caret and a model point name the same place.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Markdown } from "@sdxc/markdown";

import { iife } from "@sdxc/iife";

import type { Point, Selection } from "./state.js";
import type { Path } from "./tree.js";

import { comparePoints } from "./state.js";
import { isBlockTag, isContainer, isTextblock } from "./tree.js";

/** Marks an element as one character the caret steps over: an image, a break, an inline island. */
const ATOM = "data-atom";

/** Marks a `<br>` that only gives an empty line its height, and stands for no character. */
const FILLER = "data-filler";

/** Marks one line of a code block's text. */
const LINE = "data-line";

/** Marks an element that holds a textblock's text. */
const TEXTBLOCK = "data-textblock";

/**
 * Events an island keeps to itself, so an editor drawn inside one, such as a tag's own
 * content editor, never reaches the editor around it.
 */
const CONTAINED_EVENTS = [
	"beforeinput",
	"input",
	"keydown",
	"compositionstart",
	"compositionend",
	"click",
	"wysiwyg:change",
	"wysiwyg:select",
];

/**
 * Draws a node the editor shows as a non-editable island, and returns what undoes it.
 *
 * @param node - The block or inline node to draw
 * @param element - The island, already marked non-editable, to draw into
 * @param replace - Writes an edited node back in place of this one; absent for inline islands
 */
export type IslandRenderer = (
	node: Markdown.Block | Markdown.Inline,
	element: HTMLElement,
	replace?: (node: Markdown.Block) => void,
) => (() => void) | void;

/**
 * How one node draws. `dom` is the element it draws as; `content`, when given, is where the
 * editor draws the node's child blocks, or a code block's text, editable in the same selection
 * and undo as the rest, and without it the node is drawn whole. `update` takes a changed node in place, returning
 * `false` for the editor to build a new view, and `destroy` releases what the view holds.
 */
export interface NodeView {
	dom: HTMLElement;
	content?: HTMLElement;
	update?(node: Markdown.Block): boolean;
	destroy?(): void;
}

/** What a view may do back to the editor. */
export interface NodeViewContext {
	/** Writes an edited node in place of the one drawn, as an attribute field in the view does. */
	replace: (node: Markdown.Block) => void;
}

/** Builds the view for one node. */
export type NodeViewFactory = (node: Markdown.Block, context: NodeViewContext) => NodeView;

/** @returns The view a block draws with, or `undefined` for the editor's own drawing */
export type ViewLookup = (node: Markdown.Block) => NodeViewFactory | undefined;

/** @returns The name a view is registered under: a tag's name, otherwise the node's type */
export function viewKey(node: Markdown.Block): string {
	return node.type === "tag" ? node.name : node.type;
}

/** @returns A short text standing for a node with no drawing of its own */
function labelOf(node: Markdown.Block | Markdown.Inline): string {
	switch (node.type) {
		case "variable":
			return `{$${node.name}}`;
		case "crossReference":
			return node.written;
		case "footnoteReference":
			return `[^${node.identifier}]`;
		case "html":
		case "inlineHtml":
			return node.value;
		case "comment":
			return "…";
		case "tag":
		case "element":
			return `<${node.name}>`;
		default:
			return node.type;
	}
}

/** The fallback island drawing, used when the caller supplies none. */
function labelIsland(node: Markdown.Block | Markdown.Inline, element: HTMLElement): void {
	element.textContent = labelOf(node);
}

/**
 * Keeps a root's children in step with a document. A block the last draw built is reused,
 * wherever it now sits, while the document holds the same node object, which immutable
 * edits guarantee for every block they did not touch.
 */
export class DocumentView {
	readonly root: HTMLElement;
	#islands: IslandRenderer;
	#replace: (path: Path, node: Markdown.Block) => void;
	#drawn = new WeakMap<Markdown.Block, HTMLElement>();
	#used = new Set<HTMLElement>();
	#dirty = new Set<Markdown.Node>();
	#cleanups = new Map<HTMLElement, () => void>();
	#views: ViewLookup;
	#byPath = new Map<string, HTMLElement>();
	#nextByPath = new Map<string, HTMLElement>();
	#viewOf = new WeakMap<HTMLElement, { view: NodeView; factory: NodeViewFactory }>();

	/**
	 * @param root - The `contenteditable` element the document draws into
	 * @param replace - Called when a block island writes an edited node back
	 * @param islands - Draws registered tags and other nodes the editor does not edit inline
	 * @param views - The views blocks draw with, before the editor's own drawing
	 */
	constructor(
		root: HTMLElement,
		replace: (path: Path, node: Markdown.Block) => void,
		islands: IslandRenderer = labelIsland,
		views: ViewLookup = () => undefined,
	) {
		this.root = root;
		this.#replace = replace;
		this.#islands = islands;
		this.#views = views;
	}

	/**
	 * Brings the root in line with `document`, rebuilding only blocks that changed and
	 * renumbering the paths of those that moved.
	 *
	 * @param dirty - A path whose textblock and ancestors are rebuilt even when unchanged, such
	 * as a block whose DOM the browser edited during composition
	 */
	draw(document: Markdown.Document, dirty?: Path): void {
		this.#dirty.clear();
		this.#used.clear();
		this.#nextByPath = new Map();
		if (dirty) {
			let node: Markdown.Node | undefined = document;
			for (let index of dirty) {
				node = node && "children" in node ? (node.children as Markdown.Node[])[index] : undefined;
				if (node) this.#dirty.add(node);
			}
		}
		let wanted = document.children.map((block, index) => this.#block(block, [index]));
		for (let [index, element] of wanted.entries()) {
			let current = this.root.childNodes[index];
			if (current !== element) this.root.insertBefore(element, current ?? null);
		}
		while (this.root.childNodes.length > wanted.length) this.root.lastChild?.remove();
		this.#byPath = this.#nextByPath;
		for (let [element, cleanup] of this.#cleanups) {
			if (!element.isConnected) {
				cleanup();
				this.#cleanups.delete(element);
			}
		}
	}

	/**
	 * Lets the next draw keep `element` for `node`, which an island wrote back over the node
	 * it drew, so the island keeps its own state and focus while it edits.
	 */
	adopt(node: Markdown.Block, element: HTMLElement): void {
		this.#drawn.set(node, element);
	}

	/** Undoes every island drawing, for when the editor goes away. */
	dispose(): void {
		for (let cleanup of this.#cleanups.values()) cleanup();
		this.#cleanups.clear();
		this.root.replaceChildren();
	}

	/** One block's element, reused when this node was drawn before, else built with its descendants. */
	#block(block: Markdown.Block, path: Path): HTMLElement {
		let key = path.join(".");
		let cached = this.#dirty.has(block) ? undefined : this.#drawn.get(block);
		let element = cached && !this.#used.has(cached) ? cached : undefined;
		if (element) {
			if (element.getAttribute("data-path") !== key) renumber(element, path);
		} else {
			element = this.#build(block, path);
			element.setAttribute("data-path", key);
			this.#drawn.set(block, element);
		}
		this.#used.add(element);
		if (this.#viewOf.has(element)) this.#nextByPath.set(key, element);
		return element;
	}

	/** Builds a new element for one block. */
	#build(block: Markdown.Block, path: Path): HTMLElement {
		let factory = isTextblock(block) && block.type !== "code" ? undefined : this.#views(block);
		if (factory) return this.#viewed(block, path, factory);
		return iife(() => {
			switch (block.type) {
				case "paragraph":
					return this.#textblock("p", block.children);
				case "heading":
					return this.#textblock(`h${block.level}`, block.children);
				case "code":
					return this.#code(block);
				case "list":
					return this.#list(block, path);
				case "listItem":
					return this.#item(block, path);
				case "blockquote":
				case "alert": {
					let quote = create(block.type === "alert" ? "aside" : "blockquote");
					if (block.type === "alert") quote.setAttribute("data-kind", block.kind);
					for (let [index, child] of block.children.entries()) {
						quote.append(this.#block(child, [...path, index]));
					}
					return quote;
				}
				default: {
					if (!isBlockTag(block)) return this.#island(block, "div");
					let frame = create("div");
					frame.setAttribute("data-tag", block.name);
					this.#fill(frame, block.children, path);
					return frame;
				}
			}
		});
	}

	/**
	 * Draws `block` through a view, reusing the one drawn at the same path when it takes the
	 * changed node, so a view keeps its own state while the text inside it is edited.
	 */
	#viewed(block: Markdown.Block, path: Path, factory: NodeViewFactory): HTMLElement {
		let previous = this.#byPath.get(path.join("."));
		let entry = previous && !this.#used.has(previous) ? this.#viewOf.get(previous) : undefined;
		let view = entry?.factory === factory && entry.view.update?.(block) ? entry.view : undefined;
		if (!view) view = this.#createView(block, factory);
		let { dom, content } = view;
		dom.setAttribute("data-view", viewKey(block));
		if (content && isContainer(block)) this.#fill(content, block.children, path);
		if (content && block.type === "code") {
			let text = this.#code(block);
			text.setAttribute("data-path", path.join("."));
			content.replaceChildren(text);
		}
		return dom;
	}

	/** Builds a view, making only its content editable and keeping its own events to itself. */
	#createView(block: Markdown.Block, factory: NodeViewFactory): NodeView {
		let view: NodeView = factory(block, {
			replace: (next) => {
				if (view.update?.(next)) this.adopt(next, view.dom);
				this.#replace(pathOf(view.dom), next);
			},
		});
		let { dom, content } = view;
		if (content !== dom) dom.contentEditable = "false";
		if (content && content !== dom) content.contentEditable = "true";
		if (!content || !(isContainer(block) || block.type === "code")) {
			dom.setAttribute("data-island", viewKey(block));
		}
		for (let type of CONTAINED_EVENTS) {
			dom.addEventListener(type, (event) => {
				if (!content?.contains(event.target as Node | null)) event.stopPropagation();
			});
		}
		this.#viewOf.set(dom, { view, factory });
		this.#cleanups.set(dom, () => view.destroy?.());
		return view;
	}

	/** Puts the drawings of `children` into `parent` in order, moving only what is out of place. */
	#fill(parent: HTMLElement, children: Markdown.Block[], path: Path): void {
		let wanted = children.map((child, index) => this.#block(child, [...path, index]));
		for (let [index, element] of wanted.entries()) {
			let current = parent.childNodes[index];
			if (current !== element) parent.insertBefore(element, current ?? null);
		}
		while (parent.childNodes.length > wanted.length) parent.lastChild?.remove();
	}

	/** A paragraph or heading: its inline content, or a filler break when it has none. */
	#textblock(tag: string, children: Markdown.Inline[]): HTMLElement {
		let element = create(tag);
		element.setAttribute(TEXTBLOCK, "");
		for (let child of children) element.append(this.#inline(child));
		if (children.length === 0 || children.at(-1)?.type === "hardBreak") element.append(filler());
		return element;
	}

	/**
	 * A code block, each line a `[data-line]` span holding its text and the newline that ends
	 * it, so a line decoration or a stylesheet reaches one whole line, drawn inline or as a
	 * block. A filler break keeps an empty last line tall.
	 */
	#code(block: Markdown.Code): HTMLElement {
		let pre = create("pre");
		pre.setAttribute(TEXTBLOCK, "");
		if (block.language) pre.setAttribute("data-language", block.language);
		let code = create("code");
		let lines = block.content.replace(/\n$/, "").split("\n");
		for (let [index, text] of lines.entries()) {
			let line = create("span");
			line.setAttribute(LINE, "");
			let last = index === lines.length - 1;
			if (!last) line.append(`${text}\n`);
			else if (text) line.append(text);
			else line.append(filler());
			code.append(line);
		}
		pre.append(code);
		return pre;
	}

	/** A list, ordered or not, its items carrying their paths. */
	#list(block: Markdown.List, path: Path): HTMLElement {
		let list = create(block.ordered ? "ol" : "ul");
		if (block.ordered && block.start !== undefined && block.start !== 1) {
			list.setAttribute("start", String(block.start));
		}
		for (let [index, item] of block.children.entries()) {
			list.append(this.#block(item, [...path, index]));
		}
		return list;
	}

	/** A list item; a task item draws its box outside the editable text, where a click ticks it. */
	#item(block: Markdown.ListItem, path: Path): HTMLElement {
		let item = create("li");
		if (block.checked !== undefined) {
			item.setAttribute("data-task", "");
			let box = create("input") as HTMLInputElement;
			box.type = "checkbox";
			box.checked = block.checked;
			box.contentEditable = "false";
			box.setAttribute("data-check", "");
			box.setAttribute("aria-label", block.checked ? "Done" : "To do");
			item.append(box);
		}
		for (let [index, child] of block.children.entries()) {
			item.append(this.#block(child, [...path, index]));
		}
		return item;
	}

	/** One inline node as DOM, marks as their elements and atoms as one-character islands. */
	#inline(node: Markdown.Inline): Node {
		switch (node.type) {
			case "text":
				return document.createTextNode(node.value);
			case "strong":
			case "emphasis":
			case "strikethrough": {
				let tag = { strong: "strong", emphasis: "em", strikethrough: "s" }[node.type];
				let element = create(tag);
				for (let child of node.children) element.append(this.#inline(child));
				return element;
			}
			case "inlineCode": {
				let code = create("code");
				code.append(node.value);
				return code;
			}
			case "link": {
				let anchor = create("a");
				anchor.setAttribute("href", node.href);
				if (node.title) anchor.title = node.title;
				for (let child of node.children) anchor.append(this.#inline(child));
				return anchor;
			}
			case "hardBreak": {
				let br = create("br");
				br.setAttribute(ATOM, "");
				return br;
			}
			case "image": {
				let image = create("img") as HTMLImageElement;
				image.src = node.src;
				image.alt = node.children
					.map((child) => (child.type === "text" ? child.value : ""))
					.join("");
				image.setAttribute(ATOM, "");
				return image;
			}
			default:
				return this.#island(node, "span");
		}
	}

	/** A node the editor does not edit inline, drawn by the island renderer into a non-editable element. */
	#island(node: Markdown.Block | Markdown.Inline, tag: "div" | "span"): HTMLElement {
		let element = create(tag);
		element.contentEditable = "false";
		element.setAttribute("data-island", node.type === "tag" ? node.name : node.type);
		if (tag === "span") element.setAttribute(ATOM, "");
		let replace =
			tag === "div"
				? (next: Markdown.Block) => {
						this.adopt(next, element);
						this.#replace(pathOf(element), next);
					}
				: undefined;
		for (let type of CONTAINED_EVENTS) {
			element.addEventListener(type, (event) => event.stopPropagation());
		}
		let cleanup = this.#islands(node, element, replace);
		if (cleanup) this.#cleanups.set(element, cleanup);
		return element;
	}
}

/** @returns A new element in the current document */
function create(tag: string): HTMLElement {
	return document.createElement(tag);
}

/** @returns A break that holds an empty line open and counts as no character */
function filler(): HTMLElement {
	let br = create("br");
	br.setAttribute(FILLER, "");
	return br;
}

/** Rewrites the paths under `element`, which moved to `path`, keeping each descendant's own tail. */
function renumber(element: HTMLElement, path: Path): void {
	let depth = pathOf(element).length;
	let descendants = element.hasAttribute("data-island")
		? []
		: [...element.querySelectorAll<HTMLElement>("[data-path]")].filter((each) =>
				belongsTo(element, each),
			);
	for (let each of [element, ...descendants]) {
		let rest = pathOf(each).slice(depth);
		each.setAttribute("data-path", [...path, ...rest].join("."));
	}
}

/** @returns The path an element's `data-path` names */
export function pathOf(element: Element): Path {
	return (element.getAttribute("data-path") ?? "").split(".").map(Number);
}

/**
 * @returns Whether `element` is drawn by the editor that owns `scope`, rather than by an
 * editor inside one of its islands
 */
function belongsTo(scope: Element, element: Element): boolean {
	let island = element.parentElement?.closest("[data-island]");
	return !island || !scope.contains(island);
}

/**
 * @returns The textblock element at `path` under `root`, looked up inside its top-level block
 * so placing the caret costs the same in a long document as in a short one
 */
export function textblockElement(root: HTMLElement, path: Path): HTMLElement | null {
	let top = root.children[path[0] ?? -1] as HTMLElement | undefined;
	let scope = top?.getAttribute("data-path") === String(path[0]) ? top : undefined;
	if (scope?.hasAttribute(TEXTBLOCK)) return path.length === 1 ? scope : null;
	let selector = `[${TEXTBLOCK}][data-path="${path.join(".")}"]`;
	let found = [...(scope ?? root).querySelectorAll<HTMLElement>(selector)];
	return found.find((each) => belongsTo(root, each)) ?? null;
}

/** @returns The element drawing line `line` (from 1) of the code block at `path`, if drawn */
export function codeLineElement(root: HTMLElement, path: Path, line: number): Element | null {
	let block = textblockElement(root, path);
	return block?.querySelectorAll(`[${LINE}]`)[line - 1] ?? null;
}

/** @returns Whether `node` is an element the caret steps over as one character */
function isAtom(node: Node): node is Element {
	return node.nodeType === Node.ELEMENT_NODE && (node as Element).hasAttribute(ATOM);
}

/** @returns Whether `node` is a break that stands for no character */
function isFiller(node: Node): boolean {
	return (
		node.nodeType === Node.ELEMENT_NODE &&
		(node as Element).localName === "br" &&
		!(node as Element).hasAttribute(ATOM)
	);
}

/** @returns How many characters `node` stands for */
function lengthOf(node: Node): number {
	if (node.nodeType === Node.TEXT_NODE) return (node as Text).data.length;
	if (isAtom(node)) return 1;
	if (isFiller(node) || node.nodeType !== Node.ELEMENT_NODE) return 0;
	let total = 0;
	for (let child of node.childNodes) total += lengthOf(child);
	return total;
}

/**
 * @returns The text a textblock element holds, each atom as an object replacement character,
 * which is what composition reads back and compares
 */
export function textOf(node: Node): string {
	if (node.nodeType === Node.TEXT_NODE) return (node as Text).data;
	if (isAtom(node)) return "￼";
	if (isFiller(node) || node.nodeType !== Node.ELEMENT_NODE) return "";
	let text = "";
	for (let child of node.childNodes) text += textOf(child);
	return text;
}

/** @returns The model point a DOM position names, or `undefined` when it is in no textblock */
export function pointFromDOM(root: HTMLElement, node: Node, offset: number): Point | undefined {
	let start = node.nodeType === Node.ELEMENT_NODE ? (node as Element) : node.parentElement;
	let block = start?.closest(`[${TEXTBLOCK}]`);
	if (!block || !root.contains(block) || !belongsTo(root, block)) return undefined;
	return { path: pathOf(block), offset: offsetIn(block, node, offset) };
}

/** Counts the characters in `block` before the DOM position (`target`, `targetOffset`). */
function offsetIn(block: Node, target: Node, targetOffset: number): number {
	let total = 0;
	let visit = (node: Node): boolean => {
		if (node === target) {
			if (node.nodeType === Node.TEXT_NODE) total += targetOffset;
			else if (isAtom(node)) total += targetOffset > 0 ? 1 : 0;
			else
				for (let index = 0; index < targetOffset; index++)
					total += lengthOf(node.childNodes[index] as Node);
			return true;
		}
		if (node.nodeType === Node.TEXT_NODE) {
			total += (node as Text).data.length;
			return false;
		}
		if (isAtom(node)) {
			if (node.contains(target)) return true;
			total += 1;
			return false;
		}
		for (let child of node.childNodes) if (visit(child)) return true;
		return false;
	};
	visit(block);
	return total;
}

/** @returns The DOM position of a character offset inside a textblock element */
export function domFromPoint(block: HTMLElement, offset: number): [Node, number] {
	let remaining = offset;
	let last: [Node, number] = [block, 0];
	let found: [Node, number] | undefined;
	let visit = (node: Node): boolean => {
		if (node.nodeType === Node.TEXT_NODE) {
			let data = (node as Text).data;
			let length = data.length;
			if (remaining < length || (remaining === length && !data.endsWith("\n"))) {
				found = [node, remaining];
				return true;
			}
			remaining -= length;
			last = [node, length];
			return false;
		}
		if (isFiller(node) && remaining === 0) {
			let parent = node.parentNode as Node;
			found = [parent, Array.prototype.indexOf.call(parent.childNodes, node) as number];
			return true;
		}
		if (isAtom(node)) {
			let parent = node.parentNode as Node;
			let index = Array.prototype.indexOf.call(parent.childNodes, node) as number;
			if (remaining === 0) {
				found = [parent, index];
				return true;
			}
			remaining -= 1;
			last = [parent, index + 1];
			return false;
		}
		for (let child of node.childNodes) if (visit(child)) return true;
		return false;
	};
	visit(block);
	return found ?? last;
}

/** Puts the browser's selection on a model selection, when both ends are drawn. */
export function placeSelection(root: HTMLElement, selection: Selection): void {
	let anchorBlock = textblockElement(root, selection.anchor.path);
	let focusBlock = textblockElement(root, selection.focus.path);
	let native = root.ownerDocument.getSelection();
	if (!anchorBlock || !focusBlock || !native) return;
	let [anchorNode, anchorOffset] = domFromPoint(anchorBlock, selection.anchor.offset);
	let [focusNode, focusOffset] = domFromPoint(focusBlock, selection.focus.offset);
	native.setBaseAndExtent(anchorNode, anchorOffset, focusNode, focusOffset);
}

/**
 * @returns Where `point` draws in the viewport: a zero-width caret box, or the start of its
 * block's line when the browser gives a collapsed range no box, as in an empty paragraph
 */
export function rectAt(root: HTMLElement, point: Point): DOMRect | undefined {
	let block = textblockElement(root, point.path);
	if (!block) return undefined;
	let [node, offset] = domFromPoint(block, point.offset);
	let range = root.ownerDocument.createRange();
	range.setStart(node, offset);
	range.collapse(true);
	let box = range.getClientRects()[0];
	if (box) return new DOMRect(box.left, box.top, 0, box.height);
	let line = block.getBoundingClientRect();
	let height = Number.parseFloat(getComputedStyle(block).lineHeight) || line.height;
	return new DOMRect(line.left, line.top, 0, Math.min(height, line.height));
}

/** @returns The box around everything `selection` covers, or its caret box when collapsed */
export function selectionRect(root: HTMLElement, selection: Selection): DOMRect | undefined {
	let [from, to] = [selection.anchor, selection.focus].sort(comparePoints);
	if (!from || !to) return undefined;
	let start = rectAt(root, from);
	if (!start || (from.offset === to.offset && from.path.join() === to.path.join())) return start;
	let fromBlock = textblockElement(root, from.path);
	let toBlock = textblockElement(root, to.path);
	if (!fromBlock || !toBlock) return start;
	let range = root.ownerDocument.createRange();
	range.setStart(...domFromPoint(fromBlock, from.offset));
	range.setEnd(...domFromPoint(toBlock, to.offset));
	return range.getBoundingClientRect();
}

/** @returns The model selection the browser's selection names, if both ends sit in textblocks */
export function readSelection(root: HTMLElement): Selection | undefined {
	let native = root.ownerDocument.getSelection();
	if (!native?.anchorNode || !native.focusNode) return undefined;
	let anchor = pointFromDOM(root, native.anchorNode, native.anchorOffset);
	let focus = pointFromDOM(root, native.focusNode, native.focusOffset);
	return anchor && focus ? { anchor, focus } : undefined;
}

/** @returns The model range a `StaticRange` names, as a selection from its start to its end */
export function rangeToSelection(root: HTMLElement, range: StaticRange): Selection | undefined {
	let anchor = pointFromDOM(root, range.startContainer, range.startOffset);
	let focus = pointFromDOM(root, range.endContainer, range.endOffset);
	return anchor && focus ? { anchor, focus } : undefined;
}

/** @returns A caret at the viewport point (`x`, `y`), as a drop there lands, when it falls in a textblock */
export function selectionAtPoint(root: HTMLElement, x: number, y: number): Selection | undefined {
	let position = root.ownerDocument.caretPositionFromPoint(x, y);
	let point = position && pointFromDOM(root, position.offsetNode, position.offset);
	return point ? { anchor: point, focus: point } : undefined;
}

/** @returns The index of the top-level block holding `target`, when it is inside `root` */
export function topLevelIndex(root: HTMLElement, target: EventTarget | null): number | undefined {
	let node = target instanceof Node ? target : null;
	while (node && node.parentNode !== root) node = node.parentNode;
	if (!node) return undefined;
	let index = [...root.children].indexOf(node as Element);
	return index === -1 ? undefined : index;
}

/**
 * The drawn blocks in `range` as HTML for another app's paste: each block as it shows, islands
 * included, with the editor's own `data-*`, editing and inline style attributes removed.
 */
export function blocksHTML(root: HTMLElement, range: { from: number; to: number }): string {
	return [...root.children]
		.slice(range.from, range.to + 1)
		.map((element) => {
			let copy = element.cloneNode(true) as Element;
			for (let filler of copy.querySelectorAll(`[${FILLER}]`)) filler.remove();
			for (let each of [copy, ...copy.querySelectorAll("*")]) {
				for (let name of each.getAttributeNames()) {
					if (/^(data-|aria-|contenteditable$|style$|role$|tabindex$)/.test(name)) {
						each.removeAttribute(name);
					}
				}
			}
			return copy.outerHTML;
		})
		.join("");
}
