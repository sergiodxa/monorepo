/**
 * The one interface every change to the editor's behavior goes through: shortcuts, typing
 * rules, the clipboard and the value a form posts. The built-in behavior is written as extensions too, so an app keeps,
 * replaces or drops each default by what it passes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Markdown } from "@sdxc/markdown";

import type { Decoration } from "./decorations.js";
import type { NodeViewFactory } from "./dom.js";
import type { Editor } from "./editor.js";
import type { PastedNode } from "./paste.js";
import type { InputRule } from "./rules.js";
import type { EditorState } from "./state.js";

import { blocksOfSelection, removeBlocks } from "./blocks.js";
import { setLink, toggleMark } from "./format.js";
import { markdownRules } from "./rules.js";
import { isCollapsed, ordered, textblockAt } from "./state.js";

/**
 * What a shortcut does. Returning `false` lets the key through to the browser, as a
 * suggestion menu does while it is closed; anything else stops it there.
 */
export type KeyCommand = (editor: Editor) => boolean | void;

/** What a paste carries, for an extension that decides what it becomes. */
export interface PasteContext {
	/** The state the paste lands in, its selection where the content goes. */
	state: EditorState;
	text: string;
	html: string;
}

/** Where pasted, dropped or inserted files land, for an extension that takes them. */
export interface FilesContext {
	/** The state the files land in, its selection where they go: the caret, or the drop point. */
	state: EditorState;
	/** The editor they land in, which an upload finishing later changes through `amend`. */
	editor: Editor;
}

/** One way of changing how the editor responds; every field is optional. */
export interface Extension {
	/**
	 * Shortcuts by key combination, such as `Mod-b`, `Mod-Shift-z` or `Escape`, where `Mod` is
	 * Cmd or Ctrl. A later extension runs first, and `null` removes every earlier command.
	 */
	keys?: Record<string, KeyCommand | null>;
	/** Rules run in order after each typed character; the first that applies wins. */
	rules?: InputRule[];
	/** Takes a whole paste and returns the state it leaves, or `undefined` to let the next step decide. */
	paste?(context: PasteContext): EditorState | undefined;
	/**
	 * Takes files pasted, dropped or passed to `editor.insertFiles` and returns the state they
	 * leave, such as one showing a placeholder while they upload; `undefined` lets the next
	 * extension decide, and a paste or drop no extension takes carries on as before.
	 */
	files?(files: File[], context: FilesContext): EditorState | undefined;
	/** Rewrites parsed clipboard HTML before it maps to Markdown, such as dropping a word processor's wrappers. */
	pastedHTML?(node: PastedNode): PastedNode;
	/**
	 * Reads pasted plain text into blocks, with the parse options the extensions contribute; the
	 * latest extension returning blocks wins, and without one the text pastes as paragraphs.
	 */
	pastedText?(text: string, options: Markdown.Options): Markdown.Block[] | undefined;
	/** Writes copied blocks as the clipboard's plain text, in place of the text a reader sees. */
	copiedText?(blocks: Markdown.Block[]): string | undefined;
	/** Rewrites the blocks a paste produced before they are inserted. */
	pasted?(blocks: Markdown.Block[], context: PasteContext): Markdown.Block[];
	/** Runs after every change of state, for an extension that follows the selection. */
	update?(editor: Editor): void;
	/**
	 * Draws nodes by tag name or node type (`callout`, `thematicBreak`); a later extension's
	 * view for the same name wins. A view with a content element keeps the node's blocks editable.
	 */
	views?: Record<string, NodeViewFactory>;
	/**
	 * Marks drawn over the document and never saved, such as search matches or comments,
	 * recomputed from every new state and on `editor.redecorate()`.
	 */
	decorations?(state: EditorState, editor: Editor): Decoration[];
	/**
	 * Rewrites or refuses an edit made in this editor before it is shown: return the state to
	 * show, or `null` to keep the one before, as a read-only region or a length limit does.
	 */
	filter?(next: EditorState, previous: EditorState): EditorState | null;
	/**
	 * The parse options the extension needs, such as the `tags` it edits, an `html` allowlist
	 * or `crossReferences` syntaxes, passed to an extension reading pasted text; parse and render
	 * the document with {@link markdownOptions} so they apply there too. A tag holding blocks is
	 * given an empty paragraph when it arrives with none, so it stays editable.
	 */
	markdown?: Omit<Markdown.Options, "frontmatter">;
}

/** @returns The names of the tags the extensions register as holding blocks */
export function blockTagNames(extensions: readonly Extension[]): Set<string> {
	let names = extensions.flatMap((extension) =>
		Object.entries(extension.markdown?.tags ?? {})
			.filter(([, definition]) => (definition.content ?? "blocks") === "blocks")
			.map(([name]) => name),
	);
	return new Set(names);
}

/**
 * @returns `options` with every extension's parse options added, for parsing and rendering
 * the document the editor edits: tags and allowed elements merged, a name `options` already
 * defines keeping its definition, and cross-reference syntaxes after those of `options`
 * @example Markdown.parse(source, markdownOptions([...defaultExtensions(), toggles()]))
 */
export function markdownOptions(
	extensions: readonly Extension[],
	options: Markdown.Options = {},
): Markdown.Options {
	let contributed = extensions.flatMap((extension) => extension.markdown ?? []);
	let merged: Markdown.Options = {
		...options,
		tags: Object.assign({}, ...contributed.map((each) => each.tags ?? {}), options.tags),
	};
	let html = contributed.filter((each) => each.html);
	if (html.length > 0) {
		merged.html = Object.assign({}, ...html.map((each) => each.html), options.html);
	}
	let syntax = new Set([
		...(options.crossReferences ?? []),
		...contributed.flatMap((each) => each.crossReferences ?? []),
	]);
	if (syntax.size > 0) merged.crossReferences = [...syntax];
	return merged;
}

/**
 * The shortcuts the editor ships: undo and redo, and Cmd or Ctrl with B, I, E and Shift-X
 * for the marks. `Mod-u` is swallowed, since Markdown has no underline. Spread it into a
 * `keys` object to remap one key.
 *
 * @example keys: { ...defaultKeys(), "Mod-e": null }
 */
export function defaultKeys(): Record<string, KeyCommand> {
	let mark = (type: "strong" | "emphasis" | "strikethrough" | "code"): KeyCommand => {
		return (editor) => editor.run((state) => toggleMark(state, type), "format");
	};
	return {
		"Mod-z": (editor) => editor.undo(),
		"Mod-Shift-z": (editor) => editor.redo(),
		"Mod-y": (editor) => editor.redo(),
		"Mod-b": mark("strong"),
		"Mod-i": mark("emphasis"),
		"Mod-e": mark("code"),
		"Mod-Shift-x": mark("strikethrough"),
		"Mod-u": () => true,
		...blockKeys(),
	};
}

/**
 * Keys for whole blocks: Escape selects the blocks the text selection touches and returns
 * to text; with blocks selected, the arrows move or extend the selection, Backspace and
 * Delete remove the blocks, Mod-Shift and an arrow moves them, and Enter edits the last one.
 */
export function blockKeys(): Record<string, KeyCommand> {
	let step = (by: number, extend: boolean): KeyCommand => {
		return (editor) => {
			let blocks = editor.selectedBlocks;
			if (!blocks) return false;
			if (extend) return editor.selectBlocks(blocks.anchor, blocks.focus + by);
			editor.selectBlocks((by < 0 ? blocks.from : blocks.to) + by);
		};
	};
	let remove: KeyCommand = (editor) => {
		let range = editor.selectedBlocks;
		if (!range) return false;
		editor.deselectBlocks();
		editor.run((state) => removeBlocks(state, range));
	};
	let move = (by: number): KeyCommand => {
		return (editor) => {
			let range = editor.selectedBlocks;
			if (!range) return false;
			editor.moveBlocks(by < 0 ? range.from - 1 : range.to + 2);
		};
	};
	return {
		Escape: (editor) => {
			if (editor.selectedBlocks) return editor.deselectBlocks();
			let range = blocksOfSelection(editor.state.selection);
			editor.selectBlocks(range.from, range.to);
		},
		Enter: (editor) => (editor.selectedBlocks ? editor.deselectBlocks() : false),
		Backspace: remove,
		Delete: remove,
		ArrowUp: step(-1, false),
		ArrowDown: step(1, false),
		"Shift-ArrowUp": step(-1, true),
		"Shift-ArrowDown": step(1, true),
		"Mod-Shift-ArrowUp": move(-1),
		"Mod-Shift-ArrowDown": move(1),
	};
}

/** A URL pasted over selected text links that text instead of replacing it. */
export function linkOnPaste(): Extension {
	return {
		paste({ state, text }) {
			let href = text.trim();
			if (isCollapsed(state.selection) || !/^https?:\/\/\S+$/.test(href)) return undefined;
			let [from] = ordered(state.selection);
			if (textblockAt(state.document, from.path)?.type === "code") return undefined;
			return setLink(state, href);
		},
	};
}

/**
 * Everything the editor does by default: {@link defaultKeys}, the Markdown typing rules and
 * {@link linkOnPaste}. Passing `extensions` replaces it, so spread it to add to it.
 *
 * @example new Editor(document, { extensions: [...defaultExtensions(), mentions(…)] })
 */
export function defaultExtensions(): Extension[] {
	return [{ keys: defaultKeys() }, { rules: markdownRules() }, linkOnPaste()];
}

/**
 * Reads a key event as a combination in the form `keys` uses: modifiers in the order Mod,
 * Alt, Shift, then the key, a letter lowercased.
 */
export function keyName(event: KeyboardEvent): string {
	let key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
	let parts: string[] = [];
	if (event.metaKey || event.ctrlKey) parts.push("Mod");
	if (event.altKey) parts.push("Alt");
	if (event.shiftKey) parts.push("Shift");
	return [...parts, key].join("-");
}

/** @returns `name` in {@link keyName}'s order, so `Shift-Mod-Z` and `Mod-Shift-z` match */
export function normalizeKey(name: string): string {
	let parts = name.split("-");
	let key = parts.pop() ?? "";
	if (key === "" && parts.at(-1) === "") key = "-";
	let modifiers = new Set(parts.map((part) => part.toLowerCase()));
	let ordered: string[] = [];
	if (modifiers.has("mod") || modifiers.has("cmd") || modifiers.has("ctrl")) ordered.push("Mod");
	if (modifiers.has("alt")) ordered.push("Alt");
	if (modifiers.has("shift")) ordered.push("Shift");
	return [...ordered, key.length === 1 ? key.toLowerCase() : key].join("-");
}

/**
 * @returns Every extension's commands per key, the latest first, so a later extension runs
 * before an earlier one and falls through to it by returning `false`; `null` drops a key
 */
export function keymapOf(extensions: Extension[]): Map<string, KeyCommand[]> {
	let keys = new Map<string, KeyCommand[]>();
	for (let extension of extensions) {
		for (let [name, command] of Object.entries(extension.keys ?? {})) {
			let key = normalizeKey(name);
			if (command) keys.set(key, [command, ...(keys.get(key) ?? [])]);
			else keys.delete(key);
		}
	}
	return keys;
}
