/**
 * Undo and redo over recorded states, with typing in one burst grouped into one step.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { createHistory, insertParagraph, insertText, record, redo, undo } from "../index.js";
import { marked, stateOf } from "../test/helpers.js";

describe("history", () => {
	test("undoes a burst of typing as one step, and redoes it", () => {
		let start = stateOf("|");
		let history = createHistory();
		let state = start;
		for (let [index, letter] of ["a", "b", "c"].entries()) {
			history = record(history, state, "insertText", index * 100);
			state = insertText(state, letter);
		}
		let undone = undo(history, state);
		expect(undone?.state).toBe(start);
		let redone = redo(undone?.history ?? history, undone?.state ?? start);
		expect(redone && marked(redone.state)).toBe("abc|\n");
	});

	test("starts a new step after a pause or another kind of edit", () => {
		let state = stateOf("|");
		let history = record(createHistory(), state, "insertText", 0);
		state = insertText(state, "a");
		history = record(history, state, "insertText", 5000);
		state = insertText(state, "b");
		history = record(history, state, "insertParagraph", 5100);
		state = insertParagraph(state);
		expect(history.past).toHaveLength(3);
	});

	test("clears the redo stack on a new edit", () => {
		let state = stateOf("|");
		let history = record(createHistory(), state, "insertText", 0);
		let undone = undo(history, insertText(state, "a"));
		expect(undone?.history.future).toHaveLength(1);
		expect(record(undone?.history ?? history, state, "insertText", 10).future).toEqual([]);
	});

	test("has nothing to undo or redo when empty", () => {
		let state = stateOf("|");
		expect(undo(createHistory(), state)).toBeUndefined();
		expect(redo(createHistory(), state)).toBeUndefined();
	});
});
