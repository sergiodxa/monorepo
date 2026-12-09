/**
 * The formatting functions: marks over a range, links, block types, lists, quotes and
 * task boxes. Each keeps the selection on the same text, since none of them adds or
 * removes characters, and ends in the same normalization pass as typing does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Markdown } from "@sdxc/markdown";

import type { Mark, MarkType, Run } from "./runs.js";
import type { EditorState } from "./state.js";
import type { Path, Textblock } from "./tree.js";

import { lift, toParagraph } from "./edit.js";
import {
	codeContent,
	findMark,
	mapMarks,
	marksAt,
	plainText,
	runLength,
	runsLength,
	runsOf,
	sameMark,
	sliceRuns,
	sortMarks,
	withRuns,
} from "./runs.js";
import {
	isCollapsed,
	ordered,
	pointAtTextblock,
	runsAt,
	settle,
	textblockAt,
	textblockIndex,
} from "./state.js";
import { NO_POSITION, nodeAt, replaceAt, samePath, textblocks } from "./tree.js";

/** One textblock a selection covers, and the offsets it covers in it. */
interface Segment {
	path: Path;
	block: Textblock;
	from: number;
	to: number;
}

/** @returns Each textblock the selection touches, in document order, with the part it covers */
function segments(state: EditorState): Segment[] {
	let [from, to] = ordered(state.selection);
	let all = textblocks(state.document);
	let first = all.findIndex((leaf) => samePath(leaf.path, from.path));
	let last = all.findIndex((leaf) => samePath(leaf.path, to.path));
	return all.slice(first, last + 1).map((leaf, index, covered) => {
		let block = leaf.node as Textblock;
		return {
			path: leaf.path,
			block,
			from: index === 0 ? from.offset : 0,
			to: index === covered.length - 1 ? to.offset : runsLength(runsOf(block)),
		};
	});
}

/** The marks inline code can carry beside itself, since it holds only text. */
function canTake(run: Run, type: MarkType): boolean {
	if (type === "code") return run.kind === "text";
	return true;
}

/**
 * Turns a mark on across the selection, or off when every character in it already has it.
 * On a caret it decides the marks the next typed text takes instead. Code blocks are skipped.
 *
 * @example toggleMark(state, "strong")
 */
export function toggleMark(state: EditorState, type: Exclude<MarkType, "link">): EditorState {
	if (isCollapsed(state.selection)) {
		let point = state.selection.focus;
		let current = state.marks ?? marksAt(runsAt(state.document, point.path), point.offset);
		let marks = findMark(current, type)
			? current.filter((mark) => mark.type !== type)
			: sortMarks([...current, { type }]);
		return { ...state, marks };
	}
	let covered = segments(state).filter((segment) => segment.block.type !== "code");
	let runs = covered.flatMap((segment) =>
		sliceRuns(runsOf(segment.block), segment.from, segment.to).filter((run) => canTake(run, type)),
	);
	let active = runs.length > 0 && runs.every((run) => findMark(run.marks, type));
	return applyMarks(state, covered, (marks, run) => {
		if (active) return marks.filter((mark) => mark.type !== type);
		return canTake(run, type) ? [...marks, { type }] : marks;
	});
}

/** Rewrites the marks of every covered segment and keeps the selection where it was. */
function applyMarks(
	state: EditorState,
	covered: Segment[],
	transform: (marks: Mark[], run: Run) => Mark[],
): EditorState {
	let document = state.document;
	for (let segment of covered) {
		let runs = mapMarks(runsOf(segment.block), segment.from, segment.to, transform);
		document = replaceAt(document, segment.path, [withRuns(segment.block, runs)]);
	}
	return settle(document, state.selection);
}

/**
 * @returns Whether every character the selection covers has `type`, or on a caret whether
 * the next typed text would; a toolbar draws its pressed state from this
 */
export function hasMark(state: EditorState, type: MarkType): boolean {
	if (isCollapsed(state.selection)) {
		let point = state.selection.focus;
		let marks = state.marks ?? marksAt(runsAt(state.document, point.path), point.offset);
		return findMark(marks, type) !== undefined;
	}
	let runs = segments(state).flatMap((segment) =>
		sliceRuns(runsOf(segment.block), segment.from, segment.to),
	);
	return runs.length > 0 && runs.every((run) => findMark(run.marks, type));
}

/**
 * Links the selection to `href`, replacing any link it had, or unlinks it when `href` is
 * `null`. On a caret it acts on the whole link around the caret, and with no link there
 * it inserts `href` as linked text.
 *
 * @example setLink(state, "https://example.com")
 */
export function setLink(state: EditorState, href: string | null): EditorState {
	if (isCollapsed(state.selection)) {
		let point = state.selection.focus;
		let block = textblockAt(state.document, point.path) as Textblock;
		let extent = linkExtent(runsOf(block), point.offset);
		if (!extent) {
			if (href === null || block.type === "code") return state;
			let marks = state.marks ?? marksAt(runsOf(block), point.offset);
			let runs = runsOf(block);
			let inserted: Run = {
				kind: "text",
				text: href,
				marks: sortMarks([...marks.filter((mark) => mark.type !== "link"), { type: "link", href }]),
			};
			let next = withRuns(block, [
				...sliceRuns(runs, 0, point.offset),
				inserted,
				...sliceRuns(runs, point.offset),
			]);
			let offset = point.offset + href.length;
			return settle(replaceAt(state.document, point.path, [next]), {
				anchor: { path: point.path, offset },
				focus: { path: point.path, offset },
			});
		}
		let segment = { path: point.path, block, from: extent[0], to: extent[1] };
		return applyMarks(state, [segment], (marks) => relink(marks, href));
	}
	let covered = segments(state).filter((segment) => segment.block.type !== "code");
	return applyMarks(state, covered, (marks) => relink(marks, href));
}

/** @returns `marks` with its link replaced by one to `href`, or dropped */
function relink(marks: Mark[], href: string | null): Mark[] {
	let rest = marks.filter((mark) => mark.type !== "link");
	return href === null ? rest : [...rest, { type: "link", href }];
}

/** @returns The link a caret position touches, as the offsets it spans */
export function linkExtent(runs: Run[], offset: number): [number, number] | undefined {
	let spans: Array<{ start: number; end: number; link: Mark | undefined }> = [];
	let position = 0;
	for (let run of runs) {
		let length = runLength(run);
		spans.push({ start: position, end: position + length, link: findMark(run.marks, "link") });
		position += length;
	}
	let hit = spans.findIndex((span) => span.link && span.start <= offset && offset <= span.end);
	let found = spans[hit];
	if (!found?.link) return undefined;
	let link = found.link;
	let first = hit;
	let last = hit;
	while (first > 0 && spans[first - 1]?.link && sameMark(spans[first - 1]?.link as Mark, link)) {
		first--;
	}
	while (spans[last + 1]?.link && sameMark(spans[last + 1]?.link as Mark, link)) last++;
	return [spans[first]?.start as number, spans[last]?.end as number];
}

/** The block types a textblock can be switched between. */
export type BlockType =
	| { type: "paragraph" }
	| { type: "heading"; level: Markdown.Heading["level"] }
	| { type: "code"; language?: string };

/**
 * Turns every textblock the selection touches into `kind`. Code keeps only text, so marks
 * and atoms are dropped going in, and its lines become hard breaks coming out.
 *
 * @example setBlockType(state, { type: "heading", level: 2 })
 */
export function setBlockType(state: EditorState, kind: BlockType): EditorState {
	let document = state.document;
	for (let segment of segments(state)) {
		document = replaceAt(document, segment.path, [convert(segment.block, kind)]);
	}
	return settle(document, state.selection);
}

/** One textblock as `kind`, with the same attributes and as much of its content as fits. */
function convert(block: Textblock, kind: BlockType): Textblock {
	let paragraph = toParagraph(block);
	if (kind.type === "paragraph") return paragraph;
	if (kind.type === "heading") {
		return {
			type: "heading",
			level: kind.level,
			attributes: block.attributes,
			children: paragraph.children,
			position: NO_POSITION,
		};
	}
	let code: Markdown.Code = {
		type: "code",
		content: codeContent(plainText(runsOf(block))),
		attributes: block.attributes,
		position: NO_POSITION,
	};
	let language = kind.language ?? (block.type === "code" ? block.language : undefined);
	if (language) code.language = language;
	return code;
}

/** @returns The block type of the textblock the selection's focus is in, for a toolbar's state */
export function blockTypeAt(state: EditorState): BlockType {
	let block = textblockAt(state.document, state.selection.focus.path) as Textblock;
	if (block.type === "heading") return { type: "heading", level: block.level };
	if (block.type === "code")
		return block.language ? { type: "code", language: block.language } : { type: "code" };
	return { type: "paragraph" };
}

/** The lists a selection can be turned into. */
export type ListKind = "bullet" | "ordered" | "task";

/** @returns The kind of list the textblock at `path` opens an item of, if it does */
export function listKindAt(document: Markdown.Document, path: Path): ListKind | undefined {
	if (path.length < 3 || path.at(-1) !== 0) return undefined;
	let item = nodeAt(document, path.slice(0, -1));
	let list = nodeAt(document, path.slice(0, -2));
	if (item?.type !== "listItem" || list?.type !== "list") return undefined;
	if (list.ordered) return "ordered";
	return item.checked === undefined ? "bullet" : "task";
}

/**
 * Turns the selected blocks into a list of `kind`, converting a list of another kind in
 * place, or lifts them out when they are all items of that kind already.
 *
 * @example toggleList(state, "task")
 */
export function toggleList(state: EditorState, kind: ListKind): EditorState {
	let covered = segments(state);
	let indexes = covered.map((segment) => textblockIndex(state.document, segment.path));
	let inside = covered.every((segment) => listKindAt(state.document, segment.path) === kind);
	let document = state.document;
	for (let index of [...indexes].reverse()) {
		let path = pointAtTextblock(document, index).path;
		let current = listKindAt(document, path);
		if (inside) {
			document = lift(document, path);
		} else if (current) {
			let listPath = path.slice(0, -2);
			document = replaceAt(document, listPath, [
				asKind(nodeAt(document, listPath) as Markdown.List, kind),
			]);
		} else {
			document = replaceAt(document, path, [wrapInList(nodeAt(document, path) as Textblock, kind)]);
		}
	}
	return settle(document, carried(state, document));
}

/**
 * @returns The selection of `state` moved into `document`, which has the same textblocks in
 * the same order under a different structure
 */
function carried(state: EditorState, document: Markdown.Document): EditorState["selection"] {
	let move = (point: EditorState["selection"]["anchor"]) =>
		pointAtTextblock(document, textblockIndex(state.document, point.path), point.offset);
	return { anchor: move(state.selection.anchor), focus: move(state.selection.focus) };
}

/** @returns `list` as `kind`, every item converted, task boxes kept where they were already drawn */
function asKind(list: Markdown.List, kind: ListKind): Markdown.List {
	let next: Markdown.List = {
		...list,
		ordered: kind === "ordered",
		children: list.children.map((item) => {
			let { checked, ...rest } = item;
			return kind === "task" ? { ...rest, checked: checked ?? false } : rest;
		}),
	};
	if (kind === "ordered") next.start = list.start ?? 1;
	else delete next.start;
	return next;
}

/** @returns A one-item list of `kind` holding `block` */
function wrapInList(block: Textblock, kind: ListKind): Markdown.List {
	let item: Markdown.ListItem = {
		type: "listItem",
		attributes: {},
		children: [block],
		position: NO_POSITION,
	};
	if (kind === "task") item.checked = false;
	let list: Markdown.List = {
		type: "list",
		ordered: kind === "ordered",
		tight: true,
		attributes: {},
		children: [item],
		position: NO_POSITION,
	};
	if (kind === "ordered") list.start = 1;
	return list;
}

/**
 * Wraps the top-level blocks the selection touches in one quote, or unwraps them when they
 * are all quotes already.
 */
export function toggleBlockquote(state: EditorState): EditorState {
	return wrapBlocks(state, (covered) =>
		covered.every((block) => block.type === "blockquote")
			? covered.flatMap((block) => (block as Markdown.Blockquote).children)
			: [{ type: "blockquote", attributes: {}, children: covered, position: NO_POSITION }],
	);
}

/**
 * Replaces the top-level blocks the selection touches with what `wrap` makes of them, keeping
 * the selection on the same text, as wrapping them in a quote, a callout or columns does.
 *
 * @example wrapBlocks(state, (blocks) => [{ type: "alert", kind: "tip", attributes: {}, children: blocks, position }])
 */
export function wrapBlocks(
	state: EditorState,
	wrap: (blocks: Markdown.Block[]) => Markdown.Block[],
): EditorState {
	let [from, to] = ordered(state.selection);
	let first = from.path[0] as number;
	let last = to.path[0] as number;
	let children = state.document.children;
	let document: Markdown.Document = {
		...state.document,
		children: [
			...children.slice(0, first),
			...wrap(children.slice(first, last + 1)),
			...children.slice(last + 1),
		],
	};
	return settle(document, carried(state, document));
}

/** Ticks or unticks the task list item at `path`; an item without a box is left as it is. */
export function toggleChecked(state: EditorState, path: Path): EditorState {
	let item = nodeAt(state.document, path);
	if (item?.type !== "listItem" || item.checked === undefined) return state;
	return settle(
		replaceAt(state.document, path, [{ ...item, checked: !item.checked }]),
		state.selection,
	);
}
