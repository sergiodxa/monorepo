/**
 * Cross-references typed through Chromium's input pipeline: the highlight lands on the
 * reference as it is typed, and one `resolve` answers does not exist moves to the unknown
 * highlight, while the document keeps exactly the text typed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type {} from "@vitest/browser-playwright";

import { Markdown } from "@sdxc/markdown";
import { github } from "@sdxc/markdown/plugin/cross-references";
import { afterEach, describe, expect, test } from "vitest";
import { cdp } from "vitest/browser";

import type { Extension } from "./index.js";

import { crossReferences, defaultExtensions, Editor } from "./index.js";

const SYNTAX = [github({ repository: "acme/app" })] as const;

let editors: Editor[] = [];

afterEach(() => {
	for (let editor of editors) editor.detach();
	editors = [];
	document.body.replaceChildren();
});

/** Attaches an editor on `source` to a new element and puts the caret at its end. */
function mount(source: string, extension: Extension): Editor {
	let parsed = Markdown.parse(source, { crossReferences: SYNTAX });
	if (parsed.status !== "success") throw parsed.error;
	let root = document.createElement("div");
	document.body.append(root);
	let editor = new Editor(parsed.data.document, {
		extensions: [...defaultExtensions(), extension],
	});
	editors.push(editor);
	editor.attach(root);
	root.focus();
	let range = document.createRange();
	range.selectNodeContents(root.querySelector("[data-textblock]") as HTMLElement);
	range.collapse(false);
	getSelection()?.removeAllRanges();
	getSelection()?.addRange(range);
	return editor;
}

/** Types `text` through the browser, as a keyboard's committed text arrives. */
async function type(text: string): Promise<void> {
	for (let character of text) await cdp().send("Input.insertText", { text: character });
}

/** @returns The text each range of the named highlight covers */
function highlighted(name: string): string[] {
	return [...(CSS.highlights.get(name) ?? [])].map((range) => (range as Range).toString());
}

/** @returns The document written as Markdown */
function markdownOf(editor: Editor): string {
	let written = Markdown.stringify(editor.state.document);
	if (written.status === "failure") throw written.error;
	return written.data;
}

describe("crossReferences", () => {
	test("typing `Fixes #12` paints the reference highlight on `#12`", async () => {
		let editor = mount("", crossReferences(SYNTAX));
		await type("Fixes #12");
		expect(highlighted("reference")).toEqual(["#12"]);
		expect(markdownOf(editor)).toBe("Fixes #12\n");
		await type("a");
		expect(highlighted("reference")).toEqual([]);
	});

	test("a reference resolve answers null for moves to the unknown highlight", async () => {
		let extension = crossReferences(SYNTAX, {
			delay: 0,
			resolve: async (references) =>
				references.map((reference) => (reference.written === "#12" ? { title: "Login" } : null)),
		});
		mount("See #12 and #9999", extension);
		expect(highlighted("reference")).toEqual(["#12", "#9999"]);
		await expect.poll(() => highlighted("reference-unknown")).toEqual(["#9999"]);
		expect(highlighted("reference")).toEqual(["#12"]);
	});
});
