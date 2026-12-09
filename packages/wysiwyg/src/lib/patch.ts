/**
 * Edits as patches: JSON Patch `add`, `remove` and `replace` addressed by JSON Pointer, plus
 * `splice` for text, which keeps where in a string a change happened. A patch is computed by
 * diffing two documents, skipping every subtree the edit left as the same object.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Markdown } from "@sdxc/markdown";

import type { Point, Selection } from "./state.js";
import type { Path } from "./tree.js";

import { segmentable } from "./edit.js";
import { runsOf } from "./runs.js";
import { clampSelection, textblockAt } from "./state.js";

/** One change to a document, its `path` a JSON Pointer such as `/children/2/children/0/value`. */
export type Operation =
	| { op: "add"; path: string; value: unknown }
	| { op: "remove"; path: string }
	| { op: "replace"; path: string; value: unknown }
	| { op: "splice"; path: string; offset: number; remove: number; insert: string };

/** The operations one edit made, applied in order. */
export type Patch = Operation[];

/** A JSON value as documents hold them. */
type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

/** @returns The pointer segment for `key`, escaped as JSON Pointer requires */
function segment(key: string | number): string {
	return String(key).replaceAll("~", "~0").replaceAll("/", "~1");
}

/** @returns The segments of `pointer`, unescaped */
export function segmentsOf(pointer: string): string[] {
	if (pointer === "") return [];
	return pointer
		.slice(1)
		.split("/")
		.map((part) => part.replaceAll("~1", "/").replaceAll("~0", "~"));
}

/** @returns A pointer from segments */
export function pointerOf(segments: (string | number)[]): string {
	return segments.map((part) => `/${segment(part)}`).join("");
}

/** @returns Whether two JSON values are equal, comparing objects by their contents */
function same(a: unknown, b: unknown): boolean {
	if (a === b) return true;
	if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
	if (Array.isArray(a) !== Array.isArray(b)) return false;
	let keysA = Object.keys(a);
	let keysB = Object.keys(b);
	if (keysA.length !== keysB.length) return false;
	return keysA.every((key) =>
		same((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]),
	);
}

/**
 * The operations that turn `before` into `after`. Subtrees that are the same object are
 * skipped, arrays keep their common start and end, and a changed string under `value` is a
 * `splice` of the part between its common prefix and suffix.
 */
export function diff(before: Markdown.Document, after: Markdown.Document): Patch {
	let patch: Patch = [];
	diffValue(before as unknown as Json, after as unknown as Json, [], patch);
	return patch;
}

/** Appends the operations from `a` to `b` at `path` to `patch`. */
function diffValue(a: Json, b: Json, path: (string | number)[], patch: Patch): void {
	if (a === b) return;
	if (typeof a === "string" && typeof b === "string" && path.at(-1) === "value") {
		patch.push(spliceOf(a, b, pointerOf(path)));
		return;
	}
	if (Array.isArray(a) && Array.isArray(b)) return diffArray(a, b, path, patch);
	if (isObject(a) && isObject(b) && a.type === b.type) return diffObject(a, b, path, patch);
	if (isObject(a) && isObject(b) && !("type" in a) && !("type" in b)) {
		return diffObject(a, b, path, patch);
	}
	if (isObject(a) && isObject(b) && isBlock(a) && isBlock(b)) return diffObject(a, b, path, patch);
	if (!same(a, b)) patch.push({ op: "replace", path: pointerOf(path), value: b });
}

/** @returns Whether a value is a plain object */
function isObject(value: Json): value is { [key: string]: Json } {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** The block types whose conversion into one another keeps their children, so a change of type patches only the type. */
const TEXTBLOCKS = new Set(["paragraph", "heading", "code"]);

/** @returns Whether a node is a paragraph, heading or code block */
function isBlock(value: { [key: string]: Json }): boolean {
	return typeof value.type === "string" && TEXTBLOCKS.has(value.type);
}

/** Diffs two objects key by key. */
function diffObject(
	a: { [key: string]: Json },
	b: { [key: string]: Json },
	path: (string | number)[],
	patch: Patch,
): void {
	for (let key of Object.keys(a)) {
		if (!(key in b)) patch.push({ op: "remove", path: pointerOf([...path, key]) });
	}
	for (let key of Object.keys(b)) {
		let next = b[key] as Json;
		if (!(key in a)) patch.push({ op: "add", path: pointerOf([...path, key]), value: next });
		else diffValue(a[key] as Json, next, [...path, key], patch);
	}
}

/**
 * Diffs two arrays: the start and end both share stay, compared by value so a block typed
 * before another reads as an insertion; what lies between is diffed pairwise or replaced.
 */
function diffArray(a: Json[], b: Json[], path: (string | number)[], patch: Patch): void {
	let start = 0;
	while (start < a.length && start < b.length && same(a[start], b[start])) start++;
	let endA = a.length;
	let endB = b.length;
	while (endA > start && endB > start && same(a[endA - 1], b[endB - 1])) {
		endA--;
		endB--;
	}
	if (endA - start === endB - start) {
		for (let index = start; index < endA; index++) {
			diffValue(a[index] as Json, b[index] as Json, [...path, index], patch);
		}
		return;
	}
	let paired = Math.min(endA, endB) - start;
	let pairs = pairable(a.slice(start, endA), b.slice(start, endB));
	if (pairs) {
		for (let index = start; index < start + paired; index++) {
			diffValue(a[index] as Json, b[index] as Json, [...path, index], patch);
		}
	} else {
		paired = 0;
	}
	for (let index = endA - 1; index >= start + paired; index--) {
		patch.push({ op: "remove", path: pointerOf([...path, index]) });
	}
	for (let index = start + paired; index < endB; index++) {
		patch.push({ op: "add", path: pointerOf([...path, index]), value: b[index] as Json });
	}
}

/**
 * @returns Whether the changed middles of two arrays line up item by item from their start,
 * as when Enter splits one paragraph into two: the first stays and the second is new
 */
function pairable(a: Json[], b: Json[]): boolean {
	let count = Math.min(a.length, b.length);
	for (let index = 0; index < count; index++) {
		let left = a[index] as Json;
		let right = b[index] as Json;
		if (isObject(left) && isObject(right) && left.type === right.type) continue;
		if (isObject(left) && isObject(right) && isBlock(left) && isBlock(right)) continue;
		return false;
	}
	return true;
}

/** @returns A splice turning `a` into `b`, covering only what lies between their common prefix and suffix */
function spliceOf(a: string, b: string, path: string): Operation {
	let start = 0;
	while (start < a.length && start < b.length && a[start] === b[start]) start++;
	let endA = a.length;
	let endB = b.length;
	while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
		endA--;
		endB--;
	}
	return { op: "splice", path, offset: start, remove: endA - start, insert: b.slice(start, endB) };
}

/**
 * Applies `patch` to `document`, copying only the containers on each operation's path so
 * every other subtree is shared.
 *
 * @throws {RangeError} When an operation's path leads nowhere in the document
 */
export function applyPatch(document: Markdown.Document, patch: Patch): Markdown.Document {
	let result = document as unknown as Json;
	for (let operation of patch)
		result = applyOperation(result, segmentsOf(operation.path), operation);
	return result as unknown as Markdown.Document;
}

/** Applies one operation at `segments` below `value`. */
function applyOperation(value: Json, segments: string[], operation: Operation): Json {
	let [head, ...rest] = segments;
	if (head === undefined) {
		if (operation.op === "replace") return operation.value as Json;
		throw new RangeError(`Cannot ${operation.op} the document itself`);
	}
	if (rest.length === 0) return applyAt(value, head, operation);
	let child = childOf(value, head, operation.path);
	return withChild(value, head, applyOperation(child, rest, operation));
}

/** Applies an operation whose target is `key` of `container`. */
function applyAt(container: Json, key: string, operation: Operation): Json {
	if (Array.isArray(container)) {
		let index = key === "-" ? container.length : Number(key);
		let limit = operation.op === "add" ? container.length : container.length - 1;
		if (!Number.isInteger(index) || index < 0 || index > limit) {
			throw new RangeError(`${operation.path} leads nowhere`);
		}
		let next = [...container];
		if (operation.op === "add") next.splice(index, 0, operation.value as Json);
		else if (operation.op === "remove") next.splice(index, 1);
		else if (operation.op === "replace") next[index] = operation.value as Json;
		else next[index] = spliced(childOf(container, key, operation.path), operation);
		return next;
	}
	if (!isObject(container))
		throw new RangeError(`${operation.path} leads into a ${typeof container}`);
	let next = { ...container };
	if (operation.op === "remove") delete next[key];
	else if (operation.op === "splice")
		next[key] = spliced(childOf(container, key, operation.path), operation);
	else next[key] = operation.value as Json;
	return next;
}

/** @returns `text` with a splice applied */
function spliced(text: Json, operation: Operation & { op: "splice" }): string {
	if (typeof text !== "string") throw new RangeError(`${operation.path} is not text`);
	return (
		text.slice(0, operation.offset) +
		operation.insert +
		text.slice(operation.offset + operation.remove)
	);
}

/** @returns The child at `key`, which must exist */
function childOf(value: Json, key: string, path: string): Json {
	let child: Json | undefined = undefined;
	if (Array.isArray(value)) child = value[Number(key)];
	else if (isObject(value)) child = value[key];
	if (child === undefined) throw new RangeError(`${path} leads nowhere`);
	return child;
}

/** @returns A copy of `container` with `key` set to `child` */
function withChild(container: Json, key: string, child: Json): Json {
	if (Array.isArray(container)) {
		let next = [...container];
		next[Number(key)] = child;
		return next;
	}
	return { ...(container as { [key: string]: Json }), [key]: child };
}

/**
 * @returns The patch that undoes `patch`, given the document it applied to; applying both
 * in order leaves the document as it was
 */
export function invert(before: Markdown.Document, patch: Patch): Patch {
	return diff(applyPatch(before, patch), before);
}

/**
 * Rewrites `patch` to apply after `over`, both written against the same document: indices
 * shift past elements `over` added or removed, splices shift past text it spliced, and an
 * operation inside something `over` removed or replaced is dropped. Each operation in either
 * patch is read against the document the ones before it in that patch leave.
 *
 * @param patch - The patch to rewrite
 * @param over - The patch that applies first
 * @returns A patch with the same intent, for the document `over` leaves
 */
export function transform(patch: Patch, over: Patch): Patch {
	let result: Patch = [];
	let current = over;
	for (let operation of patch) {
		let moved: Operation | undefined = operation;
		let carried: Patch = [];
		for (let prior of current) {
			if (!moved) {
				carried.push(prior);
				continue;
			}
			let next = transformOperation(prior, moved, "before");
			if (next) carried.push(next);
			moved = transformOperation(moved, prior);
		}
		if (moved) result.push(moved);
		current = carried;
	}
	return result;
}

/**
 * @param side - Where `operation` lands when it inserts at the very place `prior` did: after
 * it, as the later of two edits, or before it, as the earlier one carried past the later
 * @returns `operation` rewritten to apply after `prior`, or `undefined` when its target is gone
 */
function transformOperation(
	operation: Operation,
	prior: Operation,
	side: "before" | "after" = "after",
): Operation | undefined {
	let segments = segmentsOf(operation.path);
	let priorSegments = segmentsOf(prior.path);
	if (operation.op === "splice" && prior.op === "splice" && operation.path === prior.path) {
		return transformSplice(operation, prior, side);
	}
	let depth = priorSegments.length - 1;
	let isPrefix = priorSegments.slice(0, depth).every((part, index) => segments[index] === part);
	if (!isPrefix || segments.length <= depth) return operation;
	let at = segments[depth] as string;
	let index = Number(at);
	let priorIndex = Number(priorSegments[depth]);
	let inArray = Number.isInteger(index) && Number.isInteger(priorIndex);
	let isTarget = segments.length === depth + 1;
	if (inArray && prior.op === "add") {
		let tied = index === priorIndex && operation.op === "add" && isTarget;
		if (index < priorIndex || (tied && side === "before")) return operation;
		return { ...operation, path: pointerOf(replaced(segments, depth, index + 1)) };
	}
	if (inArray && prior.op === "remove") {
		if (index < priorIndex || (index === priorIndex && operation.op === "add" && isTarget)) {
			return operation;
		}
		if (index === priorIndex) return undefined;
		return { ...operation, path: pointerOf(replaced(segments, depth, index - 1)) };
	}
	if (at !== priorSegments[depth]) return operation;
	if (prior.op === "remove" || (prior.op === "replace" && !isTarget)) return undefined;
	return operation;
}

/** @returns `segments` with the one at `depth` set to `index` */
function replaced(segments: string[], depth: number, index: number): string[] {
	let next = [...segments];
	next[depth] = String(index);
	return next;
}

/**
 * Rewrites a splice to apply after another on the same text. One that starts where the
 * other inserted lands on `side` of it, so text two people type at one place keeps the order
 * the patches were applied in.
 */
function transformSplice(
	operation: Operation & { op: "splice" },
	prior: Operation & { op: "splice" },
	side: "before" | "after",
): Operation | undefined {
	let priorEnd = prior.offset + prior.remove;
	let inserted = prior.insert.length;
	let start = mapOffset(operation.offset, prior.offset, priorEnd, inserted);
	let end = mapOffset(operation.offset + operation.remove, prior.offset, priorEnd, inserted);
	if (operation.remove === 0 && operation.offset === prior.offset) {
		start = side === "after" ? prior.offset + inserted : prior.offset;
		end = start;
	}
	if (end === start && operation.insert === "") return undefined;
	return { ...operation, offset: start, remove: end - start };
}

/** @returns Where `offset` lands after the text from `from` to `to` became `inserted` characters */
function mapOffset(offset: number, from: number, to: number, inserted: number): number {
	if (offset <= from) return offset;
	if (offset >= to) return offset + inserted - (to - from);
	return from + inserted;
}

/**
 * Carries a selection across a patch someone else made: a point keeps its place in its
 * block's text, and a point in a block the patch removed lands on the nearest block left.
 *
 * @param selection - The selection in `before`
 * @param before - The document the patch applied to
 * @param patch - The patch
 * @param after - The document it produced
 */
export function mapSelection(
	selection: Selection,
	before: Markdown.Document,
	patch: Patch,
	after: Markdown.Document,
): Selection {
	return clampSelection(after, {
		anchor: mapPoint(selection.anchor, before, patch, after),
		focus: mapPoint(selection.focus, before, patch, after),
	});
}

/** @returns Where `point` lands after `patch`; its old path when its block is gone, for clamping */
function mapPoint(
	point: Point,
	before: Markdown.Document,
	patch: Patch,
	after: Markdown.Document,
): Point {
	let probe: Patch = [{ op: "remove", path: pointerOfPath(point.path) }];
	let moved = transform(probe, patch)[0];
	if (!moved) return point;
	let path = segmentsOf(moved.path)
		.filter((_, index) => index % 2 === 1)
		.map(Number);
	let old = textblockAt(before, point.path);
	let next = textblockAt(after, path);
	if (!old || !next) return { path, offset: point.offset };
	let a = segmentable(runsOf(old));
	let b = segmentable(runsOf(next));
	let start = 0;
	while (start < a.length && start < b.length && a[start] === b[start]) start++;
	let endA = a.length;
	let endB = b.length;
	while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
		endA--;
		endB--;
	}
	return { path, offset: mapOffset(point.offset, start, endA, endB - start) };
}

/** @returns The JSON Pointer of the node at `path`, such as `/children/2/children/0` */
export function pointerOfPath(path: Path): string {
	return pointerOf(path.flatMap((index) => ["children", index]));
}
