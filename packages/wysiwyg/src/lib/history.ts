/**
 * Undo and redo as two stacks of patches, each step holding only what it changed and the
 * selection to return to. Typing in one burst is one step, and a patch someone else made is
 * folded into every step, so an undo takes back only this editor's own edits.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Patch } from "./patch.js";
import type { EditorState, Selection } from "./state.js";

import { applyPatch, diff, transform } from "./patch.js";
import { clampSelection } from "./state.js";

/** One undo or redo: the patch that steps through it and the selection it leaves. */
export interface Step {
	patch: Patch;
	selection: Selection;
}

/** The steps an undo and a redo take, most recent last. */
export interface History {
	past: Step[];
	future: Step[];
	/** The kind and time of the last recorded edit, which decide whether the next one joins it. */
	last?: { kind: string; time: number };
}

/** How long a pause in typing ends one undo step and starts the next. */
const GROUP_MS = 1000;

/** The most steps each stack keeps; the oldest step is forgotten past it. */
const LIMIT = 200;

/** @returns A history with nothing to undo or redo */
export function createHistory(): History {
	return { past: [], future: [] };
}

/**
 * Records an edit of `kind` from `before` to `after` at `time`. An edit of the same kind
 * as the last, within a second of it, joins the last step; any edit clears the redo stack.
 *
 * @param history - The history so far
 * @param before - The state the edit started from
 * @param after - The state it produced
 * @param kind - What the edit was, such as an input type; only `insertText` steps join
 * @param time - When it happened, in milliseconds
 */
export function record(
	history: History,
	before: EditorState,
	after: EditorState,
	kind: string,
	time: number,
): History {
	let previous = history.past.at(-1);
	let joins =
		kind === "insertText" &&
		history.last?.kind === kind &&
		time - history.last.time < GROUP_MS &&
		previous !== undefined;
	let patch = diff(after.document, before.document);
	let step: Step = { patch, selection: before.selection };
	if (joins && previous) {
		let start = applyPatch(after.document, [...patch, ...previous.patch]);
		step = { patch: diff(after.document, start), selection: previous.selection };
	}
	let past = joins ? [...history.past.slice(0, -1), step] : [...history.past, step];
	return { past: past.slice(-LIMIT), future: [], last: { kind, time } };
}

/** @returns The history and state an undo leaves, or `undefined` when there is nothing to undo */
export function undo(
	history: History,
	current: EditorState,
): { history: History; state: EditorState } | undefined {
	let step = history.past.at(-1);
	if (!step) return undefined;
	let state = stepTo(current, step);
	let back: Step = { patch: diff(state.document, current.document), selection: current.selection };
	return {
		history: { past: history.past.slice(0, -1), future: [...history.future, back].slice(-LIMIT) },
		state,
	};
}

/** @returns The history and state a redo leaves, or `undefined` when there is nothing to redo */
export function redo(
	history: History,
	current: EditorState,
): { history: History; state: EditorState } | undefined {
	let step = history.future.at(-1);
	if (!step) return undefined;
	let state = stepTo(current, step);
	let back: Step = { patch: diff(state.document, current.document), selection: current.selection };
	return {
		history: { past: [...history.past, back].slice(-LIMIT), future: history.future.slice(0, -1) },
		state,
	};
}

/** @returns The state `step` leads to from `current` */
function stepTo(current: EditorState, step: Step): EditorState {
	let document = applyPatch(current.document, step.patch);
	return { document, selection: clampSelection(document, step.selection), marks: null };
}

/**
 * Folds a patch made elsewhere into the history, so each step still takes back only its
 * own change; a step whose change the patch removed entirely is dropped.
 *
 * @param history - The history, written against the document before `patch`
 * @param patch - The patch applied to the current document
 */
export function rebase(history: History, patch: Patch): History {
	return { past: rebaseSteps(history.past, patch), future: rebaseSteps(history.future, patch) };
}

/**
 * Rebases a stack newest first: each step applies to the document the newer steps leave, so
 * the patch is carried back through every step before it meets the next.
 */
function rebaseSteps(steps: Step[], patch: Patch): Step[] {
	let carried = patch;
	let result: Step[] = [];
	for (let step of [...steps].reverse()) {
		let moved = transform(step.patch, carried);
		carried = transform(carried, step.patch);
		if (moved.length > 0) result.unshift({ ...step, patch: moved });
	}
	return result;
}
