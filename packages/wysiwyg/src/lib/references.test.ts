/**
 * Cross-references in the editor: parsed reference nodes load as the text they were
 * written as and save back unchanged, the extension highlights what the parse would link,
 * asks `resolve` once per reference, and the menus insert references as plain text.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Markdown } from "@sdxc/markdown";
import { github, linear } from "@sdxc/markdown/plugin/cross-references";
import { describe, expect, test, vi } from "vitest";

import type { Decoration, Suggestions } from "../index.js";

import {
	createState,
	crossReferences,
	defaultExtensions,
	Editor,
	insertBlocks,
	insertText,
	markdownOptions,
	mentions,
	referenceSuggestions,
	runsOf,
	textblockAt,
} from "../index.js";
import { markdownClipboard } from "../markdown-clipboard.js";
import { marked, markdownOf, stateOf } from "../test/helpers.js";

const SYNTAX = [github({ repository: "acme/app" }), linear({ teams: ["ENG"] })] as const;

/** @returns The document `source` parses to with {@link SYNTAX} recognized */
function parsed(source: string): Markdown.Document {
	let result = Markdown.parse(source, { crossReferences: SYNTAX });
	if (result.status === "failure") throw result.error;
	return result.data.document;
}

/** @returns An editor over `source` (with a `|` caret) and `extension` among its extensions */
function editorWith(source: string, ...extensions: Editor.Options["extensions"] & {}): Editor {
	let state = stateOf(source);
	let editor = new Editor(state.document, { extensions: [...defaultExtensions(), ...extensions] });
	editor.run((current) => ({ ...current, selection: state.selection }));
	return editor;
}

/** Types `text` into `editor`. */
function type(editor: Editor, text: string): void {
	editor.run((state) => insertText(state, text), "insertText");
}

/** @returns Each text decoration as the text it covers and its highlight */
function painted(editor: Editor, decorations: Decoration[]): string[] {
	return decorations.flatMap((decoration) => {
		if ("block" in decoration) return [];
		let block = textblockAt(editor.state.document, decoration.from.path);
		let text = block ? plainText(runsOf(block)) : "";
		return [`${text.slice(decoration.from.offset, decoration.to.offset)}:${decoration.highlight}`];
	});
}

/** @returns The characters `runs` spell, an atom as one placeholder character */
function plainText(runs: ReturnType<typeof runsOf>): string {
	return runs.map((run) => (run.kind === "text" ? run.text : "\u{fffc}")).join("");
}

/** Waits for timers and the promises they start to settle. */
async function settle(): Promise<void> {
	await new Promise((resolve) => setTimeout(resolve, 5));
}

describe("normalization", () => {
	test("loads parsed references as the text they were written as", () => {
		let state = createState(parsed("Fixes #12, see ENG-381 and acme/api#3"));
		let block = state.document.children[0] as Markdown.Paragraph;
		expect(runsOf(block)).toEqual([
			{ kind: "text", text: "Fixes #12, see ENG-381 and acme/api#3", marks: [] },
		]);
	});

	test("round-trips a parsed document with references through stringify", () => {
		let source = "Fixes #12 by @octo, see **ENG-381** and acme/api@a1b2c3d\n\n- [x] closes #4\n";
		expect(markdownOf(createState(parsed(source)))).toBe(source);
	});

	test("reads pasted references as text, in every pasted block", () => {
		let blocks =
			markdownClipboard().pastedText?.("Duplicate of #7\n\n- see #8\n\nand #9", {
				crossReferences: SYNTAX,
			}) ?? [];
		let state = insertBlocks(stateOf("|"), blocks);
		expect(markdownOf(state)).toBe("Duplicate of #7\n\n- see #8\n\nand #9\n");
		expect(JSON.stringify(state.document)).not.toContain("crossReference");
	});

	test("hands the syntaxes to markdownOptions, after the app's own", () => {
		let wiki = github({ kinds: ["user"] });
		let options = markdownOptions([crossReferences(SYNTAX)], { crossReferences: [wiki] });
		expect(options.crossReferences).toEqual([wiki, ...SYNTAX]);
	});
});

describe("crossReferences", () => {
	test("highlights each reference the parse would find, and nothing in code or links", () => {
		let references = crossReferences(SYNTAX);
		let editor = editorWith("Fixes #12 and `#13` [#14](/x) ENG-381 **@octo**|", references);
		let found = references.references(editor.state);
		expect(found.map((reference) => reference.written)).toEqual(["#12", "ENG-381", "@octo"]);
		expect(painted(editor, references.decorations(editor.state, editor))).toEqual([
			"#12:reference",
			"ENG-381:reference",
			"@octo:reference",
		]);
	});

	test("reads a link or code before a reference as a word, as the parse does", () => {
		let references = crossReferences(SYNTAX);
		let editor = editorWith("[a](/a)#1 `b`#2 c #3|", references);
		expect(references.references(editor.state).map((reference) => reference.written)).toEqual([
			"#3",
		]);
	});

	test("highlights a reference as it is typed", () => {
		let references = crossReferences(SYNTAX, { highlight: "ref" });
		let editor = editorWith("Fixes|", references);
		type(editor, " #12");
		expect(painted(editor, references.decorations(editor.state, editor))).toEqual(["#12:ref"]);
		expect(markdownOf(editor.state)).toBe("Fixes #12\n");
	});

	test("asks resolve once per reference and marks the ones that do not exist", async () => {
		let resolve = vi.fn(async (asked: { written: string }[]) =>
			asked.map((each) => (each.written === "#9999" ? null : { title: "Login" })),
		);
		let references = crossReferences(SYNTAX, { resolve, delay: 0 });
		let editor = editorWith("Fixes #12 and #9999|", references);
		references.decorations(editor.state, editor);
		await settle();

		expect(resolve).toHaveBeenCalledTimes(1);
		expect(resolve.mock.calls[0]?.[0].map((each) => each.written)).toEqual(["#12", "#9999"]);
		expect(references.info({ source: "github", written: "#12" })).toEqual({ title: "Login" });
		expect(painted(editor, references.decorations(editor.state, editor))).toEqual([
			"#12:reference",
			"#9999:reference-unknown",
		]);

		type(editor, " #12");
		references.decorations(editor.state, editor);
		await settle();
		expect(resolve).toHaveBeenCalledTimes(1);
	});

	test("aborts a lookup whose references all left, and asks again when one returns", async () => {
		let signals: AbortSignal[] = [];
		let resolve = vi.fn(
			(_asked: unknown[], { signal }: { signal: AbortSignal }) =>
				new Promise<null[]>(() => {
					signals.push(signal);
				}),
		);
		let references = crossReferences(SYNTAX, { resolve, delay: 0 });
		let editor = editorWith("|", references);
		type(editor, "#5");
		references.decorations(editor.state, editor);
		await settle();
		expect(resolve).toHaveBeenCalledTimes(1);

		editor.run(() => createState(parsed("")), "replace");
		references.decorations(editor.state, editor);
		expect(signals[0]?.aborted).toBe(true);

		type(editor, "#5");
		references.decorations(editor.state, editor);
		await settle();
		expect(resolve).toHaveBeenCalledTimes(2);
	});

	test("asks again after a lookup fails", async () => {
		let resolve = vi.fn(async () => {
			throw new Error("offline");
		});
		let references = crossReferences(SYNTAX, { resolve, delay: 0 });
		let editor = editorWith("#1|", references);
		references.decorations(editor.state, editor);
		await settle();
		type(editor, "!");
		references.decorations(editor.state, editor);
		await settle();
		expect(resolve).toHaveBeenCalledTimes(2);
		expect(references.info({ source: "github", written: "#1" })).toBeUndefined();
	});
});

describe("referenceSuggestions", () => {
	test("replaces the trigger and query with the picked reference as plain text", async () => {
		let menu = referenceSuggestions({
			items: (query) => [{ written: `#${query}2`, title: "Login" }],
		});
		let editor = editorWith("Fixes|", menu);
		type(editor, " #1");
		expect(menu.open).toBe(true);
		expect(menu.query).toBe("1");
		menu.pick();
		expect(marked(editor.state)).toBe("Fixes #12 |\n");
		expect(editor.state.document.children[0]).toMatchObject({
			children: [{ type: "text", value: "Fixes #12 " }],
		});
	});
});

describe("mentions", () => {
	test("inserts a plain-text mention for an item without href", () => {
		let menu: Suggestions<{ label: string }> = mentions({ items: () => [{ label: "octo" }] });
		let editor = editorWith("cc|", menu);
		type(editor, " @oc");
		menu.pick();
		expect(marked(editor.state)).toBe("cc @octo |\n");
	});

	test("still links an item with href", () => {
		let menu = mentions({ items: () => [{ label: "octo", href: "/u/octo" }] });
		let editor = editorWith("cc|", menu);
		type(editor, " @oc");
		menu.pick();
		expect(marked(editor.state)).toBe("cc [@octo](/u/octo) |\n");
	});
});
