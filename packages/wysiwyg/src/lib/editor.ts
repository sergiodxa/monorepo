/**
 * Runs an editor on a `contenteditable` element: every cancelable `beforeinput` becomes an
 * editing function over the state, composition is left to the browser and read back when
 * it ends, and the element is redrawn from the state after each change.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Markdown } from "@sdxc/markdown";

import type { IslandRenderer } from "./dom.js";
import type { History } from "./history.js";
import type { PastedNode } from "./paste.js";
import type { EditorState, Selection } from "./state.js";
import type { Path } from "./tree.js";

import {
	DocumentView,
	pathOf,
	placeSelection,
	rangeToSelection,
	readSelection,
	textblockElement,
	textOf,
} from "./dom.js";
import { deleteSelection, insertText, segmentable } from "./edit.js";
import { toggleChecked, toggleMark } from "./format.js";
import { createHistory, record, redo, undo } from "./history.js";
import { applyInput } from "./input.js";
import { fromHTML, fromText, insertBlocks } from "./paste.js";
import { comparePoints, isCollapsed, ordered, runsAt, settle, textblockAt } from "./state.js";
import { replaceAt, samePath } from "./tree.js";

/** The input types composition produces, which the browser applies and the editor reads back. */
const COMPOSITION_INPUTS = new Set([
	"insertCompositionText",
	"deleteCompositionText",
	"insertFromComposition",
]);

/** Input types whose target range, when the browser gives one, is what they change. */
const RANGED_INPUTS = /^(delete|insertReplacementText|insertFromDrop)/;

/** Dispatched on the editable element after an edit changes the document. */
export class WysiwygChangeEvent extends Event {
	readonly document: Markdown.Document;

	/** @param document - The document the edit produced */
	constructor(document: Markdown.Document) {
		super("wysiwyg:change", { bubbles: true });
		this.document = document;
	}
}

/**
 * Dispatched on the editable element after the selection or the marks the next text takes
 * change, so a toolbar redraws its pressed buttons from the state.
 */
export class WysiwygSelectEvent extends Event {
	readonly state: EditorState;

	/** @param state - The state holding the new selection */
	constructor(state: EditorState) {
		super("wysiwyg:select", { bubbles: true });
		this.state = state;
	}
}

declare global {
	interface HTMLElementEventMap {
		"wysiwyg:change": WysiwygChangeEvent;
		"wysiwyg:select": WysiwygSelectEvent;
	}
}

/** What an editor reads besides its element and starting state. */
export interface EditorOptions {
	/** Draws registered tags and the other nodes the editor shows as islands. */
	islands?: IslandRenderer;
	/** The tags and HTML pasted Markdown may use, which should match what the app parses with. */
	markdown?: Markdown.Options;
}

/** One editor on one element, from construction until {@link Editor.dispose}. */
export class Editor {
	readonly root: HTMLElement;
	#state: EditorState;
	#history: History = createHistory();
	#view: DocumentView;
	#options: EditorOptions;
	#composing: EditorState | undefined;
	#pointing = false;
	#controller = new AbortController();

	/**
	 * Makes `root` editable and draws `state` into it.
	 *
	 * @param root - The element to edit in; its children are replaced
	 * @param state - The starting state, from `createState`
	 * @param options - Island drawing and paste parsing
	 */
	constructor(root: HTMLElement, state: EditorState, options: EditorOptions = {}) {
		this.root = root;
		this.#state = state;
		this.#options = options;
		this.#view = new DocumentView(
			root,
			(path, node) => this.#replaceIsland(path, node),
			options.islands,
		);
		root.contentEditable = "true";
		root.setAttribute("role", "textbox");
		root.setAttribute("aria-multiline", "true");
		root.replaceChildren();
		this.#view.draw(state.document);
		let signal = this.#controller.signal;
		root.addEventListener("beforeinput", (event) => this.#beforeInput(event), { signal });
		root.addEventListener("keydown", (event) => this.#keyDown(event), { signal });
		root.addEventListener("compositionstart", () => this.#compositionStart(), { signal });
		root.addEventListener("compositionend", () => this.#compositionEnd(), { signal });
		root.addEventListener("input", (event) => this.#input(event as InputEvent), { signal });
		root.addEventListener("click", (event) => this.#click(event), { signal });
		root.ownerDocument.addEventListener("selectionchange", () => this.#selectionChange(), {
			signal,
		});
		root.addEventListener("pointerdown", () => (this.#pointing = true), { signal });
		root.ownerDocument.addEventListener("pointerup", () => (this.#pointing = false), { signal });
		root.addEventListener("focus", () => this.#focus(), { signal });
	}

	/** The current state, its selection read from the browser first. */
	get state(): EditorState {
		this.#syncSelection();
		return this.#state;
	}

	/**
	 * Applies an editing function to the current state, as a toolbar button does, and keeps
	 * the editor focused on the result.
	 *
	 * @param command - Any function from a state to the next, such as `toggleMark`
	 * @param kind - What the edit is, which decides how undo groups it
	 * @example editor.run((state) => toggleList(state, "task"))
	 */
	run(command: (state: EditorState) => EditorState, kind = "command"): void {
		this.#commit(command(this.state), kind);
		this.root.focus({ preventScroll: true });
		placeSelection(this.root, this.#state.selection);
	}

	/** Steps back to the state before the last edit. */
	undo(): void {
		let step = undo(this.#history, this.state);
		if (!step) return;
		this.#history = step.history;
		this.#show(step.state);
	}

	/** Steps forward to the state the last undo left. */
	redo(): void {
		let step = redo(this.#history, this.state);
		if (!step) return;
		this.#history = step.history;
		this.#show(step.state);
	}

	/** Stops listening and clears the element, undoing every island drawing. */
	dispose(): void {
		this.#controller.abort();
		this.#view.dispose();
		this.root.removeAttribute("contenteditable");
	}

	/** Records an edit for undo and shows it, unless it changed nothing. */
	#commit(next: EditorState, kind: string, dirty?: Path): void {
		if (next === this.#state && !dirty) return;
		this.#history = record(this.#history, this.#state, kind, Date.now());
		this.#show(next, dirty);
	}

	/** Makes `next` the state, redraws, puts the caret back and tells listeners what changed. */
	#show(next: EditorState, dirty?: Path): void {
		let previous = this.#state;
		this.#state = next;
		this.#view.draw(next.document, dirty);
		if (this.#focused()) placeSelection(this.root, next.selection);
		if (next.document !== previous.document) {
			this.root.dispatchEvent(new WysiwygChangeEvent(next.document));
		}
		this.root.dispatchEvent(new WysiwygSelectEvent(next));
	}

	/** @returns Whether the browser's focus is in the editable element */
	#focused(): boolean {
		let active = this.root.ownerDocument.activeElement;
		return active !== null && (active === this.root || this.root.contains(active));
	}

	/**
	 * Puts the editor's selection back when focus returns without a pointer, as when a toolbar
	 * popover closes or Tab comes back, since the browser moves the caret to the start then.
	 */
	#focus(): void {
		if (this.#pointing) return;
		placeSelection(this.root, this.#state.selection);
	}

	/** Takes the browser's selection into the state, which forgets marks set on a caret that moved. */
	#syncSelection(): void {
		if (this.#composing) return;
		let selection = readSelection(this.root);
		if (!selection || sameSelection(selection, this.#state.selection)) return;
		this.#state = { ...this.#state, selection, marks: null };
	}

	/** Maps one input onto an editing function, or lets composition through. */
	#beforeInput(event: InputEvent): void {
		if (this.#composing || COMPOSITION_INPUTS.has(event.inputType)) return;
		event.preventDefault();
		let state = this.state;
		let range = RANGED_INPUTS.test(event.inputType) ? event.getTargetRanges()[0] : undefined;
		let targeted = range ? rangeToSelection(this.root, range) : undefined;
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
		if (next) this.#commit(next, event.inputType);
	}

	/**
	 * Handles the shortcuts that arrive as no input type in some browsers: undo, redo, and
	 * the marks, with underline swallowed since Markdown has no underline.
	 */
	#keyDown(event: KeyboardEvent): void {
		if (event.isComposing || !(event.metaKey || event.ctrlKey) || event.altKey) return;
		let key = event.key.toLowerCase();
		let action = shortcutFor(key, event.shiftKey);
		if (!action) return;
		event.preventDefault();
		if (action === "undo") return this.undo();
		if (action === "redo") return this.redo();
		if (action === "underline") return;
		this.#commit(toggleMark(this.state, action), "format");
	}

	/** Remembers the state composition starts from, which is what its text is compared against. */
	#compositionStart(): void {
		this.#composing = this.state;
	}

	/** Reads the composed text back into the state and redraws the block it changed. */
	#compositionEnd(): void {
		let base = this.#composing;
		this.#composing = undefined;
		if (base) this.#readBack(base);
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
	#readBack(base: EditorState): void {
		let start = deleteSelection(base);
		let path = start.selection.focus.path;
		let element = textblockElement(this.root, path);
		if (!element) return this.#show(start, path);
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
		let caretInDOM = readSelection(this.root);
		let replaced: EditorState = {
			...start,
			selection: {
				anchor: { path, offset: prefix },
				focus: { path, offset: before.length - suffix },
			},
		};
		let next = inserted ? insertText(replaced, inserted) : deleteSelection(replaced);
		if (caretInDOM && isCollapsed(caretInDOM) && samePath(caretInDOM.focus.path, path)) {
			next = { ...next, selection: caretInDOM };
		}
		this.#history = record(this.#history, base, "insertText", Date.now());
		this.#show(next, path);
	}

	/** Ticks a task box, which is drawn outside the editable text. */
	#click(event: MouseEvent): void {
		let box = (event.target as Element | null)?.closest?.("[data-check]");
		if (!box) return;
		event.preventDefault();
		let item = box.closest("li[data-path]");
		if (item) this.#commit(toggleChecked(this.#state, pathOf(item)), "toggleChecked");
	}

	/** Follows the browser's selection, telling listeners when it moved. */
	#selectionChange(): void {
		if (this.#composing) return;
		let before = this.#state;
		this.#syncSelection();
		if (this.#state !== before) this.root.dispatchEvent(new WysiwygSelectEvent(this.#state));
	}

	/**
	 * Inserts a clipboard or drop: plain text into a code block, otherwise its HTML mapped to
	 * blocks, falling back to its plain text read as Markdown.
	 */
	#paste(state: EditorState, data: DataTransfer | null, kind: string): void {
		if (!data) return;
		let text = data.getData("text/plain");
		let html = data.getData("text/html");
		let [from] = ordered(state.selection);
		if (textblockAt(state.document, from.path)?.type === "code") {
			return this.#commit(insertText(state, text), kind);
		}
		let blocks = html
			? fromHTML(new DOMParser().parseFromString(html, "text/html").body as unknown as PastedNode)
			: [];
		if (blocks.length === 0) blocks = fromText(text, this.#options.markdown);
		this.#commit(insertBlocks(state, blocks), kind);
	}

	/** Writes an island's edited node over the one it drew, keeping the selection where it is. */
	#replaceIsland(path: Path, node: Markdown.Block): void {
		this.#commit(
			settle(replaceAt(this.#state.document, path, [node]), this.#state.selection),
			"island",
		);
	}
}

/** @returns What a shortcut asks for, from its key with Ctrl or Cmd held */
function shortcutFor(
	key: string,
	shift: boolean,
): "undo" | "redo" | "underline" | "strong" | "emphasis" | "strikethrough" | "code" | undefined {
	if (key === "z") return shift ? "redo" : "undo";
	if (key === "y") return "redo";
	if (key === "b") return "strong";
	if (key === "i") return "emphasis";
	if (key === "u") return "underline";
	if (key === "e") return "code";
	if (key === "x" && shift) return "strikethrough";
	return undefined;
}

/** @returns Whether two selections name the same ends */
function sameSelection(a: Selection, b: Selection): boolean {
	return comparePoints(a.anchor, b.anchor) === 0 && comparePoints(a.focus, b.focus) === 0;
}
