/**
 * Inline atoms such as a mention pill or a sprite emoji tag, inserted by a command, a mention
 * pick or a shortcode, then typed around and deleted, each checked as the Markdown it writes
 * with the tag the app registered.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Markdown } from "@sdxc/markdown";

import { describe, expect, test } from "vitest";

import type { EditorState, InputRule, Mention } from "../index.js";

import {
	applyInputRules,
	deleteBackward,
	deleteForward,
	Editor,
	insertInline,
	insertText,
	markdownRules,
	mentions,
	shortcodeRule,
} from "../index.js";
import { markdownOf, marked, stateOf } from "../test/helpers.js";

import { NO_POSITION } from "./tree.js";

/** The inline tags the fixtures use, registered as an app registers them. */
const OPTIONS: Markdown.Options = {
	tags: { mention: { content: "none" }, emoji: { content: "none" } },
};

/** @returns A `<mention>` pill naming `handle` */
function pill(handle: string): Markdown.Tag {
	return {
		type: "tag",
		name: "mention",
		attributes: { handle },
		children: [],
		position: NO_POSITION,
	};
}

/** @returns `source` read with the fixtures' tags, its selection where it is marked */
function at(source: string): EditorState {
	return stateOf(source, OPTIONS);
}

/** @returns The state after typing `keys` one at a time, `rules` running after each */
function typed(state: EditorState, keys: string, rules: InputRule[]): EditorState {
	let current = state;
	for (let key of keys) {
		current = insertText(current, key);
		current = applyInputRules(current, rules) ?? current;
	}
	return current;
}

describe("insertInline", () => {
	test("puts the node at the caret and the caret after it", () => {
		expect(marked(insertInline(at("Hi | there"), pill("ada")))).toBe(
			'Hi <mention handle="ada" />| there\n',
		);
	});

	test("replaces the selection", () => {
		expect(marked(insertInline(at("Hi «you» there"), pill("ada")))).toBe(
			'Hi <mention handle="ada" />| there\n',
		);
	});

	test("takes the marks around the caret, so a pill inside bold text stays bold", () => {
		expect(markdownOf(insertInline(at("**a|b**"), pill("ada")))).toBe(
			'**a<mention handle="ada" />b**\n',
		);
	});

	test("leaves a code block as it is", () => {
		let state = at("```\na|\n```");
		expect(insertInline(state, pill("ada"))).toBe(state);
	});
});

describe("an inline tag as one character", () => {
	let source = '|Hi <mention handle="ada" /> there';

	test("round-trips through parse, an edit and stringify as the same tag", () => {
		let state = insertText(at(source.replace("|", "") + "|"), "!");
		expect(marked(state)).toBe('Hi <mention handle="ada" /> there!|\n');
	});

	test("Backspace after it removes the whole tag", () => {
		let state = at(source);
		let after = { ...state, selection: caretAt(state, 4) };
		expect(marked(deleteBackward(after))).toBe("Hi | there\n");
	});

	test("Delete before it removes the whole tag", () => {
		let state = at(source);
		let before = { ...state, selection: caretAt(state, 3) };
		expect(marked(deleteForward(before))).toBe("Hi | there\n");
	});

	test("text typed on either side lands outside it", () => {
		let state = at(source);
		let left = insertText({ ...state, selection: caretAt(state, 3) }, "x");
		let right = insertText({ ...left, selection: caretAt(left, 5) }, "y");
		expect(marked(right)).toBe('Hi x<mention handle="ada" />y| there\n');
	});
});

/** @returns A caret at `offset` in the first textblock of `state` */
function caretAt(state: EditorState, offset: number): EditorState["selection"] {
	let point = { path: state.selection.focus.path, offset };
	return { anchor: point, focus: point };
}

describe("mentions with a node", () => {
	test("writes the node the item maps to, and a space", () => {
		let people = mentions<Mention>({
			items: () => [{ label: "ada" }],
			node: (person) => pill(person.label),
		});
		let editor = new Editor(at("|").document, { extensions: [people] });
		editor.run((state) => insertText(state, "cc @a"), "insertText");
		people.pick();
		expect(marked(editor.state)).toBe('cc <mention handle="ada" /> |\n');
	});

	test("writes the plain handle when the mapping returns nothing", () => {
		let people = mentions<Mention>({ items: () => [{ label: "ada" }], node: () => undefined });
		let editor = new Editor(at("|").document, { extensions: [people] });
		editor.run((state) => insertText(state, "@a"), "insertText");
		people.pick();
		expect(marked(editor.state)).toBe("@ada |\n");
	});
});

describe("shortcodeRule", () => {
	let sprite: Markdown.Tag = {
		type: "tag",
		name: "emoji",
		attributes: { name: "blob" },
		children: [],
		position: NO_POSITION,
	};
	let rules = [...markdownRules(), shortcodeRule((name) => ({ party: "🎉", blob: sprite })[name])];

	test("turns a completed shortcode into its glyph", () => {
		expect(marked(typed(at("|"), "yay :party:", rules))).toBe("yay 🎉|\n");
	});

	test("turns a completed shortcode into an inline node", () => {
		expect(marked(typed(at("|"), ":blob: hi", rules))).toBe('<emoji name="blob" /> hi|\n');
	});

	test("leaves an unknown name and a time as typed", () => {
		expect(marked(typed(at("|"), ":nope: at 10:30:", rules))).toBe(":nope: at 10:30:|\n");
	});

	test("leaves code alone: a code block, a code span and one still open", () => {
		expect(marked(typed(at("```\n|\n```"), ":party:", rules))).toBe("```\n:party:|\n```\n");
		expect(markdownOf(typed(at("`a|b`"), " :party:", rules))).toBe("`a :party:b`\n");
		expect(marked(typed(at("|"), "`:party:", rules))).toBe("\\`:party:|\n");
	});

	test("undo after the rule brings the typed shortcode back", () => {
		let editor = new Editor(at("|").document, { extensions: [{ rules }] });
		editor.run((state) => typed(state, ":party", rules), "insertText");
		editor.run((state) => insertText(state, ":"), "insertText");
		editor.run((state) => applyInputRules(state, rules) ?? state, "inputRule");
		expect(marked(editor.state)).toBe("🎉|\n");
		editor.undo();
		expect(marked(editor.state)).toBe(":party:|\n");
	});
});
