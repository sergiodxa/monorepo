/**
 * The suggestion engine driven through an editor with no element: typing after a trigger
 * opens it, the query filters or looks items up, and a pick replaces the trigger and query.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Mention, Suggestions } from "../index.js";

import { defaultExtensions, Editor, insertText, mentions, slashCommands } from "../index.js";
import { marked, stateOf } from "../test/helpers.js";

/** @returns An editor over `source` with `suggestions` among its extensions */
function editorWith<Item>(source: string, suggestions: Suggestions<Item>): Editor {
	let editor = new Editor(stateOf(source).document, {
		extensions: [...defaultExtensions(), suggestions],
	});
	editor.run((state) => ({ ...state, selection: stateOf(source).selection }));
	return editor;
}

/** Types `text` into `editor`. */
function type(editor: Editor, text: string): void {
	editor.run((state) => insertText(state, text), "insertText");
}

describe("slashCommands", () => {
	test("opens on a slash at the start of a paragraph and filters as the query grows", () => {
		let slash = slashCommands();
		let editor = editorWith("one\n\n|two", slash);
		type(editor, "/");
		expect(slash.open).toBe(true);
		expect(slash.items.length).toBeGreaterThan(5);
		type(editor, "h2");
		expect(slash.items.map((item) => item.label)).toEqual(["Heading 2"]);
	});

	test("turns the block into the picked command, removing what was typed", () => {
		let slash = slashCommands();
		let editor = editorWith("|Title", slash);
		type(editor, "/head");
		slash.highlight(1);
		slash.pick();
		expect(slash.open).toBe(false);
		expect(marked(editor.state)).toBe("## |Title\n");
	});

	test("stays closed for a slash inside a sentence", () => {
		let slash = slashCommands();
		let editor = editorWith("and|", slash);
		type(editor, "/or");
		expect(slash.open).toBe(false);
	});

	test("closes on a space and stays closed after Escape until the trigger is left", () => {
		let slash = slashCommands();
		let editor = editorWith("|", slash);
		type(editor, "/");
		slash.dismiss();
		type(editor, "h");
		expect(slash.open).toBe(false);
		type(editor, " ");
		expect(slash.open).toBe(false);
	});
});

describe("mentions", () => {
	test("looks items up, drops a stale answer and links the pick", async () => {
		let answers: { query: string; aborted: () => boolean; resolve: (items: Mention[]) => void }[] =
			[];
		let people = mentions({
			items(query, { signal }) {
				return new Promise<Mention[]>((resolve) => {
					answers.push({ query, aborted: () => signal.aborted, resolve });
				});
			},
		});
		let editor = editorWith("Hi|", people);
		type(editor, " @a");
		type(editor, "d");
		expect(people.loading).toBe(true);
		expect(answers.map((answer) => [answer.query, answer.aborted()])).toEqual([
			["a", true],
			["ad", false],
		]);
		answers[1]?.resolve([{ label: "ada", href: "/people/ada" }]);
		await Promise.resolve();
		expect(people.items).toEqual([{ label: "ada", href: "/people/ada" }]);
		people.pick();
		expect(marked(editor.state)).toBe("Hi [@ada](/people/ada) |\n");
	});
});
