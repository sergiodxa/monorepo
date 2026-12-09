/**
 * Code blocks in a live editor: drawn through their view with one element per line, their
 * text edited in place, the header's fields and mark buttons writing the fence's annotation
 * as undoable edits, and syntax colors painted once the tokenizer loads.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Markdown } from "@sdxc/markdown";
import { afterEach, describe, expect, test } from "vitest";
import { cdp } from "vitest/browser";

import type { CodeTokenizer } from "./blocks.js";

import { codeBlocks } from "./blocks.js";

import type { Extension } from "./index.js";

import { defaultExtensions, Editor } from "./index.js";

/** A fence as a post writes one: a file name and added and removed lines. */
const FENCE =
	'```ts {% path="vite.config.ts" add={[2]} remove={[1]} %}\nlet a = 1;\nlet b = 2;\n```\n';

/** Paints every `let` as a keyword, enough to see a run drawn as a highlight. */
const LET_TOKENIZER: CodeTokenizer = (code) =>
	code.split(/(let)/).map((value) => ({ type: value === "let" ? "keyword" : "plain", value }));

let cleanup: (() => void) | undefined;

afterEach(() => {
	cleanup?.();
	cleanup = undefined;
});

/** Attaches an editor over `source` with code blocks set up as a blog would. */
function mount(source: string, extension: Extension = codeBlocks({ title: ["path", "title"] })) {
	let parsed = Markdown.parse(source);
	if (parsed.status !== "success") throw new Error("The fixture does not parse");
	let editor = new Editor(parsed.data.document, {
		extensions: [...defaultExtensions(), extension],
	});
	let root = document.createElement("div");
	document.body.append(root);
	let controller = new AbortController();
	editor.attach(root, { signal: controller.signal });
	cleanup = () => {
		controller.abort();
		root.remove();
	};
	/** @returns The document as saved Markdown */
	let markdown = (): string => {
		let saved = Markdown.stringify(editor.state.document);
		if (saved.status !== "success") throw new Error("The document does not save");
		return saved.data;
	};
	return { editor, root, markdown };
}

/** @returns The element of line `line` (from 1) of the first code block */
function line(root: HTMLElement, number: number): HTMLElement {
	let found = root.querySelectorAll<HTMLElement>("[data-line]")[number - 1];
	if (!found) throw new Error(`No line ${number}`);
	return found;
}

/** Selects from `from` characters into line `start` to `to` characters into line `end`. */
function select(root: HTMLElement, start: number, from: number, end: number, to: number): void {
	root.focus();
	let anchor = line(root, start).firstChild as Text;
	let focus = line(root, end).firstChild as Text;
	getSelection()?.setBaseAndExtent(anchor, from, focus, to);
	document.dispatchEvent(new Event("selectionchange"));
}

/** Types `text` at the caret through the browser, one character at a time. */
async function type(text: string): Promise<void> {
	for (let character of text) await cdp().send("Input.insertText", { text: character });
}

/** Changes a field the way a person does, firing the event its view listens for. */
function change(field: HTMLInputElement | HTMLSelectElement, value: string): void {
	field.value = value;
	field.dispatchEvent(new Event("change", { bubbles: true }));
}

/** @returns The view's part named `slot` */
function part<Element extends HTMLElement>(root: HTMLElement, slot: string): Element {
	let found = root.querySelector<Element>(`[data-slot="${slot}"]`);
	if (!found) throw new Error(`No ${slot}`);
	return found;
}

describe("codeBlocks", () => {
	test("draws a fence's file name, language and line marks", () => {
		let { root } = mount(FENCE);
		expect(part<HTMLInputElement>(root, "code-title").value).toBe("vite.config.ts");
		expect(part<HTMLSelectElement>(root, "code-language").value).toBe("ts");
		expect(line(root, 1).getAttribute("data-mark")).toBe("remove");
		expect(line(root, 2).getAttribute("data-mark")).toBe("add");
		expect(root.querySelector("[data-view=code]")?.getAttribute("contenteditable")).toBe("false");
	});

	test("edits the code in place and keeps the view", async () => {
		let { root, markdown } = mount(FENCE);
		let view = root.querySelector("[data-view=code]");
		select(root, 2, 10, 2, 10);
		await type(" // b");
		expect(markdown()).toContain("let b = 2; // b\n```");
		expect(root.querySelector("[data-view=code]")).toBe(view);
		expect(line(root, 2).getAttribute("data-mark")).toBe("add");
	});

	test("moves a line's mark along when a line is typed above it", async () => {
		let { root, markdown } = mount(FENCE);
		select(root, 1, 0, 1, 0);
		await cdp().send("Input.dispatchKeyEvent", {
			type: "keyDown",
			key: "Enter",
			code: "Enter",
			text: "\r",
			windowsVirtualKeyCode: 13,
		});
		await cdp().send("Input.dispatchKeyEvent", { type: "keyUp", key: "Enter", code: "Enter" });
		expect(markdown()).toBe(
			'```ts {% path="vite.config.ts" add={[3]} remove={[2]} %}\n\nlet a = 1;\nlet b = 2;\n```\n',
		);
	});

	test("writes the language and the file name from the header, each one undo step", () => {
		let { editor, root, markdown } = mount(FENCE);
		change(part<HTMLSelectElement>(root, "code-language"), "");
		change(part<HTMLInputElement>(root, "code-title"), "vite.config.js");
		expect(markdown()).toBe(
			'```{% path="vite.config.js" add={[2]} remove={[1]} %}\nlet a = 1;\nlet b = 2;\n```\n',
		);
		editor.undo();
		editor.undo();
		expect(markdown()).toBe(FENCE);
	});

	test("writes a title on a fence that has none, under the first attribute it edits", () => {
		let { root, markdown } = mount("```sh\nls\n```\n");
		change(part<HTMLInputElement>(root, "code-title"), "Terminal");
		expect(markdown()).toBe('```sh {% path="Terminal" %}\nls\n```\n');
	});

	test("marks the selected lines from the header, and clears them on a second press", () => {
		let { root, markdown } = mount("```ts\na\nb\nc\n```\n");
		select(root, 1, 0, 2, 1);
		let highlight = root.querySelector<HTMLButtonElement>(
			'[data-slot="code-mark"][data-mark="highlight"]',
		);
		expect(highlight?.disabled).toBe(false);
		highlight?.click();
		expect(markdown()).toBe("```ts {% highlight={[1, 2]} %}\na\nb\nc\n```\n");
		expect(line(root, 2).getAttribute("data-mark")).toBe("highlight");
		select(root, 1, 0, 2, 1);
		expect(highlight?.getAttribute("aria-pressed")).toBe("true");
		highlight?.click();
		expect(markdown()).toBe("```ts\na\nb\nc\n```\n");
	});

	test("draws one line per source line when lines are laid out as blocks", () => {
		let { root } = mount("```ts\na\n\nb\n\n```\n");
		let style = document.createElement("style");
		style.textContent = "[data-line] { display: block; line-height: 20px; }";
		document.head.append(style);
		let code = root.querySelector("pre code") as HTMLElement;
		expect(code.getBoundingClientRect().height).toBe(80);
		style.remove();
	});

	test("paints each run of a known language once the tokenizer loads", async () => {
		let { root } = mount(
			"```ts\nlet a = 1;\n```\n",
			codeBlocks({ tokenizer: async () => LET_TOKENIZER }),
		);
		await expect.poll(() => CSS.highlights.get("code-keyword")?.size).toBe(1);
		let [range] = [...(CSS.highlights.get("code-keyword") ?? [])] as Range[];
		expect(range?.toString()).toBe("let");
		expect(root.querySelector("[data-line]")?.textContent).toBe("let a = 1;");
	});
});
