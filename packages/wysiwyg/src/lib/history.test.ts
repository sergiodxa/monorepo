/**
 * Undo and redo over recorded patches, with typing in one burst grouped into one step and a
 * patch made elsewhere folded in so undo takes back only this editor's edits.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { EditorState, History } from "../index.js";

import {
	applyPatch,
	createHistory,
	diff,
	insertParagraph,
	insertText,
	rebase,
	record,
	redo,
	undo,
} from "../index.js";
import { marked, stateOf } from "../test/helpers.js";

/** Applies `edit` to `state` and records it, as the editor does. */
function edit(
	history: History,
	state: EditorState,
	next: EditorState,
	kind: string,
	time: number,
): { history: History; state: EditorState } {
	return { history: record(history, state, next, kind, time), state: next };
}

describe("history", () => {
	test("undoes a burst of typing as one step, and redoes it", () => {
		let start = stateOf("|");
		let step = { history: createHistory(), state: start };
		for (let [index, letter] of ["a", "b", "c"].entries()) {
			step = edit(
				step.history,
				step.state,
				insertText(step.state, letter),
				"insertText",
				index * 100,
			);
		}
		expect(step.history.past).toHaveLength(1);
		let undone = undo(step.history, step.state);
		expect(undone && marked(undone.state)).toBe("|\n");
		let redone = undone && redo(undone.history, undone.state);
		expect(redone && marked(redone.state)).toBe("abc|\n");
	});

	test("starts a new step after a pause or another kind of edit", () => {
		let step = { history: createHistory(), state: stateOf("|") };
		step = edit(step.history, step.state, insertText(step.state, "a"), "insertText", 0);
		step = edit(step.history, step.state, insertText(step.state, "b"), "insertText", 5000);
		step = edit(step.history, step.state, insertParagraph(step.state), "insertParagraph", 5100);
		expect(step.history.past).toHaveLength(3);
	});

	test("clears the redo stack on a new edit", () => {
		let state = stateOf("|");
		let step = edit(createHistory(), state, insertText(state, "a"), "insertText", 0);
		let undone = undo(step.history, step.state);
		expect(undone?.history.future).toHaveLength(1);
		let again =
			undone && edit(undone.history, undone.state, insertText(undone.state, "b"), "insertText", 10);
		expect(again?.history.future).toEqual([]);
	});

	test("has nothing to undo or redo when empty", () => {
		let state = stateOf("|");
		expect(undo(createHistory(), state)).toBeUndefined();
		expect(redo(createHistory(), state)).toBeUndefined();
	});

	test("keeps only what a step changed", () => {
		let state = stateOf("one\n\ntwo\n\nthr|ee");
		let step = edit(createHistory(), state, insertText(state, "x"), "insertText", 0);
		expect(step.history.past[0]?.patch).toEqual([
			{ op: "splice", path: "/children/2/children/0/value", offset: 3, remove: 1, insert: "" },
		]);
	});
});

describe("rebase", () => {
	test("an undo after someone else's edit takes back only the local one", () => {
		let state = stateOf("mine|\n\ntheirs");
		let local = edit(createHistory(), state, insertText(state, "!"), "insertText", 0);
		let remote = [
			{
				op: "splice" as const,
				path: "/children/1/children/0/value",
				offset: 6,
				remove: 0,
				insert: "?",
			},
		];
		let document = applyPatch(local.state.document, remote);
		let history = rebase(local.history, remote);
		let undone = undo(history, { ...local.state, document });
		expect(undone && marked(undone.state)).toBe("mine|\n\ntheirs?\n");
	});

	test("an undo still lands after someone else added a block before it", () => {
		let state = stateOf("a|");
		let local = edit(createHistory(), state, insertText(state, "b"), "insertText", 0);
		let added = stateOf("new\n\nab|");
		let remote = diff(local.state.document, added.document);
		let document = applyPatch(local.state.document, remote);
		let undone = undo(rebase(local.history, remote), { ...local.state, document });
		expect(undone?.state.document).toEqual(stateOf("new\n\na|").document);
	});

	test("a step whose text someone else deleted is dropped", () => {
		let state = stateOf("keep\n\ngo|");
		let local = edit(createHistory(), state, insertText(state, "!"), "insertText", 0);
		let remote = [{ op: "remove" as const, path: "/children/1" }];
		expect(rebase(local.history, remote).past).toEqual([]);
	});
});
