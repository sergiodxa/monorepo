/**
 * A command written outside the package from its exported helpers, so the helpers a command
 * author reaches for keep working together the way the guide shows them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { marked, stateOf } from "./test/helpers.js";

import type { EditorState } from "./index.js";

import { replaceAt, runsAt, settle, textblockAt, withRuns } from "./index.js";

/** Drops every mark in the textblock holding the caret, leaving the caret where it was. */
function clearFormatting(state: EditorState): EditorState {
	let path = state.selection.focus.path;
	let block = textblockAt(state.document, path);
	if (!block) return state;
	let runs = runsAt(state.document, path).map((run) => ({ ...run, marks: [] }));
	return settle(replaceAt(state.document, path, [withRuns(block, runs)]), state.selection);
}

test("a command built from the exported helpers rewrites one block and keeps the caret", () => {
	expect(marked(clearFormatting(stateOf("**bo|ld** and _it_\n\nkeep **this**")))).toBe(
		"bo|ld and it\n\nkeep **this**\n",
	);
});
