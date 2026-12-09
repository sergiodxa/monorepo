/**
 * The one interface every change to the editor's behavior goes through: shortcuts, typing
 * rules and paste. The built-in behavior is written as extensions too, so an app keeps,
 * replaces or drops each default by what it passes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Markdown } from "@sdxc/markdown";

import type { Editor } from "./editor.js";
import type { PastedNode } from "./paste.js";
import type { InputRule } from "./rules.js";
import type { EditorState } from "./state.js";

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
	/** Rewrites parsed clipboard HTML before it maps to Markdown, such as dropping a word processor's wrappers. */
	pastedHTML?(node: PastedNode): PastedNode;
	/** Rewrites the blocks a paste produced before they are inserted. */
	pasted?(blocks: Markdown.Block[], context: PasteContext): Markdown.Block[];
	/** Runs after every change of state, for an extension that follows the selection. */
	update?(editor: Editor): void;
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
