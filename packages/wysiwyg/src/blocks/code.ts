/**
 * Code blocks edited the way a post shows them: a header naming the file and the language,
 * buttons that mark the selected lines, line marks drawn on their lines and syntax colors
 * painted from a tokenizer loaded on first use. Every setting is an attribute of the fence.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Markdown } from "@sdxc/markdown";

import type { Decoration } from "../lib/decorations.js";
import type { NodeView, NodeViewContext } from "../lib/dom.js";
import type { Editor } from "../lib/editor.js";
import type { Extension } from "../lib/extension.js";

import { followLineMarks, lineAt, markLines, markOf, sharedMark } from "../lib/code.js";
import { pointFromDOM } from "../lib/dom.js";
import { textblocks } from "../lib/tree.js";

/** One painted run of source, the shape `@sdxc/highlight`'s `tokenize` returns. */
export interface CodeToken {
	type: string;
	value: string;
}

/** Paints `code` as `language`; an unknown language returns one plain run. */
export type CodeTokenizer = (code: string, language: string) => readonly CodeToken[];

/** A line mark the header offers: the attribute listing its lines and the button's name. */
export interface CodeLineMark {
	name: string;
	label: string;
}

/** The header's strings; English unless an app passes its own. */
export interface CodeBlocksLabels {
	language: string;
	/** The language option that leaves the fence without one. */
	plain: string;
	title: string;
	/** The name of the group holding the mark buttons. */
	marks: string;
}

/** How code blocks are edited. */
export interface CodeBlocksOptions {
	/**
	 * The languages the picker offers, as a fence names them; a block in any other keeps its
	 * own, offered beside these.
	 * @default []
	 */
	languages?: readonly { value: string; label: string }[];
	/**
	 * The attributes the title field edits: the first one a block carries, or the first of
	 * these on a block carrying none.
	 * @default ["title"]
	 */
	title?: readonly string[];
	/**
	 * The marks a line takes, each an attribute listing line numbers from 1. A line listed by
	 * several draws with the last.
	 * @default highlight, add and remove
	 */
	marks?: readonly CodeLineMark[];
	/**
	 * Loads the tokenizer that paints each block, once, when the first code block is drawn;
	 * each run is drawn with the highlight `code-<type>`, styled with `::highlight(code-keyword)`.
	 * @example tokenizer: async () => (await import("@sdxc/highlight")).tokenize
	 */
	tokenizer?: () => Promise<CodeTokenizer>;
	labels?: Partial<CodeBlocksLabels>;
}

/** The marks a post's fences use: a highlighted line, and a diff's added and removed lines. */
const DEFAULT_MARKS: readonly CodeLineMark[] = [
	{ name: "highlight", label: "Highlight" },
	{ name: "add", label: "Added" },
	{ name: "remove", label: "Removed" },
];

/** The header's English strings. */
const DEFAULT_LABELS: CodeBlocksLabels = {
	language: "Language",
	plain: "Plain text",
	title: "File name",
	marks: "Mark lines",
};

/** A block's paint for one content and language, reused until either changes. */
interface Painted {
	key: string;
	decorations: Decoration[];
}

/**
 * Draws code blocks as a `figure[data-view=code]`: a `figcaption` with a title field, a
 * language picker and a button per line mark, above the editable code, whose lines take
 * `data-mark`. Style the parts by their `data-slot`; every edit is one undo step.
 *
 * @example new Editor(doc, { extensions: [...defaultExtensions(), codeBlocks({ title: ["path", "title"] })] })
 */
export function codeBlocks(options: CodeBlocksOptions = {}): Extension {
	let marks = options.marks ?? DEFAULT_MARKS;
	let names = marks.map((mark) => mark.name);
	let settings: ViewSettings = {
		languages: options.languages ?? [],
		title: options.title ?? ["title"],
		marks,
		labels: { ...DEFAULT_LABELS, ...options.labels },
	};
	let tokenize: CodeTokenizer | undefined;
	let loading = false;
	let painted = new Map<string, Painted>();

	/** Starts loading the tokenizer, and draws every block again once it arrives. */
	function load(editor: Editor): void {
		if (loading || !options.tokenizer) return;
		loading = true;
		void options.tokenizer().then((loaded) => {
			tokenize = loaded;
			editor.redecorate();
		});
	}

	/** One block's syntax colors, painted again only when its text or language changed. */
	function paint(path: number[], block: Markdown.Code, next: Map<string, Painted>): Decoration[] {
		if (!tokenize || !block.language) return [];
		let id = path.join(".");
		let key = `${block.language}\u0000${block.content}`;
		let cached = painted.get(id);
		let entry =
			cached?.key === key ? cached : { key, decorations: tokenDecorations(path, block, tokenize) };
		next.set(id, entry);
		return entry.decorations;
	}

	return {
		views: { code: (node, context) => codeView(node as Markdown.Code, context, settings) },
		filter: (next, previous) => followLineMarks(next, previous, names),
		decorations(state, editor) {
			let found: Decoration[] = [];
			let next = new Map<string, Painted>();
			for (let { path, node } of textblocks(state.document)) {
				if (node.type !== "code") continue;
				load(editor);
				found.push(...lineDecorations(path, node, names), ...paint(path, node, next));
			}
			painted = next;
			return found;
		},
	};
}

/** `data-mark` on every marked line of `block`, with the mark the line draws with. */
function lineDecorations(path: number[], block: Markdown.Code, marks: string[]): Decoration[] {
	let lines = block.content.replace(/\n$/, "").split("\n").length;
	let found: Decoration[] = [];
	for (let line = 1; line <= lines; line++) {
		let mark = markOf(block, line, marks);
		if (mark) found.push({ block: path, line, attributes: { "data-mark": mark } });
	}
	return found;
}

/** A highlight per painted run that is not plain text, named `code-<type>`. */
function tokenDecorations(
	path: number[],
	block: Markdown.Code,
	tokenize: CodeTokenizer,
): Decoration[] {
	let found: Decoration[] = [];
	let offset = 0;
	for (let token of tokenize(block.content.replace(/\n$/, ""), block.language ?? "")) {
		let end = offset + token.value.length;
		if (token.type !== "plain" && token.value.trim() !== "") {
			found.push({
				from: { path, offset },
				to: { path, offset: end },
				highlight: `code-${token.type}`,
			});
		}
		offset = end;
	}
	return found;
}

/** What every code block's header is built from. */
interface ViewSettings {
	languages: readonly { value: string; label: string }[];
	title: readonly string[];
	marks: readonly CodeLineMark[];
	labels: CodeBlocksLabels;
}

/**
 * A code block's frame, kept while its text changes. The mark buttons read the selection
 * inside the block, and keep it there when pressed.
 */
function codeView(node: Markdown.Code, context: NodeViewContext, settings: ViewSettings): NodeView {
	let current = node;
	let controller = new AbortController();
	let signal = controller.signal;
	let names = settings.marks.map((mark) => mark.name);

	let dom = document.createElement("figure");
	dom.setAttribute("data-code-block", "");
	let header = document.createElement("figcaption");
	header.setAttribute("data-slot", "code-header");

	let title = document.createElement("input");
	title.type = "text";
	title.autocomplete = "off";
	title.spellcheck = false;
	title.setAttribute("data-slot", "code-title");
	title.setAttribute("aria-label", settings.labels.title);
	title.placeholder = settings.labels.title;

	let language = document.createElement("select");
	language.setAttribute("data-slot", "code-language");
	language.setAttribute("aria-label", settings.labels.language);

	let group = document.createElement("span");
	group.setAttribute("role", "group");
	group.setAttribute("data-slot", "code-marks");
	group.setAttribute("aria-label", settings.labels.marks);
	let buttons = settings.marks.map((mark) => {
		let button = document.createElement("button");
		button.type = "button";
		button.textContent = mark.label;
		button.setAttribute("data-slot", "code-mark");
		button.setAttribute("data-mark", mark.name);
		button.addEventListener("mousedown", (event) => event.preventDefault(), { signal });
		button.addEventListener("click", () => toggle(mark.name), { signal });
		group.append(button);
		return button;
	});

	let content = document.createElement("div");
	content.setAttribute("data-slot", "code-content");
	header.append(title, language, group);
	dom.append(header, content);

	/** The lines the selection covers, when both of its ends sit in this block. */
	function selected(): { from: number; to: number } | undefined {
		let native = dom.ownerDocument.getSelection();
		if (!native?.anchorNode || !native.focusNode) return undefined;
		let anchor = pointFromDOM(content, native.anchorNode, native.anchorOffset);
		let focus = pointFromDOM(content, native.focusNode, native.focusOffset);
		if (!anchor || !focus) return undefined;
		let [from, to] = [anchor.offset, focus.offset].sort((a, b) => a - b) as [number, number];
		return { from: lineAt(current.content, from), to: lineAt(current.content, to) };
	}

	/** Shows which mark the selected lines share, and disables the buttons outside the block. */
	function showMarks(): void {
		let lines = selected();
		let shared = lines && sharedMark(current, lines.from, lines.to, names);
		for (let button of buttons) {
			button.disabled = !lines;
			button.setAttribute("aria-pressed", String(shared === button.getAttribute("data-mark")));
		}
	}

	/** Marks the selected lines with `name`, or clears them when they all carry it already. */
	function toggle(name: string): void {
		let lines = selected();
		if (!lines) return;
		let shared = sharedMark(current, lines.from, lines.to, names);
		let mark = shared === name ? null : name;
		context.replace(markLines(current, lines.from, lines.to, mark, names));
	}

	/** The attribute the title field edits on `block`. */
	function titleAttribute(block: Markdown.Code): string {
		return settings.title.find((name) => name in block.attributes) ?? settings.title[0] ?? "title";
	}

	title.addEventListener(
		"change",
		() => {
			let name = titleAttribute(current);
			let attributes = { ...current.attributes };
			let value = title.value.trim();
			if ((current.attributes[name] ?? "") === value) return;
			if (value === "") delete attributes[name];
			else attributes[name] = value;
			context.replace({ ...current, attributes });
		},
		{ signal },
	);
	title.addEventListener(
		"keydown",
		(event) => {
			if (event.key !== "Enter") return;
			event.preventDefault();
			title.dispatchEvent(new Event("change"));
		},
		{ signal },
	);
	language.addEventListener(
		"change",
		() => {
			let next: Markdown.Code = { ...current, language: language.value };
			if (language.value === "") delete next.language;
			context.replace(next);
		},
		{ signal },
	);
	dom.ownerDocument.addEventListener("selectionchange", showMarks, { signal });

	/** Brings the header in line with `block`. */
	function show(block: Markdown.Code): void {
		current = block;
		let value = block.attributes[titleAttribute(block)];
		let text = typeof value === "string" ? value : "";
		if (title.value !== text && dom.ownerDocument.activeElement !== title) title.value = text;
		let choices = [{ value: "", label: settings.labels.plain }, ...settings.languages];
		if (block.language && !choices.some((choice) => choice.value === block.language)) {
			choices.push({ value: block.language, label: block.language });
		}
		language.replaceChildren(...choices.map((choice) => new Option(choice.label, choice.value)));
		language.value = block.language ?? "";
		if (block.language) dom.setAttribute("data-language", block.language);
		else dom.removeAttribute("data-language");
		showMarks();
	}

	show(current);
	return {
		dom,
		content,
		update(next) {
			if (next.type !== "code") return false;
			show(next);
			return true;
		},
		destroy: () => controller.abort(),
	};
}
