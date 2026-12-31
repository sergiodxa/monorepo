/**
 * Drives the editor in a real browser through Chromium's input pipeline: typed text,
 * IME composition, Enter, Backspace, shortcuts, paste, undo, task boxes and a tag island,
 * each checked on the document the editor reports and the caret it leaves.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "@remix-run/component";
import type { RenderResult } from "@remix-run/component/test";
import type {} from "@vitest/browser-playwright";

import { on } from "@remix-run/component";
import { render } from "@remix-run/component/test";
import { Markdown } from "@sdxc/markdown";
import { afterEach, describe, expect, test } from "vitest";
import { cdp } from "vitest/browser";

import type { WysiwygViewProps } from "./ui.js";

import { markdownClipboard } from "./markdown-clipboard.js";
import {
	remixView,
	WysiwygBlockHandle,
	WysiwygContent,
	WysiwygEditor,
	WysiwygPeers,
	WysiwygSelectionPopover,
	WysiwygSuggestions,
} from "./ui.js";

import type { Decoration, Extension, SlashCommand } from "./index.js";

import {
	acceptPush,
	BLOCKS_MIME_TYPE,
	caret,
	Collaboration,
	createAuthority,
	defaultExtensions,
	diff,
	Editor,
	insertText,
	mentions,
	removeBlocks,
	runsOf,
	shortcodeRule,
	slashCommands,
	toggleList,
	toggleMark,
} from "./index.js";

/** An empty source position, for a document built by hand. */
const NOWHERE: Markdown.Position = {
	start: { line: 1, column: 1, offset: 0 },
	end: { line: 1, column: 1, offset: 0 },
};

/** The tags the fixtures use, registered the way an app would register them. */
const OPTIONS: Markdown.Options = { tags: { callout: {}, mention: { content: "none" } } };

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
	document.body.replaceChildren();
});

/** The mounted editor's parts: its element, the controller, and the Markdown it last reported. */
interface Mounted {
	root: HTMLElement;
	editor: Editor;
	markdown: () => string;
	form: HTMLFormElement;
}

/**
 * Mounts an editor on `source` inside a form and focuses it with the caret at the end of
 * the first textblock, which is where the browser puts it on a click there.
 */
function mount(
	source: string,
	extensions?: Extension[],
	extra?: (editor: Editor) => RemixNode,
): Mounted {
	let parsed = Markdown.parse(source, OPTIONS);
	if (parsed.status !== "success") throw parsed.error;
	let form = document.createElement("form");
	document.body.append(form);
	let editor = new Editor(parsed.data.document, { markdown: OPTIONS, extensions });
	let field = <WysiwygEditor editor={editor} name="body" aria-label="Body" />;
	mounted = render(
		extra ? (
			<>
				{field}
				{extra(editor)}
			</>
		) : (
			field
		),
		{ container: form },
	);
	let root = form.querySelector<HTMLElement>("[data-wysiwyg]") as HTMLElement;
	root.focus();
	let first = root.querySelector("[data-textblock]") as HTMLElement;
	let range = document.createRange();
	range.selectNodeContents(first);
	range.collapse(false);
	getSelection()?.removeAllRanges();
	getSelection()?.addRange(range);
	return {
		root,
		editor,
		form,
		markdown: () => fieldMarkdown(form),
	};
}

/** The JSON tree the form posts, written as Markdown so a test states it as text. */
function fieldMarkdown(form: HTMLFormElement): string {
	let value = (form.elements.namedItem("body") as HTMLInputElement).value;
	let written = Markdown.stringify(JSON.parse(value) as Markdown.Document);
	if (written.status !== "success") throw written.error;
	return written.data;
}

/** Composes `typed` through the input method and commits `text`, as choosing a candidate does. */
async function compose(typed: string, text: string): Promise<void> {
	for (let end = 1; end <= typed.length; end++) {
		await cdp().send("Input.imeSetComposition", {
			text: typed.slice(0, end),
			selectionStart: end,
			selectionEnd: end,
		});
	}
	await cdp().send("Input.insertText", { text });
}

/** @returns The patch a peer sends after typing `text` at `offset` in the textblock at `path` */
function peerEdit(editor: Editor, path: number[], offset: number, text: string) {
	let before = editor.state.document;
	let typed = insertText(
		{ ...editor.state, selection: caret({ path, offset }), marks: null },
		text,
	);
	return diff(before, typed.document);
}

/** Types `text` through the browser, as a keyboard's committed text arrives. */
async function type(text: string): Promise<void> {
	for (let character of text) await cdp().send("Input.insertText", { text: character });
}

/** Presses a key with no text, such as Enter or Backspace, through the browser. */
async function press(key: "Enter" | "Backspace", modifiers = 0): Promise<void> {
	let codes = { Enter: 13, Backspace: 8 };
	await cdp().send("Input.dispatchKeyEvent", {
		type: "rawKeyDown",
		key,
		code: key,
		windowsVirtualKeyCode: codes[key],
		modifiers,
	});
	if (key === "Enter") {
		await cdp().send("Input.dispatchKeyEvent", { type: "char", key, text: "\r", modifiers });
	}
	await cdp().send("Input.dispatchKeyEvent", { type: "keyUp", key, code: key, modifiers });
}

/**
 * Presses a named key that types nothing, such as an arrow or Escape, with `modifiers` held
 * (Alt 1, Ctrl 2, Meta 4, Shift 8).
 */
async function key(
	name: "ArrowDown" | "ArrowUp" | "ArrowLeft" | "ArrowRight" | "Escape" | "Backspace" | "Delete",
	modifiers = 0,
): Promise<void> {
	let codes = {
		ArrowDown: 40,
		ArrowUp: 38,
		ArrowLeft: 37,
		ArrowRight: 39,
		Escape: 27,
		Backspace: 8,
		Delete: 46,
	};
	let event = { key: name, code: name, windowsVirtualKeyCode: codes[name], modifiers };
	await cdp().send("Input.dispatchKeyEvent", { type: "rawKeyDown", ...event });
	await cdp().send("Input.dispatchKeyEvent", { type: "keyUp", ...event });
}

/** Presses Ctrl with a letter, which the editor reads as a shortcut on every platform. */
async function shortcut(letter: string, shift = false): Promise<void> {
	let code = `Key${letter.toUpperCase()}`;
	let modifiers = 2 | (shift ? 8 : 0);
	let key = shift ? letter.toUpperCase() : letter;
	await cdp().send("Input.dispatchKeyEvent", { type: "rawKeyDown", key, code, modifiers });
	await cdp().send("Input.dispatchKeyEvent", { type: "keyUp", key, code, modifiers });
}

/** The editor's model caret, as `path:offset`. */
function caretOf(editor: Editor): string {
	let { focus } = editor.state.selection;
	return `${focus.path.join(".")}:${focus.offset}`;
}

describe("typing", () => {
	test("types committed text at the caret and keeps the caret after it", async () => {
		let { editor, markdown } = mount("Hello");
		await type(" world");
		expect(markdown()).toBe("Hello world\n");
		expect(caretOf(editor)).toBe("0:11");
	});

	test("types inside bold text as bold", async () => {
		let { markdown } = mount("**bold**");
		await type("er");
		expect(markdown()).toBe("**bolder**\n");
	});

	test("splits a paragraph with Enter and joins it back with Backspace", async () => {
		let { editor, markdown } = mount("ab");
		await press("Enter");
		await type("c");
		expect(markdown()).toBe("ab\n\nc\n");
		expect(caretOf(editor)).toBe("1:1");
		await press("Backspace");
		await press("Backspace");
		expect(markdown()).toBe("ab\n");
		expect(caretOf(editor)).toBe("0:2");
	});

	test("deletes a word through the range the browser targets", async () => {
		let { markdown } = mount("one two three");
		let word = navigator.platform.includes("Mac") ? 1 : 2;
		await press("Backspace", word);
		expect(markdown()).toBe("one two \n");
	});

	test("replaces a selection that spans blocks with typed text", async () => {
		let { root, markdown } = mount("first\n\n- second\n\nthird");
		let blocks = root.querySelectorAll("[data-textblock]");
		let start = blocks[0]?.firstChild as Text;
		let end = blocks[2]?.firstChild as Text;
		getSelection()?.setBaseAndExtent(start, 2, end, 3);
		await type("X");
		expect(markdown()).toBe("fiXrd\n");
	});

	test("keeps its content when the component around it renders again", async () => {
		let { root, markdown, editor } = mount("a");
		await type("b");
		mounted?.root.render(<WysiwygEditor editor={editor} name="body" />);
		mounted?.root.flush();
		expect(root.isConnected).toBe(true);
		expect(markdown()).toBe("ab\n");
	});

	test("continues a task list with Enter", async () => {
		let { markdown } = mount("- [x] one");
		await press("Enter");
		await type("two");
		expect(markdown()).toBe("- [x] one\n- [ ] two\n");
	});
});

describe("composition", () => {
	test("reads composed text back into the tree with the marks before it", async () => {
		let { editor, markdown, root } = mount("**cafe**");
		await cdp().send("Input.dispatchKeyEvent", {
			type: "rawKeyDown",
			key: "Backspace",
			code: "Backspace",
			windowsVirtualKeyCode: 8,
		});
		await cdp().send("Input.imeSetComposition", { text: "e", selectionStart: 1, selectionEnd: 1 });
		await cdp().send("Input.imeSetComposition", { text: "é", selectionStart: 1, selectionEnd: 1 });
		await cdp().send("Input.insertText", { text: "é" });
		expect(markdown()).toBe("**café**\n");
		expect(root.querySelectorAll("strong")).toHaveLength(1);
		expect(caretOf(editor)).toBe("0:4");
		await type("s");
		expect(markdown()).toBe("**cafés**\n");
	});

	test("takes a multi-character composition in one step", async () => {
		let { markdown, editor } = mount("a");
		await cdp().send("Input.imeSetComposition", { text: "に", selectionStart: 1, selectionEnd: 1 });
		await cdp().send("Input.imeSetComposition", {
			text: "にほん",
			selectionStart: 3,
			selectionEnd: 3,
		});
		await cdp().send("Input.insertText", { text: "日本" });
		expect(markdown()).toBe("a日本\n");
		editor.undo();
		expect(markdown()).toBe("a\n");
	});

	test("keeps a mark toggled on the caret before composing", async () => {
		let { markdown } = mount("a");
		await shortcut("b");
		await compose("にほん", "日本");
		expect(markdown()).toBe("a**日本**\n");
	});

	test("runs the input rules over the composed text", async () => {
		let { markdown } = mount("ship it", [
			{ rules: [shortcodeRule((name) => (name === "tada" ? "🎉" : undefined))] },
		]);
		await compose(" :tada:", " :tada:");
		expect(markdown()).toBe("ship it 🎉\n");
	});

	test("an edit from a peer to the paragraph being composed keeps both", async () => {
		let { editor, markdown, root } = mount("hello");
		let element = root.querySelector("[data-textblock]");
		await cdp().send("Input.imeSetComposition", { text: "に", selectionStart: 1, selectionEnd: 1 });
		editor.apply(peerEdit(editor, [0], 0, "X"));
		expect(root.querySelector("[data-textblock]")).toBe(element);
		await cdp().send("Input.imeSetComposition", {
			text: "にほん",
			selectionStart: 3,
			selectionEnd: 3,
		});
		await cdp().send("Input.insertText", { text: "日本" });
		expect(markdown()).toBe("Xhello日本\n");
		await type("!");
		expect(markdown()).toBe("Xhello日本!\n");
	});

	test("opens a suggestion list on composed text, as a phone keyboard types it", async () => {
		let people = mentions<{ label: string }>({ items: () => [{ label: "ana" }] });
		mount("Hi", [people], (editor) => (
			<WysiwygSuggestions suggestions={people} editor={editor} aria-label="People">
				{(item: { label: string }) => item.label}
			</WysiwygSuggestions>
		));
		let list = document.querySelector<HTMLElement>('[role="listbox"]')!;
		await compose(" @a", " @a");
		await expect.poll(() => list.matches(":popover-open")).toBe(true);
	});

	test("composing over a selection across paragraphs replaces it", async () => {
		let { editor, markdown } = mount("one\n\ntwo");
		editor.run((state) => ({
			...state,
			selection: { anchor: { path: [0], offset: 1 }, focus: { path: [1], offset: 1 } },
		}));
		await compose("に", "日");
		expect(markdown()).toBe("o日wo\n");
		await type("!");
		expect(markdown()).toBe("o日!wo\n");
	});

	test("an edit from a peer to another paragraph leaves the composition alone", async () => {
		let { editor, markdown } = mount("hello\n\nworld");
		await cdp().send("Input.imeSetComposition", { text: "に", selectionStart: 1, selectionEnd: 1 });
		editor.apply(peerEdit(editor, [1], 5, "!"));
		await cdp().send("Input.insertText", { text: "日" });
		expect(markdown()).toBe("hello日\n\nworld!\n");
	});
});

describe("shortcuts and commands", () => {
	test("bolds the next typed text with Ctrl+B", async () => {
		let { markdown } = mount("a");
		await shortcut("b");
		await type("b");
		expect(markdown()).toBe("a**b**\n");
	});

	test("undoes a burst of typing as one step and redoes it", async () => {
		let { markdown } = mount("a");
		await type("bcd");
		await shortcut("z");
		expect(markdown()).toBe("a\n");
		await shortcut("z", true);
		expect(markdown()).toBe("abcd\n");
	});

	test("runs a command from outside, as a toolbar button does", async () => {
		let { editor, markdown } = mount("item");
		editor.run((state) => toggleList(state, "task"));
		expect(markdown()).toBe("- [ ] item\n");
		await type("s");
		expect(markdown()).toBe("- [ ] items\n");
	});

	test("ticks a task box on click", async () => {
		let { root, markdown } = mount("- [ ] todo");
		(root.querySelector("[data-check]") as HTMLElement).click();
		expect(markdown()).toBe("- [x] todo\n");
	});
});

describe("paste", () => {
	/** Fires the paste input a browser fires, carrying `data`. */
	function paste(root: HTMLElement, data: Record<string, string>): void {
		let transfer = new DataTransfer();
		for (let [type, value] of Object.entries(data)) transfer.setData(type, value);
		root.dispatchEvent(
			new InputEvent("beforeinput", {
				inputType: "insertFromPaste",
				dataTransfer: transfer,
				cancelable: true,
				bubbles: true,
			}),
		);
	}

	test("maps pasted HTML to Markdown nodes", () => {
		let { root, markdown } = mount("a");
		paste(root, { "text/html": "<p><b>b</b> <a href='/c'>c</a></p>", "text/plain": "b c" });
		expect(markdown()).toBe("a**b** [c](/c)\n");
	});

	test("pastes plain text as paragraphs, an address as a link", () => {
		let { root, markdown } = mount("a");
		paste(root, { "text/plain": "\n\n## Heading\n\nsee https://a.com." });
		expect(markdown()).toBe("a## Heading\n\nsee <https://a.com>.\n");
	});

	test("reads pasted plain text as Markdown with markdownClipboard()", () => {
		let { root, markdown } = mount("a", [...defaultExtensions(), markdownClipboard()]);
		paste(root, { "text/plain": "\n\n## Heading\n\n- item" });
		expect(markdown()).toBe("a\n\n## Heading\n\n- item\n");
	});

	test("pastes blocks another editor copied whole, ahead of their HTML and text", () => {
		let source = mount("# one\n\n- [x] two");
		source.editor.selectBlocks(0, 1);
		let data = new DataTransfer();
		source.root.dispatchEvent(
			new ClipboardEvent("copy", { clipboardData: data, bubbles: true, cancelable: true }),
		);
		mounted?.cleanup();
		document.body.replaceChildren();
		let { root, markdown } = mount("\n");
		paste(root, Object.fromEntries(data.types.map((type) => [type, data.getData(type)])));
		expect(markdown()).toBe("# one\n\n- [x] two\n");
	});
});

describe("views", () => {
	/** Puts the caret at the end of the text inside the first content element. */
	function caretInside(root: HTMLElement): void {
		let text = root.querySelector("[data-wysiwyg-content] [data-textblock]")?.firstChild as Text;
		getSelection()?.collapse(text, text.data.length);
	}

	test("edits a tag's blocks in place, in the editor's own undo", async () => {
		let { root, markdown } = mount("Before\n\n<callout>\nInside\n</callout>");
		let frame = root.querySelector("[data-view=callout]");
		root.focus();
		caretInside(root);
		await type("!");
		expect(markdown()).toBe("Before\n\n<callout>\nInside!\n</callout>\n");
		expect(root.querySelector("[data-view=callout]")).toBe(frame);
		await shortcut("z");
		expect(markdown()).toBe("Before\n\n<callout>\nInside\n</callout>\n");
	});

	test("Enter on an empty last block inside a tag leaves it", async () => {
		let { root, editor, markdown } = mount("<callout>\nInside\n</callout>");
		root.focus();
		caretInside(root);
		await press("Enter");
		await press("Enter");
		await type("After");
		expect(markdown()).toBe("<callout>\nInside\n</callout>\n\nAfter\n");
		expect(caretOf(editor)).toBe("1:5");
	});

	test("writes an attribute changed in the tag's header", () => {
		let { root, markdown } = mount('<callout tone="tip">\nInside\n</callout>');
		let field = root.querySelector<HTMLInputElement>(
			'[data-view=callout] input[aria-label="tone"]',
		);
		if (!field) throw new Error("No field for tone");
		field.value = "warn";
		field.dispatchEvent(new Event("change", { bubbles: true }));
		expect(markdown()).toBe('<callout tone="warn">\nInside\n</callout>\n');
	});

	test("an extension's view draws the tag and keeps its own state while its text changes", async () => {
		let builds = 0;
		/** A callout whose frame counts how often it is set up. */
		function Callout(handle: Handle<WysiwygViewProps<Markdown.Tag>>) {
			builds += 1;
			return () => (
				<aside data-tone={`${handle.props.node.attributes.tone as string}`}>
					<span>Note</span>
					<WysiwygContent />
				</aside>
			);
		}
		let views: Extension = { views: { callout: remixView(Callout) } };
		let { root, markdown } = mount('<callout tone="tip">\nInside\n</callout>', [
			...defaultExtensions(),
			views,
		]);
		expect(root.querySelector("aside[data-tone=tip]")).not.toBeNull();
		root.focus();
		caretInside(root);
		await type("!!");
		expect(markdown()).toBe('<callout tone="tip">\nInside!!\n</callout>\n');
		expect(builds).toBe(1);
		expect(root.querySelector<HTMLElement>("aside > span")?.isContentEditable).toBe(false);
	});

	test("draws a tag with no blocks whole, and Backspace after it removes it", async () => {
		let { root, markdown, editor } = mount("<callout>\n</callout>");
		expect(root.querySelector("[data-island=callout]")).not.toBeNull();
		let after = root.querySelector(":scope > p[data-textblock]") as HTMLElement;
		getSelection()?.collapse(after, 0);
		await press("Backspace");
		expect(markdown()).toBe("");
		expect(caretOf(editor)).toBe("0:0");
	});
});

describe("forms", () => {
	test("scrolls a wide code block inside the editor's own column", () => {
		let { root, form } = mount(`Before.\n\n\`\`\`\n${"wide ".repeat(80)}\n\`\`\`\n`);
		form.style.inlineSize = "320px";
		expect(root.getBoundingClientRect().width).toBeLessThanOrEqual(320);
	});

	test("draws its border in the danger color while invalid", () => {
		let { root } = mount("Hello");
		root.blur();
		root.style.setProperty("--wysiwyg-invalid-border", "rgb(200, 0, 0)");
		expect(getComputedStyle(root).borderColor).not.toBe("rgb(200, 0, 0)");
		root.setAttribute("aria-invalid", "true");
		expect(getComputedStyle(root).borderColor).toBe("rgb(200, 0, 0)");
	});

	test("holds the starting Markdown before anything is typed", () => {
		let { markdown } = mount("Hello **there**");
		expect(markdown()).toBe("Hello **there**\n");
	});

	test("fires input from the field once an edit changes the document", async () => {
		let { form } = mount("Hello", [...defaultExtensions(), markdownClipboard()]);
		let fired: string[] = [];
		form.addEventListener("input", (event) => {
			if (event.target instanceof HTMLInputElement) fired.push(event.target.value);
		});
		await type("!");
		expect(fired.map((value) => JSON.parse(value) as unknown)).toMatchObject([
			{ type: "document", children: [{ type: "paragraph", children: [{ value: "Hello!" }] }] },
		]);
	});

	test("posts the tree as JSON with markdownClipboard() too", async () => {
		let { markdown } = mount("Hello", [...defaultExtensions(), markdownClipboard()]);
		await type("!");
		expect(markdown()).toBe("Hello!\n");
	});

	test("puts the starting document back when the form resets", async () => {
		let { form, markdown, root } = mount("Hello");
		await type(" world");
		form.reset();
		expect(markdown()).toBe("Hello\n");
		expect(root.textContent).toBe("Hello");
	});
});

describe("placeholder", () => {
	/** The generated text over the first paragraph, which is where the placeholder draws. */
	function placeholderOf(root: HTMLElement): string {
		let first = root.querySelector("[data-textblock]") as HTMLElement;
		return getComputedStyle(first, "::before").content;
	}

	test("shows aria-placeholder while the document is empty and hides it once typed in", async () => {
		let form = document.createElement("form");
		document.body.append(form);
		mounted = render(
			<WysiwygEditor
				editor={new Editor({ type: "document", children: [], position: NOWHERE })}
				aria-label="Body"
				aria-placeholder="Start writing…"
			/>,
			{ container: form },
		);
		let root = form.querySelector<HTMLElement>("[data-wysiwyg]") as HTMLElement;
		expect(placeholderOf(root)).toBe('"Start writing…"');
		root.focus();
		await type("a");
		expect(placeholderOf(root)).toBe("none");
	});
});

describe("focus", () => {
	test("keeps its selection when focus leaves for another field and comes back", async () => {
		let { root, editor, form } = mount("one two three");
		let text = (root.querySelector("[data-textblock]") as HTMLElement).firstChild as Text;
		let range = document.createRange();
		range.setStart(text, 4);
		range.setEnd(text, 7);
		getSelection()?.removeAllRanges();
		getSelection()?.addRange(range);
		await new Promise((resolve) => setTimeout(resolve));
		let field = document.createElement("input");
		form.append(field);
		field.focus();
		root.focus();
		await new Promise((resolve) => setTimeout(resolve));
		expect(getSelection()?.toString()).toBe("two");
		expect(caretOf(editor)).toBe("0:7");
	});
});

describe("instance", () => {
	/** @returns A fresh editor over `source`. */
	function editorOf(source: string): Editor {
		let parsed = Markdown.parse(source, OPTIONS);
		if (parsed.status !== "success") throw parsed.error;
		return new Editor(parsed.data.document, { markdown: OPTIONS });
	}

	test("runs commands and reports them before any element draws it", () => {
		let editor = editorOf("Hello");
		let changed: Markdown.Document[] = [];
		editor.addEventListener("change", (event) => changed.push(event.document));
		editor.run((state) => toggleList(state, "bullet"));
		expect(changed).toHaveLength(1);
		expect(editor.root).toBeUndefined();
		let written = Markdown.stringify(editor.state.document);
		expect(written.status === "success" && written.data).toBe("- Hello\n");
	});

	test("draws what it already holds when it attaches, and releases the element on abort", () => {
		let editor = editorOf("Hello");
		editor.run((state) => toggleList(state, "task"));
		let element = document.createElement("div");
		document.body.append(element);
		let controller = new AbortController();
		editor.attach(element, { signal: controller.signal });
		expect(element.contentEditable).toBe("true");
		expect(element.querySelector("li[data-task]")?.textContent).toBe("Hello");
		controller.abort();
		expect(editor.root).toBeUndefined();
		expect(element.hasAttribute("contenteditable")).toBe(false);
	});

	test("moves to a second element, leaving the first one inert", () => {
		let editor = editorOf("Hello");
		let first = document.createElement("div");
		let second = document.createElement("div");
		document.body.append(first, second);
		editor.attach(first);
		editor.attach(second);
		expect(editor.root).toBe(second);
		expect(first.hasAttribute("contenteditable")).toBe(false);
		expect(second.textContent).toBe("Hello");
	});

	test("detaches when the component that draws it unmounts", () => {
		let { editor } = mount("Hello");
		mounted?.cleanup();
		mounted = undefined;
		expect(editor.root).toBeUndefined();
	});

	test("re-dispatches the editor's events from its element, bubbling", async () => {
		let { root } = mount("Hello");
		let seen: string[] = [];
		document.body.addEventListener("wysiwyg:change", (event) => seen.push(event.type), {
			once: true,
		});
		document.body.addEventListener("wysiwyg:select", (event) => seen.push(event.type), {
			once: true,
		});
		root.focus();
		await type("a");
		expect([...seen].sort()).toEqual(["wysiwyg:change", "wysiwyg:select"]);
	});

	test("draws a patch made elsewhere and keeps typing where the caret was", async () => {
		let { root, editor, markdown } = mount("Hello\n\nWorld");
		root.focus();
		await type("¡");
		editor.apply([
			{ op: "splice", path: "/children/1/children/0/value", offset: 5, remove: 0, insert: "!" },
		]);
		expect(root.textContent).toContain("World!");
		await type("Hi ");
		expect(markdown()).toBe("Hello¡Hi \n\nWorld!\n");
	});
});

describe("typing rules", () => {
	test("turns ## typed into an empty paragraph into a heading, and undo returns the text", async () => {
		let { root, markdown } = mount("Hello");
		await press("Enter");
		await type("## Title");
		expect(markdown()).toBe("Hello\n\n## Title\n");
		await shortcut("z");
		await shortcut("z");
		expect(root.querySelector("h2")).toBeNull();
		expect(root.textContent).toContain("## ");
	});

	test("bolds text closed with **", async () => {
		let { markdown } = mount("Hello");
		await type(" **bold** after");
		expect(markdown()).toBe("Hello **bold** after\n");
	});
});

describe("keys", () => {
	test("runs an extension's shortcut and drops a default one set to null", async () => {
		let { markdown } = mount("Hello", [
			...defaultExtensions(),
			{
				keys: {
					"Mod-b": null,
					"Mod-j": (editor) => editor.run((state) => toggleList(state, "bullet")),
				},
			},
		]);
		await shortcut("b");
		await type("!");
		expect(markdown()).toBe("Hello!\n");
		await shortcut("j");
		expect(markdown()).toBe("- Hello!\n");
	});
});

describe("suggestions", () => {
	/** @returns An editor with a slash menu drawn beside it */
	function withSlash(source: string) {
		let slash = slashCommands();
		let mounted = mount(source, [...defaultExtensions(), slash], (editor) => (
			<WysiwygSuggestions suggestions={slash} editor={editor} aria-label="Insert">
				{(item: SlashCommand) => item.label}
			</WysiwygSuggestions>
		));
		let menu = () => document.querySelector<HTMLElement>('[role="listbox"]') as HTMLElement;
		return { ...mounted, slash, menu };
	}

	test("opens below the caret on a slash and picks with the keyboard", async () => {
		let { root, menu, markdown } = withSlash("Hello");
		await press("Enter");
		await type("/head");
		await expect.poll(() => menu().matches(":popover-open")).toBe(true);
		expect(menu().textContent).toContain("Heading 1");
		await key("ArrowDown");
		expect(menu().querySelector('[aria-selected="true"]')?.textContent).toBe("Heading 2");
		expect(root.getAttribute("aria-activedescendant")).toBe(
			menu().querySelector('[aria-selected="true"]')?.id,
		);
		await press("Enter");
		await type("Title");
		expect(markdown()).toBe("Hello\n\n## Title\n");
		expect(menu().matches(":popover-open")).toBe(false);
	});

	test("picks with a click and closes on Escape", async () => {
		let { menu, markdown } = withSlash("Hello");
		await press("Enter");
		await type("/");
		await expect.poll(() => menu().matches(":popover-open")).toBe(true);
		await key("Escape");
		expect(menu().matches(":popover-open")).toBe(false);
		await press("Backspace");
		await type("/quo");
		await expect.poll(() => menu().matches(":popover-open")).toBe(true);
		(menu().querySelector('[role="option"]') as HTMLElement).click();
		await type("Said");
		expect(markdown()).toBe("Hello\n\n> Said\n");
	});

	test("two menus on one editor keep their own ids, and the editor points at the open one", async () => {
		let slash = slashCommands();
		let people = mentions<{ label: string }>({ items: () => [{ label: "ana" }] });
		let { root } = mount("Hello", [...defaultExtensions(), slash, people], (editor) => (
			<>
				<WysiwygSuggestions suggestions={slash} editor={editor} aria-label="Insert">
					{(item: SlashCommand) => item.label}
				</WysiwygSuggestions>
				<WysiwygSuggestions suggestions={people} editor={editor} aria-label="People">
					{(item: { label: string }) => item.label}
				</WysiwygSuggestions>
			</>
		));
		let [insert, mention] = [...document.querySelectorAll<HTMLElement>('[role="listbox"]')];
		expect(insert!.id).not.toBe(mention!.id);
		await press("Enter");
		await type("@a");
		await expect.poll(() => mention!.matches(":popover-open")).toBe(true);
		expect(root.getAttribute("aria-controls")).toBe(mention!.id);
		expect(document.getElementById(root.getAttribute("aria-activedescendant")!)?.textContent).toBe(
			"ana",
		);
	});

	test("sits below the caret through the caret anchor", async () => {
		let { root, menu } = withSlash("Hello");
		await press("Enter");
		await type("/");
		await expect.poll(() => menu().matches(":popover-open")).toBe(true);
		let caret = root.parentElement?.querySelector('[data-wysiwyg-anchor="caret"]') as HTMLElement;
		let box = menu().getBoundingClientRect();
		let anchor = caret.getBoundingClientRect();
		expect(Math.round(box.top - anchor.bottom)).toBe(4);
		expect(Math.abs(box.left - anchor.left)).toBeLessThan(2);
		let drawn = document.elementFromPoint(box.left + 10, box.top + 10);
		expect(drawn && menu().contains(drawn)).toBe(true);
	});
});

describe("block selection", () => {
	/** @returns The indexes of the top-level elements marked selected */
	function marked(root: HTMLElement): number[] {
		return [...root.children].flatMap((element, index) =>
			element.hasAttribute("data-block-selected") ? [index] : [],
		);
	}

	test("Escape selects the caret's block, Shift and an arrow extend, Backspace removes them", async () => {
		let { root, editor, markdown } = mount("one\n\ntwo\n\nthree");
		root.focus();
		editor.run((state) => ({
			...state,
			selection: caret({ path: [0], offset: 1 }),
		}));
		await key("Escape");
		expect(marked(root)).toEqual([0]);
		expect(getComputedStyle(root).caretColor).toBe("rgba(0, 0, 0, 0)");
		await key("ArrowDown", 8);
		expect(marked(root)).toEqual([0, 1]);
		await key("Backspace");
		expect(markdown()).toBe("three\n");
		expect(marked(root)).toEqual([]);
		await type("!");
		expect(markdown()).toBe("!three\n");
	});

	test("Ctrl-Shift and an arrow moves the selected blocks", async () => {
		let { root, editor, markdown } = mount("one\n\ntwo\n\nthree");
		root.focus();
		editor.selectBlocks(0);
		await key("ArrowDown", 2 | 8);
		await key("ArrowDown", 2 | 8);
		expect(markdown()).toBe("two\n\nthree\n\none\n");
		expect(marked(root)).toEqual([2]);
	});

	test("cutting removes the selected blocks and returns to text", () => {
		let { root, editor, markdown } = mount("one\n\ntwo\n\nthree");
		root.focus();
		editor.selectBlocks(1);
		let data = new DataTransfer();
		root.dispatchEvent(
			new ClipboardEvent("cut", { clipboardData: data, bubbles: true, cancelable: true }),
		);
		expect(data.getData("text/plain")).toBe("two");
		expect(markdown()).toBe("one\n\nthree\n");
		expect(editor.selectedBlocks).toBeUndefined();
	});

	test("copies the selected blocks as JSON, HTML and their text", async () => {
		let { root, editor } = mount("# one\n\n- two");
		root.focus();
		editor.selectBlocks(0, 1);
		let data = new DataTransfer();
		root.dispatchEvent(
			new ClipboardEvent("copy", { clipboardData: data, bubbles: true, cancelable: true }),
		);
		expect(data.getData("text/plain")).toBe("one\n\ntwo");
		expect(data.getData("text/html")).toBe("<h1>one</h1><ul><li><p>two</p></li></ul>");
		expect(JSON.parse(data.getData(BLOCKS_MIME_TYPE))).toMatchObject([
			{ type: "heading" },
			{ type: "list" },
		]);
	});

	test("copies the selected blocks as Markdown with markdownClipboard()", async () => {
		let { root, editor } = mount("# one\n\n- two", [...defaultExtensions(), markdownClipboard()]);
		root.focus();
		editor.selectBlocks(0, 1);
		let data = new DataTransfer();
		root.dispatchEvent(
			new ClipboardEvent("copy", { clipboardData: data, bubbles: true, cancelable: true }),
		);
		expect(data.getData("text/plain")).toBe("# one\n\n- two\n");
	});

	test("Shift-click extends the selection to the block clicked, a click returns to text", async () => {
		let { root, editor } = mount("one\n\ntwo\n\nthree");
		root.focus();
		editor.selectBlocks(0);
		let third = root.children[2] as HTMLElement;
		third.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, shiftKey: true }));
		expect(marked(root)).toEqual([0, 1, 2]);
		third.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
		expect(marked(root)).toEqual([]);
		expect(editor.selectedBlocks).toBeUndefined();
	});

	test("a selected block shows a highlight", () => {
		let { root, editor } = mount("one\n\ntwo");
		root.focus();
		editor.selectBlocks(1);
		let style = getComputedStyle(root.children[1] as Element);
		expect(style.backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
	});
});

describe("block handle", () => {
	/** Mounts an editor with a handle beside it, and points at its block at `index`. */
	function withHandle(source: string) {
		let mounted = mount(source, undefined, (editor) => (
			<WysiwygBlockHandle editor={editor} aria-label="Drag to move">
				::
			</WysiwygBlockHandle>
		));
		let handle = document.querySelector<HTMLButtonElement>("[data-wysiwyg-handle]");
		if (!handle) throw new Error("No handle drawn");
		let hover = (index: number): void => {
			let block = mounted.root.children[index] as HTMLElement;
			block.dispatchEvent(new PointerEvent("pointermove", { bubbles: true }));
		};
		return { ...mounted, handle, hover };
	}

	test("sits beside the top of the block under the pointer, and hides after the pointer leaves", async () => {
		let { root, handle, hover } = withHandle("one\n\ntwo\n\nthree");
		expect(handle.hidden).toBe(true);
		hover(1);
		expect(handle.hidden).toBe(false);
		let block = (root.children[1] as HTMLElement).getBoundingClientRect();
		let box = handle.getBoundingClientRect();
		expect(Math.round(box.top - block.top)).toBe(0);
		expect(Math.round(block.left - box.right)).toBe(4);
		root.dispatchEvent(new PointerEvent("pointerleave"));
		await new Promise((resolve) => setTimeout(resolve, 350));
		expect(handle.hidden).toBe(true);
	});

	test("a click selects the block it sits beside", () => {
		let { editor, handle, hover } = withHandle("one\n\ntwo");
		hover(1);
		handle.click();
		expect(editor.selectedBlocks).toMatchObject({ from: 1, to: 1 });
	});

	test("dragging moves the block to where it is dropped, showing the line where it lands", () => {
		let { root, handle, hover, markdown } = withHandle("one\n\ntwo\n\nthree");
		hover(0);
		let data = new DataTransfer();
		handle.dispatchEvent(new DragEvent("dragstart", { bubbles: true, dataTransfer: data }));
		expect(data.getData("text/plain")).toBe("one");
		let last = (root.children[2] as HTMLElement).getBoundingClientRect();
		let below = { bubbles: true, cancelable: true, dataTransfer: data, clientY: last.bottom - 1 };
		root.dispatchEvent(new DragEvent("dragover", below));
		let line = document.querySelector<HTMLElement>("[data-wysiwyg-drop]");
		expect(line?.hidden).toBe(false);
		root.dispatchEvent(new DragEvent("drop", below));
		expect(markdown()).toBe("two\n\nthree\n\none\n");
		expect(line?.hidden).toBe(true);
	});

	test("ignores a drag that started somewhere else", () => {
		let { root, markdown } = withHandle("one\n\ntwo");
		let event = new DragEvent("dragover", { bubbles: true, cancelable: true, clientY: 0 });
		root.dispatchEvent(event);
		expect(event.defaultPrevented).toBe(false);
		expect(markdown()).toBe("one\n\ntwo\n");
	});
});

describe("decorations", () => {
	/** Highlights every match of `word` as `search`, and marks blocks holding one with `data-match`. */
	function search(word: { value: string }): Extension {
		return {
			decorations(state) {
				return state.document.children.flatMap((block, index): Decoration[] => {
					if (block.type !== "paragraph") return [];
					let text = runsOf(block)
						.map((run) => (run.kind === "text" ? run.text : "￼"))
						.join("");
					let found: Decoration[] = [];
					for (
						let at = text.indexOf(word.value);
						at !== -1;
						at = text.indexOf(word.value, at + 1)
					) {
						found.push({
							from: { path: [index], offset: at },
							to: { path: [index], offset: at + word.value.length },
							highlight: "search",
						});
					}
					if (found.length > 0) found.push({ block: [index], attributes: { "data-match": "" } });
					return found;
				});
			},
		};
	}

	test("highlights ranges and marks blocks, following every edit, without touching the text", async () => {
		let { root } = mount("a cat\n\nno dog", [...defaultExtensions(), search({ value: "cat" })]);
		expect(CSS.highlights.get("search")?.size).toBe(1);
		expect(root.children[0]?.hasAttribute("data-match")).toBe(true);
		expect(root.children[0]?.textContent).toBe("a cat");
		root.focus();
		await type(" cat");
		expect(CSS.highlights.get("search")?.size).toBe(2);
		let range = [...(CSS.highlights.get("search") ?? [])][1] as AbstractRange;
		expect(range.startOffset).toBe(6);
	});

	test("redraws on request when what they depend on changes, and clears on detach", () => {
		let word = { value: "cat" };
		let { root, editor } = mount("a cat\n\nno dog", [...defaultExtensions(), search(word)]);
		word.value = "dog";
		editor.redecorate();
		expect(root.children[0]?.hasAttribute("data-match")).toBe(false);
		expect(root.children[1]?.hasAttribute("data-match")).toBe(true);
		editor.detach();
		expect(CSS.highlights.get("search")).toBeUndefined();
	});
});

describe("selection popover", () => {
	/** Mounts an editor with a selection popover holding one bold button. */
	function withPopover(source: string) {
		let mounted = mount(source, undefined, (editor) => (
			<WysiwygSelectionPopover editor={editor} aria-label="Format">
				<button
					type="button"
					mix={on("click", () => editor.run((state) => toggleMark(state, "strong")))}
				>
					B
				</button>
			</WysiwygSelectionPopover>
		));
		let popover = document.querySelector<HTMLElement>("[role=toolbar]");
		if (!popover) throw new Error("No popover drawn");
		return { ...mounted, popover };
	}

	/** Selects `from` to `to` in the first paragraph. */
	function select(editor: Editor, from: number, to: number): void {
		editor.run((state) => ({
			...state,
			selection: { anchor: { path: [0], offset: from }, focus: { path: [0], offset: to } },
		}));
	}

	test("floats above selected text and hides when the selection collapses", () => {
		let { root, editor, popover } = withPopover("Hello world");
		document.body.style.paddingTop = "10rem";
		root.focus();
		select(editor, 0, 5);
		expect(popover.matches(":popover-open")).toBe(true);
		let range = getSelection()?.getRangeAt(0).getBoundingClientRect();
		let box = popover.getBoundingClientRect();
		expect(range && Math.round(range.top - box.bottom)).toBe(6);
		document.body.style.paddingTop = "";
		select(editor, 2, 2);
		expect(popover.matches(":popover-open")).toBe(false);
	});

	test("a button in it formats the selection and the popover stays", async () => {
		let { root, editor, popover, markdown } = withPopover("Hello world");
		root.focus();
		select(editor, 0, 5);
		let button = popover.querySelector("button") as HTMLButtonElement;
		button.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }));
		button.click();
		expect(markdown()).toBe("**Hello** world\n");
		expect(popover.matches(":popover-open")).toBe(true);
	});

	test("hides when focus leaves the editor", async () => {
		let { root, editor, popover } = withPopover("Hello world");
		root.focus();
		select(editor, 0, 5);
		root.blur();
		await Promise.resolve();
		expect(popover.matches(":popover-open")).toBe(false);
	});
});

describe("peers", () => {
	test("draws another editor's caret where they are and their selection as a highlight", async () => {
		let sync: Collaboration | undefined;
		let { root, editor } = mount("Hello world", undefined, (editor) => {
			sync = new Collaboration(editor, { client: "me", version: 0 });
			return <WysiwygPeers sync={sync} />;
		});
		if (!sync) throw new Error("No collaboration");
		sync.setPeer("ana", {
			client: "ana",
			version: 0,
			name: "Ana",
			selection: { anchor: { path: [0], offset: 0 }, focus: { path: [0], offset: 5 } },
		});
		mounted?.root.flush();
		await new Promise(requestAnimationFrame);
		let line = document.querySelector<HTMLElement>("[data-peer=ana]");
		let at = editor.rectAt({ path: [0], offset: 5 });
		expect(line?.getBoundingClientRect().left).toBeCloseTo(at?.left ?? -1, 0);
		expect(line?.textContent).toBe("Ana");
		expect(CSS.highlights.get("wysiwyg-peer")?.size).toBe(1);
		root.focus();
		await type("!");
		expect(sync.peers()[0]?.selection.focus).toEqual({ path: [0], offset: 5 });
		sync.setPeer("ana", undefined);
		expect(CSS.highlights.get("wysiwyg-peer")).toBeUndefined();
	});
});

describe("long documents", () => {
	test("skips rendering blocks out of view, but never the one an input method composes in", async () => {
		let source = Array.from({ length: 300 }, (_, index) => `Paragraph ${index}`).join("\n\n");
		let { root, editor, markdown } = mount(source);
		editor.run((state) => ({ ...state, selection: caret({ path: [250], offset: 9 }) }));
		let target = root.children[250] as HTMLElement;
		target.scrollIntoView();
		expect(target.hasAttribute("data-caret")).toBe(true);
		expect(root.children[0]?.hasAttribute("data-caret")).toBe(false);
		expect(getComputedStyle(target).contentVisibility).toBe("visible");
		expect(getComputedStyle(root.children[10] as Element).contentVisibility).toBe("auto");
		await cdp().send("Input.imeSetComposition", { text: "に", selectionStart: 1, selectionEnd: 1 });
		await cdp().send("Input.insertText", { text: "日" });
		expect(markdown().split("\n\n")[250]).toBe("Paragraph日 250");
	});
});

describe("inline atoms", () => {
	/** A mention pill as the page draws it, so the editor can be checked against it. */
	function Pill(handle: Handle<{ handle?: string; children?: RemixNode }>) {
		return () => (
			<a data-pill="" href={`/people/${handle.props.handle}`}>{`@${handle.props.handle}`}</a>
		);
	}

	/** Mounts `source` with the pill component, the caret after `Hi `. */
	function withPill(source = 'Hi <mention handle="ada" /> there') {
		let parsed = Markdown.parse(source, OPTIONS);
		if (parsed.status !== "success") throw parsed.error;
		let form = document.createElement("form");
		document.body.append(form);
		let editor = new Editor(parsed.data.document, { markdown: OPTIONS });
		mounted = render(
			<WysiwygEditor
				editor={editor}
				components={{ mention: Pill }}
				name="body"
				aria-label="Body"
			/>,
			{ container: form },
		);
		let root = form.querySelector<HTMLElement>("[data-wysiwyg]") as HTMLElement;
		root.focus();
		editor.run((state) => ({ ...state, selection: caret({ path: [0], offset: 3 }) }));
		return { root, editor, markdown: () => fieldMarkdown(form) };
	}

	test("draws the tag with the app's component, as the page does", () => {
		let { root } = withPill();
		let island = root.querySelector("[data-island=mention]") as HTMLElement;
		expect(island.getAttribute("contenteditable")).toBe("false");
		expect(island.querySelector("a[data-pill]")?.textContent).toBe("@ada");
		expect(getComputedStyle(island).backgroundColor).toBe("rgba(0, 0, 0, 0)");
	});

	test("the caret steps over it as one character", async () => {
		let { editor } = withPill();
		await key("ArrowRight");
		expect(caretOf(editor)).toBe("0:4");
		await key("ArrowLeft");
		expect(caretOf(editor)).toBe("0:3");
	});

	test("Backspace after it and Delete before it remove it whole", async () => {
		let { editor, markdown } = withPill();
		await key("ArrowRight");
		await key("Backspace");
		expect(markdown()).toBe("Hi  there\n");
		editor.undo();
		expect(markdown()).toBe('Hi <mention handle="ada" /> there\n');
		editor.run((state) => ({ ...state, selection: caret({ path: [0], offset: 3 }) }));
		await key("Delete");
		expect(markdown()).toBe("Hi  there\n");
	});

	test("typing on either side lands beside it", async () => {
		let { markdown } = withPill();
		await type("x");
		await key("ArrowRight");
		await type("y");
		expect(markdown()).toBe('Hi x<mention handle="ada" />y there\n');
	});

	test("copying text around it and pasting keeps it a tag", () => {
		let { root, editor, markdown } = withPill();
		editor.run((state) => ({
			...state,
			selection: { anchor: { path: [0], offset: 2 }, focus: { path: [0], offset: 5 } },
		}));
		let data = new DataTransfer();
		root.dispatchEvent(
			new ClipboardEvent("copy", { clipboardData: data, bubbles: true, cancelable: true }),
		);
		expect(data.getData(BLOCKS_MIME_TYPE)).toContain('"name":"mention"');
		expect(data.getData("text/plain")).toContain("@ada");
		editor.run((state) => ({ ...state, selection: caret({ path: [0], offset: 9 }) }));
		root.dispatchEvent(
			new InputEvent("beforeinput", {
				inputType: "insertFromPaste",
				dataTransfer: data,
				cancelable: true,
				bubbles: true,
			}),
		);
		expect(markdown()).toBe('Hi <mention handle="ada" /> ther <mention handle="ada" /> e\n');
	});

	test("copying across paragraphs and pasting keeps the pill and formatting", () => {
		let { root, editor, markdown } = withPill('Hi <mention handle="ada" /> there\n\n**bold** end');
		editor.run((state) => ({
			...state,
			selection: { anchor: { path: [0], offset: 0 }, focus: { path: [1], offset: 4 } },
		}));
		let data = new DataTransfer();
		root.dispatchEvent(
			new ClipboardEvent("copy", { clipboardData: data, bubbles: true, cancelable: true }),
		);
		expect(JSON.parse(data.getData(BLOCKS_MIME_TYPE))).toHaveLength(2);
		expect(data.getData("text/html")).toContain("<strong>");
		editor.run((state) => ({ ...state, selection: caret({ path: [1], offset: 8 }) }));
		root.dispatchEvent(
			new InputEvent("beforeinput", {
				inputType: "insertFromPaste",
				dataTransfer: data,
				cancelable: true,
				bubbles: true,
			}),
		);
		expect(markdown()).toBe(
			'Hi <mention handle="ada" /> there\n\n**bold** endHi <mention handle="ada" /> there\n\n**bold**\n',
		);
	});

	test("cutting across paragraphs removes what it copied", () => {
		let { root, editor, markdown } = withPill("one\n\ntwo\n\nthree");
		editor.run((state) => ({
			...state,
			selection: { anchor: { path: [0], offset: 1 }, focus: { path: [2], offset: 2 } },
		}));
		let data = new DataTransfer();
		root.dispatchEvent(
			new ClipboardEvent("cut", { clipboardData: data, bubbles: true, cancelable: true }),
		);
		expect(JSON.parse(data.getData(BLOCKS_MIME_TYPE))).toHaveLength(3);
		expect(markdown()).toBe("oree\n");
	});

	test("a mention item mapped to a node inserts the pill", async () => {
		let people = mentions<{ label: string }>({
			items: () => [{ label: "ada" }],
			node: (person) => ({
				type: "tag",
				name: "mention",
				attributes: { handle: person.label },
				children: [],
				position: NOWHERE,
			}),
		});
		let { markdown } = mount("", [...defaultExtensions(), people], (editor) => (
			<WysiwygSuggestions suggestions={people} editor={editor} aria-label="People">
				{(person: { label: string }) => person.label}
			</WysiwygSuggestions>
		));
		await type("cc @a");
		await press("Enter");
		await type("hi");
		expect(markdown()).toBe('cc <mention handle="ada" /> hi\n');
	});
});

describe("clear", () => {
	test("empties the editor, keeps focus and takes the next typing", async () => {
		let { root, editor, markdown } = mount("Hello **there**");
		let outside = document.createElement("button");
		document.body.append(outside);
		editor.clear();
		expect(editor.isEmpty).toBe(true);
		expect(document.activeElement).toBe(root);
		expect(markdown()).toBe("");
		await type("next");
		expect(markdown()).toBe("next\n");
		editor.undo();
		editor.undo();
		expect(markdown()).toBe("Hello **there**\n");
	});
});

describe("read-only and disabled", () => {
	/** Draws an editor whose `readOnly` and `disabled` props the test changes. */
	function controlled(source: string) {
		let parsed = Markdown.parse(source, OPTIONS);
		if (parsed.status !== "success") throw parsed.error;
		let form = document.createElement("form");
		document.body.append(form);
		let editor = new Editor(parsed.data.document, { markdown: OPTIONS });
		let draw = (props: { readOnly?: boolean; disabled?: boolean }) => (
			<WysiwygEditor editor={editor} name="body" aria-label="Body" {...props} />
		);
		mounted = render(draw({}), { container: form });
		let root = form.querySelector<HTMLElement>("[data-wysiwyg]") as HTMLElement;
		let field = form.elements.namedItem("body") as HTMLInputElement;
		let rerender = (props: { readOnly?: boolean; disabled?: boolean }) => {
			mounted?.root.render(draw(props));
			mounted?.root.flush();
		};
		return { root, editor, field, form, rerender, markdown: () => fieldMarkdown(form) };
	}

	test("read-only refuses typing, keys, paste and commands, but selects, copies and takes patches", async () => {
		let { root, editor, rerender, markdown } = controlled("Hello\n\n- [ ] task");
		rerender({ readOnly: true });
		expect(root.getAttribute("contenteditable")).toBe("false");
		expect(root.getAttribute("aria-readonly")).toBe("true");
		expect(root.hasAttribute("aria-disabled")).toBe(false);
		expect(root.tabIndex).toBe(0);
		root.focus();
		expect(document.activeElement).toBe(root);
		root.dispatchEvent(
			new InputEvent("beforeinput", {
				inputType: "insertText",
				data: "x",
				cancelable: true,
				bubbles: true,
			}),
		);
		await shortcut("b");
		editor.run((state) => toggleMark(state, "strong"));
		let box = root.querySelector<HTMLInputElement>("[data-check]") as HTMLInputElement;
		expect(box.disabled).toBe(true);
		box.click();
		expect(markdown()).toBe("Hello\n\n- [ ] task\n");
		let text = root.querySelector("p") as HTMLElement;
		getSelection()?.selectAllChildren(text);
		expect(getSelection()?.toString()).toBe("Hello");
		let peer = new Editor(editor.state.document);
		peer.addEventListener("change", (event) => editor.apply(event.patch, { origin: "peer" }));
		peer.run((state) => ({ ...state, selection: caret({ path: [0], offset: 5 }) }));
		peer.run((state) => insertText(state, "!"));
		expect(markdown()).toBe("Hello!\n\n- [ ] task\n");
		expect(root.textContent).toContain("Hello!");
		rerender({});
		expect(root.getAttribute("contenteditable")).toBe("true");
		expect(root.hasAttribute("aria-readonly")).toBe(false);
		expect(root.querySelector<HTMLInputElement>("[data-check]")?.disabled).toBe(false);
	});

	test("disabled leaves the tab order and disables the field, so the form posts nothing for it", () => {
		let { root, field, form, rerender } = controlled("Hello");
		rerender({ disabled: true });
		expect(root.getAttribute("aria-disabled")).toBe("true");
		expect(root.hasAttribute("aria-readonly")).toBe(false);
		expect(root.hasAttribute("tabindex")).toBe(false);
		expect(field.disabled).toBe(true);
		expect(new FormData(form).has("body")).toBe(false);
		rerender({});
		expect(field.disabled).toBe(false);
		expect(new FormData(form).has("body")).toBe(true);
	});

	test("the block handle starts no drag while read-only", () => {
		let { editor } = controlled("one\n\ntwo");
		mounted?.root.render(
			<>
				<WysiwygEditor editor={editor} name="body" aria-label="Body" readOnly />
				<WysiwygBlockHandle editor={editor} aria-label="Move" />
			</>,
		);
		mounted?.root.flush();
		let grip = document.querySelector<HTMLElement>("[data-wysiwyg-handle]") as HTMLElement;
		let drag = new DragEvent("dragstart", {
			cancelable: true,
			bubbles: true,
			dataTransfer: new DataTransfer(),
		});
		grip.dispatchEvent(drag);
		expect(drag.defaultPrevented).toBe(true);
	});
});

describe("two writers on one page", () => {
	/**
	 * Mounts two editors of `source`, each following an authority held in memory, as two
	 * people's browsers do; `flush()` carries every push and commit until none is left.
	 */
	function twoWriters(source: string) {
		let parsed = Markdown.parse(source, OPTIONS);
		if (parsed.status !== "success") throw parsed.error;
		let names = ["ana", "ben"];
		let writers = names.map(() => new Editor(parsed.data.document, { markdown: OPTIONS }));
		let syncs = writers.map(
			(editor, index) => new Collaboration(editor, { client: names[index]!, version: 0 }),
		);
		let authority = createAuthority();
		let container = document.createElement("div");
		document.body.append(container);
		mounted = render(
			<>
				<WysiwygEditor editor={writers[0]!} aria-label="Ana" />
				<WysiwygEditor editor={writers[1]!} aria-label="Ben" />
			</>,
			{ container },
		);
		let roots = [...container.querySelectorAll<HTMLElement>("[data-wysiwyg]")];

		function flush(): void {
			for (let round = 0; round < 20; round++) {
				let moved = false;
				for (let sync of syncs) {
					let push = sync.push();
					if (!push) continue;
					moved = true;
					let outcome = acceptPush(authority, push);
					if (outcome.status === "accepted") {
						authority = outcome.authority;
						for (let each of syncs) each.receive([outcome.commit]);
					} else if (outcome.status === "behind") {
						sync.receive(outcome.commits);
					}
				}
				if (!moved) return;
			}
			throw new Error("The writers never settled");
		}

		function focusAt(index: number, offset: number): void {
			roots[index]!.focus();
			writers[index]!.run((state) => ({ ...state, selection: caret({ path: [0], offset }) }));
		}

		function both(): string[] {
			return writers.map((editor) => {
				let written = Markdown.stringify(editor.state.document);
				if (written.status !== "success") throw written.error;
				return written.data;
			});
		}

		return { writers, roots, flush, focusAt, both };
	}

	test("each writer types in their own editor and sees the other's text", async () => {
		let { roots, flush, focusAt, both } = twoWriters("Hello world");
		focusAt(0, 11);
		await type(" from Ana");
		flush();
		focusAt(1, 0);
		await type("Ben: ");
		flush();
		expect(both()).toEqual(["Ben: Hello world from Ana\n", "Ben: Hello world from Ana\n"]);
		expect(roots.map((root) => root.textContent)).toEqual([
			"Ben: Hello world from Ana",
			"Ben: Hello world from Ana",
		]);
	});

	test("typing at the same spot at once converges, each caret after its own text", async () => {
		let { writers, flush, focusAt, both } = twoWriters("ab");
		focusAt(0, 1);
		await type("1");
		focusAt(1, 1);
		await type("2");
		flush();
		let [ana, ben] = both();
		expect(ana).toBe(ben);
		await type("3");
		flush();
		expect(both()[0]).toBe(both()[1]);
		let offset = writers[1]!.state.selection.focus.offset;
		expect(both()[1]!.slice(0, offset).endsWith("23")).toBe(true);
	});

	test("one writer composes with an input method while the other types in the same paragraph", async () => {
		let { writers, roots, flush, focusAt, both } = twoWriters("Hello");
		focusAt(1, 5);
		await cdp().send("Input.imeSetComposition", { text: "に", selectionStart: 1, selectionEnd: 1 });
		writers[0]!.amend((state) =>
			insertText({ ...state, selection: caret({ path: [0], offset: 0 }) }, "X"),
		);
		flush();
		await cdp().send("Input.imeSetComposition", {
			text: "にほん",
			selectionStart: 3,
			selectionEnd: 3,
		});
		await cdp().send("Input.insertText", { text: "日本" });
		flush();
		expect(both()).toEqual(["XHello日本\n", "XHello日本\n"]);
		await type("!");
		flush();
		expect(both()).toEqual(["XHello日本!\n", "XHello日本!\n"]);
		expect(roots.map((root) => root.textContent)).toEqual(["XHello日本!", "XHello日本!"]);
	});

	test("both deleting the paragraph the other kept leaves somewhere to type", async () => {
		let { writers, roots, flush, focusAt, both } = twoWriters("one\n\ntwo");
		writers[0]!.run((state) => removeBlocks(state, { from: 1, to: 1 }));
		writers[1]!.run((state) => removeBlocks(state, { from: 0, to: 0 }));
		flush();
		expect(both()).toEqual(["", ""]);
		focusAt(0, 0);
		await type("hi");
		flush();
		expect(both()).toEqual(["hi\n", "hi\n"]);
		expect(roots[1]!.textContent).toBe("hi");
	});
});
