/**
 * Inline content as a flat list of runs, each a stretch of text or one atom carrying the
 * marks around it. Editing slices and joins runs by character offset, and the tree is
 * rebuilt from them with marks nested in one fixed order, which is the normal form.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Markdown } from "@sdxc/markdown";

import type { Textblock } from "./tree.js";

import { NO_POSITION } from "./tree.js";

/** A formatting span. A link is one too, so it splits and joins like bold does. */
export type Mark =
	| { type: "strong" }
	| { type: "emphasis" }
	| { type: "strikethrough" }
	| { type: "code" }
	| { type: "link"; href: string; title?: string; attributes?: Markdown.Attributes };

/** What a mark is called, which is how a command names the one it toggles. */
export type MarkType = Mark["type"];

/**
 * A stretch of text with the same marks, or one inline node the caret steps over whole,
 * such as an image, a hard break or an inline tag. An atom counts as one character.
 */
export type Run =
	| { kind: "text"; text: string; marks: Mark[] }
	| { kind: "atom"; node: Markdown.Inline; marks: Mark[] };

/**
 * Outermost first. `code` is last because inline code holds only text, so it can only
 * be the innermost mark.
 */
const MARK_ORDER: readonly MarkType[] = ["link", "strong", "emphasis", "strikethrough", "code"];

/** The marks Markdown writes as delimiters, which cannot open or close on whitespace. */
const DELIMITED: ReadonlySet<MarkType> = new Set<MarkType>(["strong", "emphasis", "strikethrough"]);

/** @returns `marks` sorted into {@link MARK_ORDER}, one per type */
export function sortMarks(marks: Mark[]): Mark[] {
	let byType = new Map<MarkType, Mark>();
	for (let mark of marks) byType.set(mark.type, mark);
	return MARK_ORDER.flatMap((type) => {
		let mark = byType.get(type);
		return mark ? [mark] : [];
	});
}

/** @returns Whether two marks format text the same way, a link's target included */
export function sameMark(a: Mark, b: Mark): boolean {
	if (a.type !== b.type) return false;
	if (a.type === "link" && b.type === "link") {
		return (
			a.href === b.href &&
			a.title === b.title &&
			JSON.stringify(a.attributes ?? {}) === JSON.stringify(b.attributes ?? {})
		);
	}
	return true;
}

/** @returns Whether two mark lists format text the same way */
export function sameMarks(a: Mark[], b: Mark[]): boolean {
	return a.length === b.length && a.every((mark, index) => sameMark(mark, b[index] as Mark));
}

/** @returns The mark of `type` among `marks`, if there is one */
export function findMark(marks: Mark[], type: MarkType): Mark | undefined {
	return marks.find((mark) => mark.type === type);
}

/** @returns The characters a run occupies */
export function runLength(run: Run): number {
	return run.kind === "text" ? run.text.length : 1;
}

/** @returns The characters `runs` occupy, an atom counting as one */
export function runsLength(runs: Run[]): number {
	let length = 0;
	for (let run of runs) length += runLength(run);
	return length;
}

/** Reads inline nodes into runs, carrying every mark an ancestor applied. */
export function toRuns(inlines: Markdown.Inline[], marks: Mark[] = []): Run[] {
	let runs: Run[] = [];
	for (let node of inlines) {
		switch (node.type) {
			case "text":
				runs.push({ kind: "text", text: node.value, marks });
				break;
			case "softBreak":
				runs.push({ kind: "text", text: " ", marks });
				break;
			case "crossReference":
				runs.push({ kind: "text", text: node.written, marks });
				break;
			case "inlineCode":
				runs.push({
					kind: "text",
					text: node.value,
					marks: sortMarks([...marks, { type: "code" }]),
				});
				break;
			case "strong":
			case "emphasis":
			case "strikethrough":
				runs.push(...toRuns(node.children, sortMarks([...marks, { type: node.type }])));
				break;
			case "link":
				runs.push(...toRuns(node.children, sortMarks([...marks, linkMark(node)])));
				break;
			default:
				runs.push({ kind: "atom", node, marks });
		}
	}
	return runs;
}

/** The mark a link node applies to its children. */
function linkMark(node: Markdown.Link): Mark {
	let mark: Mark = { type: "link", href: node.href };
	if (node.title !== undefined) mark.title = node.title;
	if (node.attributes && Object.keys(node.attributes).length > 0) {
		mark.attributes = node.attributes;
	}
	return mark;
}

/**
 * @returns The runs a textblock holds. A code block's content is one unmarked run, without
 * the newline that ends every stored code block, so the caret has no empty last line.
 */
export function runsOf(block: Textblock): Run[] {
	if (block.type === "code") {
		let text = block.content.replace(/\n$/, "");
		return text ? [{ kind: "text", text, marks: [] }] : [];
	}
	return toRuns(block.children);
}

/**
 * @returns `block` holding `runs`; a code block keeps only their text, with a hard break
 * written as a newline and the closing newline put back
 */
export function withRuns(block: Textblock, runs: Run[]): Textblock {
	if (block.type === "code") return { ...block, content: codeContent(plainText(runs)) };
	return { ...block, children: fromRuns(runs) };
}

/** @returns Edited code text as a code block stores it, ending in one newline */
export function codeContent(text: string): string {
	return text === "" ? "" : `${text}\n`;
}

/** @returns The text `runs` spell, a hard break as a newline and any other atom as nothing */
export function plainText(runs: Run[]): string {
	return runs
		.map((run) => {
			if (run.kind === "text") return run.text;
			return run.node.type === "hardBreak" ? "\n" : "";
		})
		.join("");
}

/** @returns Runs for `text`, each newline a hard break, so code turned into prose keeps its lines */
export function runsFromPlainText(text: string, marks: Mark[] = []): Run[] {
	let runs: Run[] = [];
	for (let [index, line] of text.split("\n").entries()) {
		if (index > 0) {
			runs.push({ kind: "atom", node: { type: "hardBreak", position: NO_POSITION }, marks });
		}
		if (line) runs.push({ kind: "text", text: line, marks });
	}
	return runs;
}

/** @returns The runs between two character offsets, splitting a text run that straddles either */
export function sliceRuns(runs: Run[], from: number, to: number = Number.POSITIVE_INFINITY): Run[] {
	let sliced: Run[] = [];
	let offset = 0;
	for (let run of runs) {
		let length = runLength(run);
		let start = Math.max(from - offset, 0);
		let end = Math.min(to - offset, length);
		if (start < end) {
			sliced.push(run.kind === "text" ? { ...run, text: run.text.slice(start, end) } : run);
		}
		offset += length;
	}
	return sliced;
}

/**
 * @returns The marks text typed at `offset` takes: those of the character before it, or of
 * the one after at the start of a block. Typing at a link's or code span's edge leaves it.
 */
export function marksAt(runs: Run[], offset: number): Mark[] {
	let before = sliceRuns(runs, offset - 1, offset)[0];
	if (before) {
		let after = sliceRuns(runs, offset, offset + 1)[0];
		return before.marks.filter(
			(mark) =>
				(mark.type !== "link" && mark.type !== "code") ||
				(after !== undefined && after.marks.some((other) => sameMark(other, mark))),
		);
	}
	let first = sliceRuns(runs, 0, 1)[0];
	return first ? first.marks.filter((mark) => mark.type !== "link" && mark.type !== "code") : [];
}

/** @returns `runs` with `transform` applied to the marks of every run between two offsets */
export function mapMarks(
	runs: Run[],
	from: number,
	to: number,
	transform: (marks: Mark[], run: Run) => Mark[],
): Run[] {
	let before = sliceRuns(runs, 0, from);
	let middle = sliceRuns(runs, from, to).map((run) => ({
		...run,
		marks: sortMarks(transform(run.marks, run)),
	}));
	let after = sliceRuns(runs, to);
	return [...before, ...middle, ...after];
}

/**
 * Puts runs into normal form: empty text dropped, neighbours with the same marks joined,
 * and whitespace at the edge of a bold, italic or struck span moved outside it, since
 * Markdown cannot write a delimiter beside whitespace.
 */
export function normalizeRuns(runs: Run[]): Run[] {
	let shifted = runs;
	for (let type of DELIMITED) shifted = shiftWhitespace(shifted, type);
	let joined: Run[] = [];
	for (let run of shifted) {
		if (run.kind === "text" && run.text === "") continue;
		let previous = joined.at(-1);
		if (previous?.kind === "text" && run.kind === "text" && sameMarks(previous.marks, run.marks)) {
			joined[joined.length - 1] = { ...previous, text: previous.text + run.text };
		} else {
			joined.push(run);
		}
	}
	return joined;
}

/** Strips `type` from the whitespace that opens or closes each span it covers. */
function shiftWhitespace(runs: Run[], type: MarkType): Run[] {
	let result: Run[] = [];
	let index = 0;
	while (index < runs.length) {
		let run = runs[index] as Run;
		if (!findMark(run.marks, type)) {
			result.push(run);
			index++;
			continue;
		}
		let span: Run[] = [];
		while (index < runs.length && findMark((runs[index] as Run).marks, type)) {
			span.push(runs[index] as Run);
			index++;
		}
		result.push(...trimSpan(span, type));
	}
	return result;
}

/** @returns A span with its leading and trailing whitespace moved out of `type` */
function trimSpan(span: Run[], type: MarkType): Run[] {
	let text = span.map((run) => (run.kind === "text" ? run.text : "\u0000")).join("");
	let leading = text.length - text.trimStart().length;
	let trailing = text.length - text.trimEnd().length;
	let length = runsLength(span);
	if (leading + trailing >= length) {
		return span.map((run) => ({ ...run, marks: run.marks.filter((mark) => mark.type !== type) }));
	}
	let without = (marks: Mark[]) => marks.filter((mark) => mark.type !== type);
	return [
		...mapMarks(sliceRuns(span, 0, leading), 0, leading, without),
		...sliceRuns(span, leading, length - trailing),
		...mapMarks(sliceRuns(span, length - trailing), 0, trailing, without),
	];
}

/**
 * Rebuilds inline nodes from runs. The mark spanning the most neighbouring runs wraps them
 * once, outermost, so `*a **b** c*` stays one emphasis; equal spans nest in {@link MARK_ORDER}.
 */
export function fromRuns(runs: Run[]): Markdown.Inline[] {
	return build(normalizeRuns(runs));
}

/**
 * Wraps each stretch of runs in the mark that reaches furthest from its first run, then
 * builds what is inside without that mark, so two bold words side by side become one `strong`.
 */
function build(runs: Run[]): Markdown.Inline[] {
	let nodes: Markdown.Inline[] = [];
	let index = 0;
	while (index < runs.length) {
		let first = runs[index] as Run;
		let outer: Mark | undefined;
		let end = index + 1;
		for (let mark of sortMarks(first.marks)) {
			if (mark.type === "code") continue;
			let reach = spanOf(runs, index, mark);
			if (outer === undefined || reach > end) {
				outer = mark;
				end = reach;
			}
		}
		if (outer === undefined) {
			nodes.push(leafOf(first));
			index++;
			continue;
		}
		let wrapped = outer;
		let inner = runs
			.slice(index, end)
			.map((run) => ({ ...run, marks: run.marks.filter((mark) => !sameMark(mark, wrapped)) }));
		nodes.push(wrap(wrapped, build(inner)));
		index = end;
	}
	return nodes;
}

/** @returns The index after the last run, from `start` on, that carries `mark` */
function spanOf(runs: Run[], start: number, mark: Mark): number {
	let end = start;
	while (end < runs.length) {
		let current = findMark((runs[end] as Run).marks, mark.type);
		if (current === undefined || !sameMark(current, mark)) break;
		end++;
	}
	return end;
}

/** The node one run becomes once every outer mark has wrapped it. */
function leafOf(run: Run): Markdown.Inline {
	if (run.kind === "atom") return run.node;
	if (findMark(run.marks, "code")) {
		return { type: "inlineCode", value: run.text, position: NO_POSITION };
	}
	return { type: "text", value: run.text, position: NO_POSITION };
}

/** The node a mark draws around `children`. */
function wrap(mark: Mark, children: Markdown.Inline[]): Markdown.Inline {
	if (mark.type === "link") {
		let link: Markdown.Link = {
			type: "link",
			href: mark.href,
			children,
			position: NO_POSITION,
		};
		if (mark.title !== undefined) link.title = mark.title;
		if (mark.attributes) link.attributes = mark.attributes;
		return link;
	}
	if (mark.type === "code") throw new TypeError("Inline code holds text, never other nodes");
	return { type: mark.type, children, position: NO_POSITION };
}
