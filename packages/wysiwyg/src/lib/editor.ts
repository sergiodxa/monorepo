/**
 * The editor as one object: it holds the state and its history, applies editing functions,
 * and once attached to a `contenteditable` element maps that element's input onto them and
 * redraws it, so any framework renders the element and drives the same instance.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Markdown } from "@sdxc/markdown";

import { iife } from "@sdxc/iife";

import type { BlockRange, BlockSelection } from "./blocks.js";
import type { Decoration } from "./decorations.js";
import type { IslandRenderer, ViewLookup } from "./dom.js";
import type { Extension, KeyCommand } from "./extension.js";
import type { History } from "./history.js";
import type { PastedNode } from "./paste.js";
import type { Patch } from "./patch.js";
import type { InputRule } from "./rules.js";
import type { EditorState, Point, Selection } from "./state.js";
import type { Path } from "./tree.js";

import {
	BLOCKS_MIME_TYPE,
	blocksJSON,
	blocksOfSelection,
	blocksText,
	moveBlocks,
	readBlocksJSON,
	removeBlocks,
	selectedContent,
	selectionOverBlocks,
} from "./blocks.js";
import { DecorationLayer } from "./decorations.js";
import {
	blocksHTML,
	DocumentView,
	pathOf,
	placeSelection,
	topLevelIndex,
	viewKey,
	rangeToSelection,
	rectAt,
	readSelection,
	selectionAtPoint,
	selectionRect,
	textblockElement,
	textOf,
} from "./dom.js";
import { deleteSelection, insertText, segmentable } from "./edit.js";
import { TypedEventTarget } from "./events.js";
import {
	blockTagNames,
	defaultExtensions,
	keyName,
	keymapOf,
	markdownOptions,
} from "./extension.js";
import { toggleChecked } from "./format.js";
import { createHistory, rebase, record, redo, undo } from "./history.js";
import { findBlock, withBlockId } from "./ids.js";
import { applyInput } from "./input.js";
import { fromHTML, fromText, insertBlocks } from "./paste.js";
import { applyPatch, diff, mapSelection, transform } from "./patch.js";
import { applyInputRules } from "./rules.js";
import { runsOf } from "./runs.js";
import {
	caret,
	comparePoints,
	createState,
	isCollapsed,
	ordered,
	runsAt,
	settle,
	textblockAt,
} from "./state.js";
import { fillTags, isTextblock, NO_POSITION, nodeAt, replaceAt, samePath } from "./tree.js";

/** The input types composition produces, which the browser applies and the editor reads back. */
const COMPOSITION_INPUTS = new Set([
	"insertCompositionText",
	"deleteCompositionText",
	"insertFromComposition",
]);

/** Input types whose target range, when the browser gives one, is what they change. */
const RANGED_INPUTS = /^(delete|insertReplacementText|insertFromDrop)/;

/** What {@link Editor.clear} leaves: one empty paragraph, which normalizing an empty document adds. */
const EMPTY_DOCUMENT: Markdown.Document = { type: "document", children: [], position: NO_POSITION };

/** Sets the ARIA state `name` to `"true"` while `on`, and removes it otherwise. */
function setFlag(element: HTMLElement, name: string, on: boolean): void {
	if (on) element.setAttribute(name, "true");
	else element.removeAttribute(name);
}

/** @returns The HTML of what `range` holds, for another app's paste */
function rangeHTML(range: Range): string {
	let holder = range.startContainer.ownerDocument?.createElement("div");
	if (!holder) return "";
	holder.append(range.cloneContents());
	return holder.innerHTML;
}

/** A patch that arrived while text was being composed, with the documents on either side. */
interface Step {
	before: Markdown.Document;
	patch: Patch;
	after: Markdown.Document;
}

/** @returns `selection` carried through each step in turn, as it lands in the last document */
function mapThrough(selection: Selection, steps: readonly Step[]): Selection {
	let mapped = selection;
	for (let step of steps) mapped = mapSelection(mapped, step.before, step.patch, step.after);
	return mapped;
}

/** Dispatched on the editor after an edit changes the document. */
export class EditorChangeEvent extends Event {
	readonly document: Markdown.Document;
	/** What the edit changed, ready to send to other copies of the document. */
	readonly patch: Patch;
	/**
	 * Who made the edit: `undefined` for one made in this editor (typing, a command, an undo),
	 * otherwise the origin given to `apply`, so a sync layer sends on only its own edits.
	 */
	readonly origin: string | undefined;

	/**
	 * @param document - The document the edit produced
	 * @param patch - The patch from the previous document to this one
	 * @param origin - Where the patch came from, when it came through `apply`
	 */
	constructor(document: Markdown.Document, patch: Patch, origin?: string) {
		super("change");
		this.document = document;
		this.patch = patch;
		this.origin = origin;
	}
}

/**
 * Dispatched on the editor after the selection or the marks the next text takes change, so a
 * toolbar redraws its pressed buttons from the state.
 */
export class EditorSelectEvent extends Event {
	readonly state: EditorState;

	/** @param state - The state holding the new selection */
	constructor(state: EditorState) {
		super("select");
		this.state = state;
	}
}

/** Types for {@link Editor}. */
export namespace Editor {
	/** What an editor reads besides its document. */
	export interface Options {
		/** The tags and HTML pasted Markdown may use, which should match what the app parses with. */
		markdown?: Markdown.Options;
		/**
		 * How the editor responds to keys, typing and paste. Replaces the defaults, so spread
		 * `defaultExtensions()` to keep them.
		 *
		 * @default defaultExtensions()
		 */
		extensions?: Extension[];
	}

	/** What {@link Editor.attach} draws with and how long the element stays attached. */
	export interface AttachOptions {
		/** Draws registered tags and the other nodes the editor shows as islands. */
		islands?: IslandRenderer;
		/** Views for the nodes no extension draws, as a drawing component supplies for tags. */
		views?: ViewLookup;
		/** Detaches the element when it aborts. */
		signal?: AbortSignal;
	}

	/** The events an editor dispatches. */
	export interface EventMap {
		change: EditorChangeEvent;
		select: EditorSelectEvent;
	}
}

/**
 * One editor: the document, the selection and the undo history, changed through `run`, and
 * drawn into at most one element at a time through `attach`. Listen for `change` and
 * `select` on the instance; a server or a test drives it without ever attaching it.
 *
 * @example let editor = new Editor(document); editor.run((state) => toggleMark(state, "strong"));
 */
export class Editor extends TypedEventTarget<Editor.EventMap> {
	readonly options: Editor.Options;
	#state: EditorState;
	#history: History = createHistory();
	#root: HTMLElement | undefined;
	#view: DocumentView | undefined;
	#composing: EditorState | undefined;
	#composedOver: Step[] = [];
	#blocks: { anchor: number; focus: number } | undefined;
	#decorations = new DecorationLayer();
	#sources = new Set<(state: EditorState) => Decoration[]>();
	#painted: Element[] = [];
	#caretBlocks: Element[] = [];
	#pointing = false;
	#controller: AbortController | undefined;
	#extensions: Extension[];
	#keys: Map<string, KeyCommand[]>;
	#rules: InputRule[];
	#readOnly = false;
	#disabled = false;
	#locked: HTMLElement[] = [];

	/**
	 * @param document - The document to start from; the selection starts at its beginning
	 * @param options - How pasted Markdown parses
	 */
	constructor(document: Markdown.Document, options: Editor.Options = {}) {
		super();
		this.options = options;
		this.#extensions = options.extensions ?? defaultExtensions();
		this.#state = createState(fillTags(document, blockTagNames(this.#extensions)));
		this.#keys = keymapOf(this.#extensions);
		this.#rules = this.#extensions.flatMap((extension) => extension.rules ?? []);
	}

	/** The element the editor is drawn into, while it is attached. */
	get root(): HTMLElement | undefined {
		return this.#root;
	}

	/**
	 * Makes `root` editable and draws the document into it, replacing its children. Attaching
	 * another element first detaches the current one, so the instance edits one element at a time.
	 */
	attach(root: HTMLElement, options: Editor.AttachOptions = {}): void {
		this.detach();
		let controller = new AbortController();
		this.#controller = controller;
		this.#root = root;
		let views = new Map(
			this.#extensions.flatMap((extension) => Object.entries(extension.views ?? {})),
		);
		this.#view = new DocumentView(
			root,
			(path, node) => this.#replaceIsland(path, node),
			options.islands,
			(node) => views.get(viewKey(node)) ?? options.views?.(node),
		);
		root.setAttribute("role", "textbox");
		root.setAttribute("aria-multiline", "true");
		root.replaceChildren();
		this.#view.draw(this.#state.document);
		this.#applyMode();
		this.redecorate();
		let signal = controller.signal;
		options.signal?.addEventListener("abort", () => this.#release(controller), { signal });
		root.addEventListener("beforeinput", (event) => this.#beforeInput(event), { signal });
		root.addEventListener("keydown", (event) => this.#keyDown(event), { signal });
		root.addEventListener("compositionstart", () => this.#compositionStart(), { signal });
		root.addEventListener("compositionend", () => this.#compositionEnd(), { signal });
		root.addEventListener("input", (event) => this.#input(event as InputEvent), { signal });
		root.addEventListener("click", (event) => this.#click(event), { signal });
		root.ownerDocument.addEventListener("selectionchange", () => this.#selectionChange(), {
			signal,
		});
		root.addEventListener("pointerdown", (event) => this.#pointerDown(event), { signal });
		root.addEventListener("copy", (event) => this.#copy(event, false), { signal });
		root.addEventListener("cut", (event) => this.#copy(event, true), { signal });
		root.addEventListener("paste", (event) => this.#pasteFiles(event), { signal });
		root.addEventListener("dragover", (event) => this.#dragOverFiles(event), { signal });
		root.addEventListener("drop", (event) => this.#dropFiles(event), { signal });
		root.ownerDocument.addEventListener("pointerup", () => (this.#pointing = false), { signal });
		root.addEventListener("focus", () => this.#focus(), { signal });
	}

	/** Stops editing the attached element and clears it, undoing every island drawing. */
	detach(): void {
		if (this.#controller) this.#release(this.#controller);
	}

	/** The current state, its selection read from the browser first. */
	get state(): EditorState {
		this.#syncSelection();
		return this.#state;
	}

	/**
	 * Applies an editing function to the current state, as a toolbar button does, and keeps
	 * the attached element focused on the result.
	 *
	 * @param command - Any function from a state to the next, such as `toggleMark`
	 * @param kind - What the edit is, which decides how undo groups it
	 * @example editor.run((state) => toggleList(state, "task"))
	 */
	run(command: (state: EditorState) => EditorState, kind = "command"): void {
		if (!this.editable) return;
		this.#commit(command(this.state), kind);
		this.#refocus();
	}

	/** Whether the document holds nothing but one empty paragraph, as a new or cleared editor does. */
	get isEmpty(): boolean {
		let blocks = this.#state.document.children;
		let only = blocks[0];
		return blocks.length === 1 && only?.type === "paragraph" && runsOf(only).length === 0;
	}

	/**
	 * Empties the document as one undo step, with the caret in the empty paragraph and focus
	 * kept, as a chat composer does once its message went. It works while read-only too.
	 *
	 * @example form.addEventListener("submit", () => setTimeout(() => editor.clear()));
	 */
	clear(): void {
		this.reset(EMPTY_DOCUMENT);
	}

	/**
	 * Replaces the whole document as one undo step, with the caret at its start, for loading
	 * another draft into the same editor. It works while read-only, as a form reset does.
	 */
	reset(document: Markdown.Document): void {
		this.#blocks = undefined;
		let next = createState(fillTags(document, blockTagNames(this.#extensions)));
		this.#commit(next, "reset", undefined, true);
		this.#refocus();
	}

	/**
	 * Whether the writer can only read and select: typing, keys, paste, drop, commands and
	 * block moves are refused, while copy, `apply` and `amend` still work. The element stays
	 * focusable and carries `aria-readonly`.
	 */
	get readOnly(): boolean {
		return this.#readOnly;
	}

	set readOnly(value: boolean) {
		if (value === this.#readOnly) return;
		this.#readOnly = value;
		this.#applyMode();
	}

	/**
	 * Refuses every edit as {@link readOnly} does, leaves the element out of the tab order and
	 * marks it `aria-disabled`, as a disabled form control is.
	 */
	get disabled(): boolean {
		return this.#disabled;
	}

	set disabled(value: boolean) {
		if (value === this.#disabled) return;
		this.#disabled = value;
		this.#applyMode();
	}

	/** Whether the writer may edit: neither {@link readOnly} nor {@link disabled}. */
	get editable(): boolean {
		return !this.#readOnly && !this.#disabled;
	}

	/** Puts focus and the selection back in the attached element after a command, while it is editable. */
	#refocus(): void {
		if (!this.#root || !this.editable) return;
		this.#root.focus({ preventScroll: true });
		this.#placeSelection();
	}

	/**
	 * Writes the editing mode onto the attached element: `contenteditable`, the ARIA state and
	 * the tab order, and locks every field and editable area drawn inside it while it reads only.
	 */
	#applyMode(): void {
		let root = this.#root;
		if (!root) return;
		root.contentEditable = this.editable ? "true" : "false";
		setFlag(root, "aria-readonly", this.#readOnly && !this.#disabled);
		setFlag(root, "aria-disabled", this.#disabled);
		if (this.#readOnly && !this.#disabled) root.tabIndex = 0;
		else root.removeAttribute("tabindex");
		if (this.editable) this.#unlock();
		else this.#lock(root);
	}

	/**
	 * Takes editing away from what islands and views drew inside `root`, their editable areas
	 * and form fields, remembering each so {@link #unlock} gives back only what it took.
	 */
	#lock(root: HTMLElement): void {
		this.#locked = this.#locked.filter((element) => element.isConnected);
		let found = root.querySelectorAll<HTMLElement>(
			'[contenteditable="true"], input, select, textarea, button',
		);
		for (let element of found) {
			if (element.isContentEditable && element.contentEditable === "true") {
				element.contentEditable = "false";
			} else if ("disabled" in element && !element.disabled) {
				(element as HTMLInputElement).disabled = true;
			} else continue;
			this.#locked.push(element);
		}
	}

	/** Gives back the editing {@link #lock} took. */
	#unlock(): void {
		for (let element of this.#locked) {
			if ("disabled" in element) (element as HTMLInputElement).disabled = false;
			else element.contentEditable = "true";
		}
		this.#locked = [];
	}

	/**
	 * The top-level blocks selected as units, as Escape or a block handle selects them, or
	 * `undefined` while the selection is text. While blocks are selected the state's text
	 * selection spans them, so a command such as `setBlockType` applies to all of them.
	 */
	get selectedBlocks(): BlockSelection | undefined {
		let blocks = this.#blocks;
		if (!blocks) return undefined;
		let from = Math.min(blocks.anchor, blocks.focus);
		let to = Math.max(blocks.anchor, blocks.focus);
		return { ...blocks, from, to };
	}

	/**
	 * Selects top-level blocks as units, from `anchor` to `focus`, which Shift and the arrow
	 * keys then extend. Indices past either end are clamped.
	 */
	selectBlocks(anchor: number, focus = anchor): void {
		let last = this.#state.document.children.length - 1;
		let clamp = (index: number): number => Math.max(0, Math.min(index, last));
		this.#blocks = { anchor: clamp(anchor), focus: clamp(focus) };
		let selection = selectionOverBlocks(this.#state, this.selectedBlocks as BlockSelection);
		if (selection) this.#state = { ...this.#state, selection, marks: null };
		this.#placeSelection();
		this.#selected();
	}

	/** Returns to a text selection, a caret at the end of the last block that was selected. */
	deselectBlocks(): void {
		let blocks = this.#blocks;
		if (!blocks) return;
		this.#blocks = undefined;
		let selection = selectionOverBlocks(this.#state, { from: blocks.focus, to: blocks.focus });
		if (selection) this.#state = { ...this.#state, selection: caret(selection.focus) };
		this.#placeSelection();
		this.#selected();
	}

	/**
	 * Moves the selected blocks, or the block holding the caret, to stand before the block
	 * at `target`, keeping them selected; a target past the last block moves them to the end.
	 */
	moveBlocks(target: number): void {
		if (!this.editable) return;
		let range = this.selectedBlocks ?? blocksOfSelection(this.state.selection);
		let moved = moveBlocks(this.#state, range, target);
		if (moved.state === this.#state) return;
		let wasSelected = this.#blocks !== undefined;
		this.#blocks = undefined;
		this.#commit(moved.state, "moveBlocks");
		if (wasSelected) this.selectBlocks(moved.range.from, moved.range.to);
		else this.#placeSelection();
	}

	/**
	 * The document as a form posts it: the tree as JSON with positions left out, which a server
	 * checks with `@sdxc/markdown/schema` and turns into Markdown when it stores Markdown.
	 */
	serialize(document: Markdown.Document = this.#state.document): string {
		return JSON.stringify(document, (key, value: unknown) =>
			key === "position" ? undefined : value,
		);
	}

	/**
	 * Writes the blocks in `range` to a clipboard or drag: as JSON under {@link BLOCKS_MIME_TYPE}
	 * for an editor to paste whole, as `text/html` while attached, and as plain text, which an
	 * extension's `copiedText` may write instead, such as Markdown.
	 */
	writeClipboard(data: DataTransfer, range: BlockRange): void {
		let blocks = this.#state.document.children.slice(range.from, range.to + 1);
		let text: string | undefined;
		for (let extension of [...this.#extensions].reverse()) {
			text ??= extension.copiedText?.(blocks);
		}
		data.setData(BLOCKS_MIME_TYPE, blocksJSON(this.#state, range));
		data.setData("text/plain", text ?? blocksText(blocks));
		let html = this.#root && blocksHTML(this.#root, range);
		if (html) data.setData("text/html", html);
	}

	/** @returns Where `point` draws in the viewport, while the editor is attached */
	rectAt(point: Point): DOMRect | undefined {
		return this.#root && rectAt(this.#root, point);
	}

	/** @returns The viewport box around the selection, for placing a toolbar over it */
	selectionRect(): DOMRect | undefined {
		return this.#root && selectionRect(this.#root, this.#state.selection);
	}

	/**
	 * Applies a patch made elsewhere, such as by another person editing the same document.
	 * The selection keeps its place in the text, undo still takes back only this editor's
	 * edits, and `change` carries `origin`. An input method composing elsewhere keeps composing.
	 *
	 * @param patch - A patch written against the current document
	 * @param options - Where the patch came from
	 * @throws {RangeError} When the patch names a place the document does not have
	 * @example socket.onmessage = (event) => editor.apply(JSON.parse(event.data), { origin: "server" });
	 */
	apply(patch: Patch, options: { origin?: string } = {}): void {
		let before = this.state;
		let document = applyPatch(before.document, patch);
		let selection = mapSelection(before.selection, before.document, patch, document);
		this.#history = rebase(this.#history, patch);
		if (this.#composing) this.#keepComposition({ before: before.document, patch, after: document });
		this.#show({ document, selection, marks: before.marks }, undefined, options.origin ?? "remote");
	}

	/**
	 * The id of the block at `path`, given to it now when it has none, for a comment, a link
	 * or anything else that must keep pointing at the block. Giving an id is an edit other
	 * copies of the document receive, and one undo leaves in place.
	 *
	 * @example let id = editor.blockId(editor.state.selection.focus.path.slice(0, 1));
	 */
	blockId(path: Path): string {
		let { state, id } = withBlockId(this.state, path);
		if (state !== this.#state) this.#settleQuietly(state);
		return id;
	}

	/** @returns Where the block with `id` is now, or `undefined` once it is gone */
	findBlock(id: string): Path | undefined {
		return findBlock(this.#state.document, id);
	}

	/**
	 * Applies an edit that stays out of undo, as a finished upload swapping its URL in:
	 * `change` reports it as this editor's own, so collaborators and the posted value see it,
	 * and every undo step is rebased over it, so undo still takes back only the user's edits.
	 *
	 * @example editor.amend((state) => mapImages(state, (image) => ({ ...image, src: url })))
	 */
	amend(command: (state: EditorState) => EditorState): void {
		let next = command(this.state);
		if (next.document !== this.#state.document) this.#settleQuietly(next);
	}

	/**
	 * Hands files to the extensions' `files` at the selection, as an "Insert image" button
	 * does with a file input's files, and keeps the element focused on the result.
	 *
	 * @returns Whether an extension took them
	 * @example input.addEventListener("change", () => editor.insertFiles([...(input.files ?? [])]));
	 */
	insertFiles(files: File[]): boolean {
		if (!this.editable) return false;
		let taken = this.#takeFiles(this.state, files);
		if (taken && this.#root) {
			this.#root.focus({ preventScroll: true });
			this.#placeSelection();
		}
		return taken;
	}

	/** Shows an edit that stays out of undo, folding it into the history like a remote one. */
	#settleQuietly(next: EditorState): void {
		let patch = diff(this.#state.document, next.document);
		this.#history = rebase(this.#history, patch);
		this.#show(next);
	}

	/** Runs the extensions' `files` in order with `state`, committing what the first one returns. */
	#takeFiles(state: EditorState, files: File[]): boolean {
		if (files.length === 0) return false;
		let context = { state, editor: this };
		for (let extension of this.#extensions) {
			let next = extension.files?.(files, context);
			if (!next) continue;
			this.#blocks = undefined;
			this.#commit(next, "insertFiles");
			return true;
		}
		return false;
	}

	/** Gives pasted files to the extensions, ahead of the text and HTML the clipboard also holds. */
	#pasteFiles(event: ClipboardEvent): void {
		let files = [...(event.clipboardData?.files ?? [])];
		if (this.#blocks || files.length === 0 || !this.editable) return;
		if (this.#takeFiles(this.state, files)) event.preventDefault();
	}

	/** Lets files dragged from outside drop here while an extension takes files. */
	#dragOverFiles(event: DragEvent): void {
		if (!event.dataTransfer?.types.includes("Files") || !this.editable) return;
		if (!this.#extensions.some((extension) => "files" in extension)) return;
		event.preventDefault();
		event.dataTransfer.dropEffect = "copy";
	}

	/** Gives dropped files to the extensions, with the selection at the drop point. */
	#dropFiles(event: DragEvent): void {
		let files = [...(event.dataTransfer?.files ?? [])];
		let root = this.#root;
		if (files.length === 0 || !root || !this.editable) return;
		let selection = selectionAtPoint(root, event.clientX, event.clientY);
		let state = selection ? { ...this.#state, selection, marks: null } : this.state;
		if (!this.#takeFiles(state, files)) return;
		event.preventDefault();
		root.focus({ preventScroll: true });
		this.#placeSelection();
	}

	/** Steps back to the state before the last edit. */
	undo(): void {
		if (!this.editable) return;
		let step = undo(this.#history, this.state);
		if (!step) return;
		this.#history = step.history;
		this.#show(step.state);
	}

	/** Steps forward to the state the last undo left. */
	redo(): void {
		if (!this.editable) return;
		let step = redo(this.#history, this.state);
		if (!step) return;
		this.#history = step.history;
		this.#show(step.state);
	}

	/** Ends the attachment `controller` started, unless a later attach already replaced it. */
	#release(controller: AbortController): void {
		if (controller !== this.#controller) return;
		controller.abort();
		this.#decorations.clear();
		this.#unlock();
		this.#view?.dispose();
		this.#root?.removeAttribute("contenteditable");
		this.#controller = undefined;
		this.#view = undefined;
		this.#root = undefined;
		this.#composing = undefined;
		this.#composedOver = [];
	}

	/**
	 * Records an edit for undo and shows it, unless it changed nothing. While the editor reads
	 * only, it draws the current state back instead, unless `force` says the edit is the app's.
	 */
	#commit(next: EditorState, kind: string, dirty?: Path, force = false): void {
		if (!force && !this.editable) return this.#refuse(dirty);
		if (next === this.#state && !dirty) return;
		let filtered = this.#filter(next);
		if (!filtered) return this.#refuse(dirty);
		this.#history = record(this.#history, this.#state, filtered, kind, Date.now());
		this.#show(filtered, dirty);
	}

	/**
	 * Runs an edit through every extension's filter in order, each seeing what the one before
	 * left, and normalizes a rewritten result.
	 *
	 * @returns The state to show, or `null` when a filter refused the edit
	 */
	#filter(next: EditorState): EditorState | null {
		let previous = this.#state;
		let result = next;
		for (let extension of this.#extensions) {
			if (!extension.filter) continue;
			let filtered = extension.filter(result, previous);
			if (filtered === null) return null;
			result = filtered;
		}
		return result === next ? next : settle(result.document, result.selection, result.marks);
	}

	/** Draws the current state over a refused edit, discarding what the browser already changed. */
	#refuse(dirty?: Path): void {
		this.#view?.draw(this.#state.document, dirty);
		if (this.#root && this.#focused(this.#root)) this.#placeSelection();
	}

	/**
	 * Draws the extensions' decorations again, for when what they depend on changes outside
	 * the editor, such as a search query; every edit and selection change redraws them anyway.
	 */
	redecorate(): void {
		let root = this.#root;
		if (!root) return;
		let state = this.#state;
		let decorations = this.#extensions.flatMap(
			(extension) => extension.decorations?.(state, this) ?? [],
		);
		for (let source of this.#sources) decorations.push(...source(state));
		this.#decorations.draw(root, decorations);
	}

	/**
	 * Draws what `source` returns for every state beside the extensions' decorations, until
	 * `signal` aborts, for something that decorates an editor it did not create, such as a
	 * search box or the people editing beside you.
	 */
	decorate(
		source: (state: EditorState) => Decoration[],
		options: { signal?: AbortSignal } = {},
	): void {
		if (options.signal?.aborted) return;
		this.#sources.add(source);
		options.signal?.addEventListener(
			"abort",
			() => {
				this.#sources.delete(source);
				this.redecorate();
			},
			{ once: true },
		);
		this.redecorate();
	}

	/** Makes `next` the state, redraws, puts the caret back and tells listeners what changed. */
	#show(next: EditorState, dirty?: Path, origin?: string): void {
		let previous = this.#state;
		this.#state = next;
		this.#view?.draw(next.document, dirty);
		if (this.#root && !this.editable) this.#lock(this.#root);
		if (this.#blocks && next.document !== previous.document) {
			this.#blocks = mapBlocks(this.#blocks, previous.document, next);
		}
		if (this.#root && !this.#composing && this.#focused(this.#root)) this.#placeSelection();
		else this.#paintBlocks();
		if (next.document !== previous.document) {
			let patch = diff(previous.document, next.document);
			this.dispatchEvent(new EditorChangeEvent(next.document, patch, origin));
		}
		this.redecorate();
		this.dispatchEvent(new EditorSelectEvent(next));
		for (let extension of this.#extensions) extension.update?.(this);
	}

	/** @returns Whether the browser's focus is in the editable element */
	#focused(root: HTMLElement): boolean {
		let active = root.ownerDocument.activeElement;
		return active !== null && (active === root || root.contains(active));
	}

	/**
	 * Puts the editor's selection back when focus returns without a pointer, as when a toolbar
	 * popover closes or Tab comes back, since the browser moves the caret to the start then.
	 */
	#focus(): void {
		if (this.#pointing || !this.#root) return;
		this.#placeSelection();
	}

	/**
	 * Puts the state's selection into the element; while blocks are selected it marks them
	 * and keeps focus, so the keys still reach the editor, and the browser's caret is ignored.
	 */
	#placeSelection(): void {
		let root = this.#root;
		if (!root) return;
		this.#paintBlocks();
		if (!this.#blocks) return placeSelection(root, this.#state.selection);
		if (!this.#focused(root)) root.focus({ preventScroll: true });
	}

	/**
	 * Marks the selected top-level elements with `data-block-selected`, and the element with
	 * `data-blocks-selected` while any are, for styles that hide the caret then.
	 */
	#paintBlocks(): void {
		let root = this.#root;
		if (!root) return;
		let range = this.selectedBlocks;
		root.toggleAttribute("data-blocks-selected", range !== undefined);
		let selected = range ? [...root.children].slice(range.from, range.to + 1) : [];
		for (let element of this.#painted) {
			if (!selected.includes(element)) element.removeAttribute("data-block-selected");
		}
		for (let element of selected) element.setAttribute("data-block-selected", "");
		this.#painted = selected;
		this.#paintCaret();
	}

	/**
	 * Marks the top-level elements the selection starts and ends in with `data-caret`, so
	 * styles can keep rendering them in full, as an input method needs where it composes.
	 */
	#paintCaret(): void {
		let root = this.#root;
		if (!root) return;
		let { anchor, focus } = this.#state.selection;
		let indices = new Set([anchor.path[0], focus.path[0]]);
		let marked = [...indices].flatMap((index) => {
			let element = index === undefined ? undefined : root.children[index];
			return element ? [element] : [];
		});
		for (let element of this.#caretBlocks) {
			if (!marked.includes(element)) element.removeAttribute("data-caret");
		}
		for (let element of marked) {
			if (!element.hasAttribute("data-caret")) element.setAttribute("data-caret", "");
		}
		this.#caretBlocks = marked;
	}

	/** Tells listeners and extensions the selection changed. */
	#selected(): void {
		this.#paintCaret();
		this.dispatchEvent(new EditorSelectEvent(this.#state));
		for (let extension of this.#extensions) extension.update?.(this);
	}

	/** Selects blocks with Shift held, or leaves block selection for the text clicked into. */
	#pointerDown(event: PointerEvent): void {
		this.#pointing = true;
		let root = this.#root;
		if (!this.#blocks || !root) return;
		let index = topLevelIndex(root, event.target);
		if (event.shiftKey && index !== undefined) {
			event.preventDefault();
			this.selectBlocks(this.#blocks.anchor, index);
			return;
		}
		this.#blocks = undefined;
		this.#paintBlocks();
		this.#selected();
	}

	/**
	 * Copies selected blocks with {@link writeClipboard}, or text selected within one line with
	 * its inline nodes kept, and removes what it copied on cut.
	 */
	#copy(event: ClipboardEvent, cut: boolean): void {
		let data = event.clipboardData;
		if (!data || (cut && !this.editable)) return;
		let range = this.selectedBlocks;
		if (!range) return this.#copyText(event, data, cut);
		event.preventDefault();
		this.writeClipboard(data, range);
		if (!cut) return;
		this.#blocks = undefined;
		this.run((state) => removeBlocks(state, range));
	}

	/**
	 * Copies selected text as the blocks it covers under {@link BLOCKS_MIME_TYPE}, beside the
	 * browser's own HTML and text, so a paste into an editor keeps formatting, lists and pills
	 * across paragraphs while other apps read the HTML. A selection inside code copies as text.
	 */
	#copyText(event: ClipboardEvent, data: DataTransfer, cut: boolean): void {
		let state = this.state;
		let [from, to] = ordered(state.selection);
		if (isCollapsed(state.selection)) return;
		if (samePath(from.path, to.path) && textblockAt(state.document, from.path)?.type === "code") {
			return;
		}
		let blocks = selectedContent(state);
		let selection = this.#root?.ownerDocument.getSelection();
		let html = selection && selection.rangeCount > 0 ? rangeHTML(selection.getRangeAt(0)) : "";
		event.preventDefault();
		data.setData(BLOCKS_MIME_TYPE, blocksJSON(state, blocks));
		data.setData("text/plain", selection?.toString() || blocksText(blocks));
		if (html) data.setData("text/html", html);
		if (cut) this.run(deleteSelection);
	}

	/** Takes the browser's selection into the state, which forgets marks set on a caret that moved. */
	#syncSelection(): void {
		if (this.#composing || this.#blocks || !this.#root) return;
		let selection = readSelection(this.#root);
		if (!selection || sameSelection(selection, this.#state.selection)) return;
		this.#state = { ...this.#state, selection, marks: null };
	}

	/** Maps one input onto an editing function, or lets composition through. */
	#beforeInput(event: InputEvent): void {
		if (this.#composing || COMPOSITION_INPUTS.has(event.inputType)) return;
		event.preventDefault();
		if (this.#blocks || !this.editable) return;
		let state = this.state;
		let range = RANGED_INPUTS.test(event.inputType) ? event.getTargetRanges()[0] : undefined;
		let targeted = range && this.#root ? rangeToSelection(this.#root, range) : undefined;
		if (targeted && (!isCollapsed(targeted) || event.inputType === "insertFromDrop")) {
			state = { ...state, selection: targeted };
		}
		switch (event.inputType) {
			case "historyUndo":
				return this.undo();
			case "historyRedo":
				return this.redo();
			case "insertFromPaste":
			case "insertFromPasteAsQuotation":
			case "insertFromDrop":
				return this.#paste(state, event.dataTransfer, event.inputType);
			case "insertReplacementText": {
				let text = event.data ?? event.dataTransfer?.getData("text/plain") ?? "";
				return this.#commit(insertText(state, text), event.inputType);
			}
		}
		if (targeted && !isCollapsed(targeted) && event.inputType.startsWith("delete")) {
			return this.#commit(deleteSelection(state), event.inputType);
		}
		let next = applyInput(state, { inputType: event.inputType, data: event.data });
		if (!next) return;
		this.#commit(next, event.inputType);
		if (event.inputType === "insertText") this.#applyRules();
	}

	/** Runs the typing rules over the text just typed, as an undo step of its own that returns the typed characters. */
	#applyRules(): void {
		let ruled = applyInputRules(this.#state, this.#rules);
		if (ruled) this.#commit(ruled, "inputRule");
	}

	/**
	 * Runs the extensions' shortcut for the key, the latest extension first, stopping the
	 * browser unless every command for it lets the key through.
	 */
	#keyDown(event: KeyboardEvent): void {
		if (event.isComposing || !this.editable) return;
		let commands = this.#keys.get(keyName(event));
		if (!commands) return;
		for (let command of commands) {
			if (command(this) === false) continue;
			event.preventDefault();
			return;
		}
	}

	/** Remembers the state composition starts from, which is what its text is compared against. */
	#compositionStart(): void {
		this.#composing = this.state;
		this.#composedOver = [];
	}

	/**
	 * Reads the composed text back into the state, mapped over any patch that arrived while it
	 * was composed, redraws the block it changed and runs the input rules over it.
	 */
	#compositionEnd(): void {
		let base = this.#composing;
		this.#composing = undefined;
		if (!base) return;
		let before = this.#state;
		this.#readBack(base, this.#composedOver);
		this.#composedOver = [];
		if (this.#state !== before) this.#applyRules();
	}

	/**
	 * Records a patch that arrived mid-composition and keeps the element being composed in the
	 * page, since the browser ends a composition whose text node is replaced; the block draws
	 * with both changes once the composition ends.
	 */
	#keepComposition(step: Step): void {
		let path = this.#composingPath();
		this.#composedOver.push(step);
		let root = this.#root;
		let element = root && textblockElement(root, path);
		let moved = mapThrough(caret({ path, offset: 0 }), [step]).focus.path;
		let node = nodeAt(step.after, moved);
		if (element && node && isTextblock(node)) this.#view?.adopt(node, element);
	}

	/** @returns Where the textblock being composed sits in the current document */
	#composingPath(): Path {
		let base = this.#composing as EditorState;
		let start = deleteSelection(base).selection.focus;
		return mapThrough(caret(start), this.#composedOver).focus.path;
	}

	/** Reads back any change the browser made without a cancelable `beforeinput` first. */
	#input(event: InputEvent): void {
		if (this.#composing || event.isComposing) return;
		this.#readBack(this.#state);
	}

	/**
	 * Compares the DOM text of the block the selection started in with its text in `base`,
	 * and applies the difference as typing, so whatever the browser composed lands in the
	 * tree with the marks the text before it carries.
	 */
	#readBack(base: EditorState, steps: readonly Step[] = []): void {
		let start = deleteSelection(base);
		let path = start.selection.focus.path;
		let current = mapThrough(caret(start.selection.focus), steps).focus.path;
		let root = this.#root;
		let element = root && textblockElement(root, current);
		if (!root || !element) return this.#show(steps.length > 0 ? this.#state : start, current);
		let before = segmentable(runsAt(start.document, path));
		let after = textOf(element);
		let prefix = 0;
		while (prefix < before.length && prefix < after.length && before[prefix] === after[prefix]) {
			prefix++;
		}
		let suffix = 0;
		while (
			suffix < before.length - prefix &&
			suffix < after.length - prefix &&
			before[before.length - 1 - suffix] === after[after.length - 1 - suffix]
		) {
			suffix++;
		}
		let inserted = after.slice(prefix, after.length - suffix).replaceAll("￼", "");
		let range: Selection = {
			anchor: { path, offset: prefix },
			focus: { path, offset: before.length - suffix },
		};
		let replaced = iife((): EditorState => {
			if (steps.length === 0) return { ...start, selection: range };
			if (!isCollapsed(base.selection)) {
				let selection = mapThrough(base.selection, steps);
				return { ...deleteSelection({ ...this.#state, selection }), marks: base.marks };
			}
			return { ...this.#state, marks: base.marks, selection: mapThrough(range, steps) };
		});
		let next = inserted ? insertText(replaced, inserted) : deleteSelection(replaced);
		let caretInDOM = steps.length === 0 ? readSelection(root) : null;
		if (caretInDOM && isCollapsed(caretInDOM) && samePath(caretInDOM.focus.path, path)) {
			next = { ...next, selection: caretInDOM };
		}
		let filtered = this.editable ? this.#filter(next) : null;
		if (!filtered) return this.#refuse(current);
		let previous = steps.length === 0 ? base : this.#state;
		this.#history = record(this.#history, previous, filtered, "insertText", Date.now());
		this.#show(filtered, current);
	}

	/** Ticks a task box, which is drawn outside the editable text. */
	#click(event: MouseEvent): void {
		let box = (event.target as Element | null)?.closest?.("[data-check]");
		if (!box) return;
		event.preventDefault();
		let item = box.closest("li[data-path]");
		if (item && this.editable)
			this.#commit(toggleChecked(this.#state, pathOf(item)), "toggleChecked");
	}

	/** Follows the browser's selection, telling listeners when it moved. */
	#selectionChange(): void {
		if (this.#composing) return;
		let before = this.#state;
		this.#syncSelection();
		if (this.#state !== before) this.dispatchEvent(new EditorSelectEvent(this.#state));
	}

	/**
	 * Inserts a clipboard or drop: plain text into a code block, otherwise blocks an editor
	 * copied, then its HTML mapped to blocks, then its plain text as an extension reads it or
	 * as paragraphs.
	 */
	#paste(state: EditorState, data: DataTransfer | null, kind: string): void {
		if (!data) return;
		let context = { state, text: data.getData("text/plain"), html: data.getData("text/html") };
		let [from] = ordered(state.selection);
		if (textblockAt(state.document, from.path)?.type === "code") {
			return this.#commit(insertText(state, context.text), kind);
		}
		for (let extension of this.#extensions) {
			let handled = extension.paste?.(context);
			if (handled) return this.#commit(handled, kind);
		}
		let blocks = readBlocksJSON(data.getData(BLOCKS_MIME_TYPE) || "null");
		if (blocks.length === 0 && context.html) {
			let node = new DOMParser().parseFromString(context.html, "text/html")
				.body as unknown as PastedNode;
			for (let extension of this.#extensions) node = extension.pastedHTML?.(node) ?? node;
			blocks = fromHTML(node);
		}
		if (blocks.length === 0) blocks = this.#readText(context.text);
		for (let extension of this.#extensions) blocks = extension.pasted?.(blocks, context) ?? blocks;
		this.#commit(insertBlocks(state, blocks), kind);
	}

	/** Pasted plain text as the latest extension with `pastedText` reads it, or as paragraphs. */
	#readText(text: string): Markdown.Block[] {
		let options = markdownOptions(this.#extensions, this.options.markdown);
		for (let extension of [...this.#extensions].reverse()) {
			let blocks = extension.pastedText?.(text, options);
			if (blocks) return blocks;
		}
		return fromText(text);
	}

	/** Writes an island's edited node over the one it drew, keeping the selection where it is. */
	#replaceIsland(path: Path, node: Markdown.Block): void {
		this.#commit(
			settle(replaceAt(this.#state.document, path, [node]), this.#state.selection),
			"island",
		);
	}
}

/** @returns Whether two selections name the same ends */
function sameSelection(a: Selection, b: Selection): boolean {
	return comparePoints(a.anchor, b.anchor) === 0 && comparePoints(a.focus, b.focus) === 0;
}

/**
 * Carries selected blocks across an edit: each end follows its block past blocks added or
 * removed before it, and an end whose block the edit replaced takes the top-level block its
 * text selection is in now.
 */
function mapBlocks(
	blocks: { anchor: number; focus: number },
	before: Markdown.Document,
	next: EditorState,
): { anchor: number; focus: number } | undefined {
	let patch = diff(before, next.document);
	let fallback = blocksOfSelection(next.selection);
	let follow = (index: number, otherwise: number): number => {
		let moved = transform([{ op: "remove", path: `/children/${index}` }], patch)[0];
		return moved ? Number(moved.path.split("/")[2]) : otherwise;
	};
	let forward = blocks.anchor <= blocks.focus;
	let anchor = follow(blocks.anchor, forward ? fallback.from : fallback.to);
	let focus = follow(blocks.focus, forward ? fallback.to : fallback.from);
	let count = next.document.children.length;
	if (anchor >= count || focus >= count) return undefined;
	return { anchor, focus };
}
