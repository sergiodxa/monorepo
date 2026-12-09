/**
 * The blocks set in a live editor: each block draws through its own view, its text edits in
 * place within the editor's one undo history, its controls write the node back, and its
 * Markdown round-trips with the tags the extensions register.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Markdown } from "@sdxc/markdown";
import { afterEach, describe, expect, test } from "vitest";
import { cdp } from "vitest/browser";

import {
	calloutCommands,
	callouts,
	columnCommands,
	columns,
	embedCommands,
	embedFrame,
	embeds,
	toggleCommands,
	toggles,
} from "./blocks.js";
import { NO_POSITION } from "./lib/tree.js";

import type { Extension, SlashCommand } from "./index.js";

import { defaultExtensions, Editor, markdownOptions } from "./index.js";

/** Every block, as an app that uses them all would set up the editor. */
const EXTENSIONS: Extension[] = [
	...defaultExtensions(),
	callouts(),
	toggles(),
	columns(),
	embeds(),
];

let cleanup: (() => void) | undefined;

afterEach(() => {
	cleanup?.();
	cleanup = undefined;
});

/** Attaches an editor over `source` to a fresh element, parsed with the blocks' tags. */
function mount(source: string) {
	let parsed = Markdown.parse(source, markdownOptions(EXTENSIONS));
	if (parsed.status !== "success") throw new Error("The fixture does not parse");
	let editor = new Editor(parsed.data.document, { extensions: EXTENSIONS });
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

/** Types `text` at the caret through the browser, one character at a time. */
async function type(text: string): Promise<void> {
	for (let character of text) await cdp().send("Input.insertText", { text: character });
}

/** Undoes through the browser's own shortcut. */
async function undo(): Promise<void> {
	let modifiers = navigator.platform.startsWith("Mac") ? 4 : 2;
	let base = { key: "z", code: "KeyZ", windowsVirtualKeyCode: 90, modifiers };
	await cdp().send("Input.dispatchKeyEvent", { type: "rawKeyDown", ...base });
	await cdp().send("Input.dispatchKeyEvent", { type: "keyUp", ...base });
}

/** Puts the caret at the end of the textblock at `path`, empty or not. */
function caretAtEnd(root: HTMLElement, path: string): void {
	let block = root.querySelector(`[data-path="${path}"]`);
	if (!block) throw new Error(`No block at ${path}`);
	let text = block.firstChild;
	root.focus();
	if (text instanceof Text) getSelection()?.collapse(text, text.data.length);
	else getSelection()?.collapse(block, 0);
}

/** Runs the slash command labelled `label` from `commands` on the editor. */
function run(editor: Editor, commands: SlashCommand[], label: string): void {
	let command = commands.find((entry) => entry.label === label);
	if (!command) throw new Error(`No command ${label}`);
	editor.run((state) => command.run(state));
}

/** Changes a field the way a person does, firing the event its view listens for. */
function change(field: HTMLInputElement | HTMLSelectElement, value: string): void {
	field.value = value;
	field.dispatchEvent(new Event("change", { bubbles: true }));
}

describe("callouts", () => {
	test("edits an alert in place and changes its kind from the picker", async () => {
		let { root, markdown } = mount("> [!NOTE]\n> Read this\n");
		let callout = root.querySelector<HTMLElement>("[data-view=alert]");
		expect(callout?.getAttribute("data-kind")).toBe("note");
		caretAtEnd(root, "0.0");
		await type("!");
		expect(root.querySelector("[data-view=alert]")).toBe(callout);
		change(root.querySelector("select") as HTMLSelectElement, "warning");
		expect(markdown()).toBe("> [!WARNING]\n> Read this!\n");
		expect(callout?.getAttribute("data-kind")).toBe("warning");
	});

	test("a slash command wraps the paragraph at the caret in a callout", () => {
		let { editor, markdown } = mount("Careful\n");
		run(editor, calloutCommands(), "Caution");
		expect(markdown()).toBe("> [!CAUTION]\n> Careful\n");
	});
});

describe("toggles", () => {
	test("folds blocks under a summary field, edited in place in one history", async () => {
		let { editor, root, markdown } = mount("Hidden\n");
		run(editor, toggleCommands(), "Toggle");
		let details = root.querySelector("details");
		expect(details?.open).toBe(true);
		change(root.querySelector("summary input") as HTMLInputElement, "More");
		caretAtEnd(root, "0.0");
		await type("!");
		expect(markdown()).toBe('<toggle summary="More">\nHidden!\n</toggle>\n');
		await undo();
		await undo();
		await undo();
		expect(markdown()).toBe("Hidden\n");
	});

	test("folding one changes nothing in the document", () => {
		let { root, markdown } = mount('<toggle summary="More">\nHidden\n</toggle>\n');
		let details = root.querySelector("details") as HTMLDetailsElement;
		details.open = false;
		expect(markdown()).toBe('<toggle summary="More">\nHidden\n</toggle>\n');
	});
});

describe("columns", () => {
	/** Two columns whose second one is empty, as it saves. */
	const EMPTY_SECOND =
		"<columns>\n<column>\nLeft\n</column>\n\n<column>\n\n</column>\n</columns>\n";

	test("lays columns side by side and edits each in place", async () => {
		let { root, markdown } = mount(
			"<columns>\n<column>\nA\n</column>\n\n<column>\nB\n</column>\n</columns>\n",
		);
		let [first, second] = root.querySelectorAll("[data-view=column]");
		expect(first?.getBoundingClientRect().top).toBe(second?.getBoundingClientRect().top);
		caretAtEnd(root, "0.1.0");
		await type("2");
		expect(markdown()).toBe(
			"<columns>\n<column>\nA\n</column>\n\n<column>\nB2\n</column>\n</columns>\n",
		);
	});

	test("a slash command puts the paragraph in the first of two columns", () => {
		let { editor, markdown } = mount("Left\n");
		run(editor, columnCommands(), "2 columns");
		expect(markdown()).toBe(EMPTY_SECOND);
	});

	test("a column saved empty is editable again once loaded", async () => {
		let { root, markdown } = mount(EMPTY_SECOND);
		caretAtEnd(root, "0.1.0");
		await type("Right");
		expect(markdown()).toBe(
			"<columns>\n<column>\nLeft\n</column>\n\n<column>\nRight\n</column>\n</columns>\n",
		);
	});

	test("refuses an edit that would leave a column's blocks loose in the row", () => {
		let { editor, markdown } = mount(
			"<columns>\n<column>\nA\n</column>\n\n<column>\nB\n</column>\n</columns>\n",
		);
		editor.run((state) => {
			let row = state.document.children[0] as Markdown.Tag;
			let loose = {
				...row,
				children: [{ type: "paragraph", attributes: {}, children: [], position: row.position }],
			};
			return { ...state, document: { ...state.document, children: [loose as Markdown.Block] } };
		});
		expect(markdown()).toBe(
			"<columns>\n<column>\nA\n</column>\n\n<column>\nB\n</column>\n</columns>\n",
		);
	});
});

describe("embeds", () => {
	/** @returns An embed tag as the providers write one */
	function tag(name: string, attributes: Markdown.Attributes): Markdown.Tag {
		return { type: "tag", name, attributes, children: [], position: NO_POSITION };
	}

	test("plays the tags the built-in providers write, and draws any other as a link", () => {
		expect(embedFrame(tag("youtube", { id: "dQw4w9WgXcQ", start: 42 }))).toBe(
			"https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?start=42",
		);
		expect(embedFrame(tag("vimeo", { id: "76979871", hash: "abc" }))).toBe(
			"https://player.vimeo.com/video/76979871?h=abc&dnt=1",
		);
		expect(embedFrame(tag("gist", { user: "sergiodxa", id: "abc" }))).toBeUndefined();
	});

	test("draws a player for a provider's tag and a link card for any other link", () => {
		let { root } = mount(
			'<youtube id="dQw4w9WgXcQ" url="https://youtu.be/dQw4w9WgXcQ" />\n\n<embed url="https://sergiodxa.com" />\n',
		);
		let player = root.querySelector("[data-view=youtube]");
		let card = root.querySelector("[data-view=embed]");
		expect(player?.querySelector("iframe")?.getAttribute("sandbox")).toContain("allow-scripts");
		expect(player?.getAttribute("contenteditable")).toBe("false");
		expect(card?.querySelector("a")?.getAttribute("href")).toBe("https://sergiodxa.com/");
	});

	test("the slash command asks for a link and the field turns it into the provider's tag", () => {
		let { editor, root, markdown } = mount("\n");
		run(editor, embedCommands(), "Embed");
		change(
			root.querySelector('input[type="url"]') as HTMLInputElement,
			"https://vimeo.com/76979871",
		);
		expect(markdown()).toBe('<vimeo id="76979871" url="https://vimeo.com/76979871" />\n');
		expect(root.querySelector("iframe")?.src).toBe("https://player.vimeo.com/video/76979871?dnt=1");
	});

	test("a pasted video link on an empty line becomes an embed, and anywhere else stays a link", () => {
		let { editor, root, markdown } = mount("\n");
		root.focus();
		let paste = (text: string): void => {
			let data = new DataTransfer();
			data.setData("text/plain", text);
			root.dispatchEvent(
				new InputEvent("beforeinput", {
					inputType: "insertFromPaste",
					dataTransfer: data,
					cancelable: true,
					bubbles: true,
				}),
			);
		};
		paste("https://youtu.be/dQw4w9WgXcQ");
		expect(markdown()).toBe('<youtube id="dQw4w9WgXcQ" url="https://youtu.be/dQw4w9WgXcQ" />\n');
		editor.run((state) => state);
		paste("https://sergiodxa.com");
		expect(markdown()).toContain("<https://sergiodxa.com>");
		expect(markdown()).not.toContain('url="https://sergiodxa.com');
	});
});
