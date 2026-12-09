/**
 * Undo and redo as two stacks of states. States are immutable and share every subtree an
 * edit left alone, so keeping each one costs only the path an edit copied. Typing in one
 * burst is one step, so an undo takes back a word rather than a letter.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EditorState } from "./state.js";

/** The states an undo and a redo return to, most recent last. */
export interface History {
	past: EditorState[];
	future: EditorState[];
	/** The kind and time of the last recorded edit, which decide whether the next one joins it. */
	last?: { kind: string; time: number };
}

/** How long a pause in typing ends one undo step and starts the next. */
const GROUP_MS = 1000;

/** The most states each stack keeps; the oldest step is forgotten past it. */
const LIMIT = 200;

/** @returns A history with nothing to undo or redo */
export function createHistory(): History {
	return { past: [], future: [] };
}

/**
 * Records that an edit of `kind` left `before` behind at `time`. An edit of the same kind
 * as the last, within a second of it, joins the last step; any edit clears the redo stack.
 *
 * @param history - The history so far
 * @param before - The state the edit started from
 * @param kind - What the edit was, such as an input type; only `insertText` steps join
 * @param time - When it happened, in milliseconds
 */
export function record(history: History, before: EditorState, kind: string, time: number): History {
	let joins =
		kind === "insertText" &&
		history.last?.kind === kind &&
		time - history.last.time < GROUP_MS &&
		history.past.length > 0;
	return {
		past: joins ? history.past : [...history.past, before].slice(-LIMIT),
		future: [],
		last: { kind, time },
	};
}

/** @returns The history and state an undo leaves, or `undefined` when there is nothing to undo */
export function undo(
	history: History,
	current: EditorState,
): { history: History; state: EditorState } | undefined {
	let state = history.past.at(-1);
	if (!state) return undefined;
	return {
		history: {
			past: history.past.slice(0, -1),
			future: [...history.future, current].slice(-LIMIT),
		},
		state,
	};
}

/** @returns The history and state a redo leaves, or `undefined` when there is nothing to redo */
export function redo(
	history: History,
	current: EditorState,
): { history: History; state: EditorState } | undefined {
	let state = history.future.at(-1);
	if (!state) return undefined;
	return {
		history: {
			past: [...history.past, current].slice(-LIMIT),
			future: history.future.slice(0, -1),
		},
		state,
	};
}
