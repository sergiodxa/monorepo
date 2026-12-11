/**
 * Typing rules: Markdown typed into the editor becomes what it writes, so `## ` opens a
 * heading and `**bold**` turns bold. Each rule is a pattern over the text before the caret
 * and a pure function over the state, so rules test as data like every other edit.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Markdown } from "@sdxc/markdown";

import type { MarkType, Run } from "./runs.js";
import type { EditorState, Point } from "./state.js";
import type { Textblock } from "./tree.js";

import { deleteSelection, insertInline, insertText, segmentable } from "./edit.js";
import {
	listKindAt,
	setBlockType,
	toggleBlockquote,
	toggleChecked,
	toggleList,
	toggleMark,
} from "./format.js";
import { findMark, runsOf, sliceRuns } from "./runs.js";
import { isCollapsed, runsAt, settle, textblockAt } from "./state.js";
import { NO_POSITION, emptyParagraph, nodeAt, replaceAt } from "./tree.js";

/** What a rule sees when its pattern matches the text before the caret. */
export interface InputRuleMatch {
	/** The state right after the typed character. */
	state: EditorState;
	/** The regular expression match over the textblock's text up to the caret. */
	match: RegExpExecArray;
	/** Where the match starts, in the same textblock as the caret. */
	from: Point;
	/** The caret, where the match ends. */
	to: Point;
}

/**
 * Turns typed text into a node. `pattern` is tested against the textblock's text up to the
 * caret after each typed character; `apply` returns the next state, or `undefined` to leave
 * the text as typed. The editor records the result as its own undo step.
 */
export interface InputRule {
	pattern: RegExp;
	/** Whether the rule also runs inside code blocks, where Markdown is literal text. */
	inCode?: boolean;
	apply(match: InputRuleMatch): EditorState | undefined;
}

/**
 * Runs the first rule whose pattern matches the text before a collapsed caret.
 *
 * @returns The state the rule produced, or `undefined` when none applied
 */
export function applyInputRules(state: EditorState, rules: InputRule[]): EditorState | undefined {
	if (!isCollapsed(state.selection)) return undefined;
	let to = state.selection.focus;
	let block = textblockAt(state.document, to.path);
	if (!block) return undefined;
	let text = segmentable(runsOf(block)).slice(0, to.offset);
	for (let rule of rules) {
		if (block.type === "code" && !rule.inCode) continue;
		let match = rule.pattern.exec(text);
		if (!match) continue;
		let from = { path: to.path, offset: match.index };
		let next = rule.apply({ state, match, from, to });
		if (next) return next;
	}
	return undefined;
}

/** @returns `state` with the text between two points of one textblock removed and the caret there */
export function deleteBetween(state: EditorState, from: Point, to: Point): EditorState {
	return deleteSelection({ ...state, selection: { anchor: from, focus: to } });
}

/**
 * A rule for a prefix typed at the start of a paragraph, such as `> `: the prefix is
 * removed and `transform` runs with the caret at the start of what is left.
 */
export function blockRule(
	pattern: RegExp,
	transform: (state: EditorState, match: RegExpExecArray) => EditorState | undefined,
): InputRule {
	return {
		pattern,
		apply({ state, match, from, to }) {
			let block = textblockAt(state.document, to.path);
			if (block?.type !== "paragraph" || from.offset !== 0) return undefined;
			return transform(deleteBetween(state, from, to), match);
		},
	};
}

/**
 * A rule for text wrapped in a delimiter, such as `**bold**`: both delimiters are removed,
 * the text between takes the mark, and typing continues without it.
 */
export function markRule(pattern: RegExp, type: Exclude<MarkType, "link">): InputRule {
	return {
		pattern,
		apply({ state, match, to }) {
			let [whole, open, content, close] = match as unknown as [string, string, string, string];
			if (content === undefined || open === undefined || close === undefined) return undefined;
			let start = to.offset - whole.length;
			let path = to.path;
			let next = deleteBetween(state, { path, offset: to.offset - close.length }, to);
			next = deleteBetween(next, { path, offset: start }, { path, offset: start + open.length });
			let end = start + content.length;
			next = toggleMark(
				{ ...next, selection: { anchor: { path, offset: start }, focus: { path, offset: end } } },
				type,
			);
			return {
				...next,
				selection: { anchor: { path, offset: end }, focus: { path, offset: end } },
				marks: [],
			};
		},
	};
}

/**
 * A rule for a completed shortcode such as `:party:`: `lookup` names what it stands for, a
 * glyph written as text or an inline node such as a sprite emoji tag, and an unknown name
 * stays as typed. It leaves code alone, an inline code span still open included.
 *
 * @example shortcodeRule((name) => (name === "party" ? "🎉" : undefined))
 */
export function shortcodeRule(
	lookup: (name: string) => string | Markdown.Inline | undefined,
): InputRule {
	return {
		pattern: /(?<![\w:]):([\w+-]+):$/,
		apply({ state, match, from, to }) {
			let runs = runsOf(textblockAt(state.document, to.path) as Textblock);
			if (sliceRuns(runs, from.offset, to.offset).some((run) => findMark(run.marks, "code"))) {
				return undefined;
			}
			if (openCodeSpan(sliceRuns(runs, 0, from.offset))) return undefined;
			let found = lookup(match[1] as string);
			if (found === undefined) return undefined;
			let cleared = deleteBetween(state, from, to);
			return typeof found === "string" ? insertText(cleared, found) : insertInline(cleared, found);
		},
	};
}

/** @returns Whether unmarked text before the caret opens a code span its closing backtick has not ended yet */
function openCodeSpan(runs: Run[]): boolean {
	let text = runs
		.map((run) => (run.kind === "text" && !findMark(run.marks, "code") ? run.text : ""))
		.join("");
	return (text.match(/`/g)?.length ?? 0) % 2 === 1;
}

/** Puts a divider at the caret's block, leaving the caret in an empty paragraph below it. */
export function insertThematicBreak(state: EditorState): EditorState {
	return insertBlock(state, { type: "thematicBreak", attributes: {}, position: NO_POSITION });
}

/**
 * Puts `block` in place of the caret's block when that one is empty, or after it, with the
 * caret in a new empty paragraph below, as a divider or an embed is inserted.
 */
export function insertBlock(state: EditorState, block: Markdown.Block): EditorState {
	let path = state.selection.focus.path;
	let current = nodeAt(state.document, path) as Markdown.Block;
	let empty = runsAt(state.document, path).length === 0;
	let document = replaceAt(
		state.document,
		path,
		empty ? [block, emptyParagraph()] : [current, block, emptyParagraph()],
	);
	let index = (path.at(-1) as number) + (empty ? 1 : 2);
	let after = [...path.slice(0, -1), index];
	return settle(document, {
		anchor: { path: after, offset: 0 },
		focus: { path: after, offset: 0 },
	});
}

/** @returns A list toggle that leaves a paragraph already in a list of that kind alone */
function listOf(kind: "bullet" | "ordered" | "task") {
	return (state: EditorState): EditorState | undefined => {
		let path = state.selection.focus.path;
		if (listKindAt(state.document, path) === kind) return undefined;
		return toggleList(state, kind);
	};
}

/**
 * The Markdown shortcuts: `#` to `######`, `-`, `*` or `+`, `1.`, `[ ]`, `>` and a fence with
 * a space after it start a heading, list, task list, quote or code block; `---` draws a rule;
 * and closing `**`, `*`, `_`, `~~` or a backtick formats the text it wraps.
 */
export function markdownRules(): InputRule[] {
	return [
		blockRule(/^(#{1,6}) $/, (state, match) =>
			setBlockType(state, {
				type: "heading",
				level: (match[1] as string).length as Markdown.Heading["level"],
			}),
		),
		blockRule(/^\[( |x|X)?\] $/, (state, match) => {
			let next = listOf("task")(state);
			if (!next || !/x/i.test(match[1] ?? "")) return next;
			return toggleChecked(next, next.selection.focus.path.slice(0, -1));
		}),
		blockRule(/^[-*+] $/, listOf("bullet")),
		blockRule(/^\d+[.)] $/, listOf("ordered")),
		blockRule(/^> $/, (state) => toggleBlockquote(state)),
		blockRule(/^```([\w+-]*) $/, (state, match) =>
			setBlockType(state, { type: "code", language: match[1] || undefined }),
		),
		blockRule(/^---$/, insertThematicBreak),
		markRule(/(?<![*\w])(\*\*)([^*\s](?:[^*]*[^*\s])?)(\*\*)$/, "strong"),
		markRule(/(?<![_\w])(__)([^_\s](?:[^_]*[^_\s])?)(__)$/, "strong"),
		markRule(/(?<![*\w])(\*)([^*\s](?:[^*]*[^*\s])?)(\*)$/, "emphasis"),
		markRule(/(?<![_\w])(_)([^_\s](?:[^_]*[^_\s])?)(_)$/, "emphasis"),
		markRule(/(?<!~)(~~)([^~\s](?:[^~]*[^~\s])?)(~~)$/, "strikethrough"),
		markRule(/(?<!`)(`)([^`]+)(`)$/, "code"),
	];
}
