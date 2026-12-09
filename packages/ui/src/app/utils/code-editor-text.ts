/**
 * The text arithmetic a code editor's keys run on: the lines a selection touches, indenting
 * and outdenting them as one replacement, and the offset of a line and column. Pure, so each
 * rule is checked without a field and the field applies the result as a single edit.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The indentation one Tab adds to a line. */
const INDENT = "\t";

/** Most spaces one Shift+Tab takes off a line indented with spaces, matching the tab size. */
const SPACES_PER_INDENT = 4;

/** One edit to a field: replace `from`–`to` with `text`, then select `selectionStart`–`selectionEnd`. */
export interface CodeEdit {
	from: number;
	to: number;
	text: string;
	selectionStart: number;
	selectionEnd: number;
}

/**
 * The span of whole lines a selection touches. A selection ending at the start of a line
 * leaves that line out, so selecting three full lines with the trailing newline indents three.
 *
 * @returns `from` at the first line's start, `to` at the last line's end (before its newline).
 */
export function selectedLines(
	value: string,
	start: number,
	end: number,
): { from: number; to: number } {
	let from = value.lastIndexOf("\n", start - 1) + 1;
	let last = end > start && value[end - 1] === "\n" ? end - 1 : end;
	let newline = value.indexOf("\n", last);
	return { from, to: newline === -1 ? value.length : newline };
}

/**
 * Indents every line the selection touches by one tab, keeping the same text selected. A
 * selection starting at a line's start stays there, so the whole line remains selected.
 *
 * @example indentLines("a\nb", 0, 3) // { from: 0, to: 3, text: "\ta\n\tb", selectionStart: 0, selectionEnd: 5 }
 */
export function indentLines(value: string, start: number, end: number): CodeEdit {
	let { from, to } = selectedLines(value, start, end);
	let lines = value.slice(from, to).split("\n");
	let lastStart = to - lines[lines.length - 1]!.length;
	return {
		from,
		to,
		text: lines.map((line) => INDENT + line).join("\n"),
		selectionStart: start === from ? from : start + INDENT.length,
		selectionEnd: end + INDENT.length * (lines.length - (end < lastStart ? 1 : 0)),
	};
}

/**
 * Takes one level of indentation off every line the selection touches: a leading tab, or up
 * to four leading spaces. Lines without indentation stay as they are.
 *
 * @example outdentLines("\ta\n    b", 0, 7) // text: "a\nb"
 */
export function outdentLines(value: string, start: number, end: number): CodeEdit {
	let { from, to } = selectedLines(value, start, end);
	let lineStart = from;
	let shiftStart = 0;
	let shiftEnd = 0;
	let lines = value
		.slice(from, to)
		.split("\n")
		.map((line) => {
			let removed = indentWidth(line);
			if (start > lineStart) shiftStart += Math.min(removed, start - lineStart);
			if (end > lineStart) shiftEnd += Math.min(removed, end - lineStart);
			lineStart += line.length + 1;
			return line.slice(removed);
		});
	return {
		from,
		to,
		text: lines.join("\n"),
		selectionStart: start - shiftStart,
		selectionEnd: end - shiftEnd,
	};
}

/** Characters of one indentation level at the start of `line`: 1 for a tab, up to 4 spaces. */
function indentWidth(line: string): number {
	if (line.startsWith(INDENT)) return INDENT.length;
	let spaces = 0;
	while (spaces < SPACES_PER_INDENT && line[spaces] === " ") spaces += 1;
	return spaces;
}

/**
 * The offset of a 1-based line and column, clamped into the text: a line past the end lands
 * on the last line, and a column past a line's end lands at that end.
 *
 * @example lineColumnOffset("ab\ncd", 2, 2) // 4
 */
export function lineColumnOffset(value: string, line: number, column = 1): number {
	let lines = value.split("\n");
	let index = Math.min(Math.max(line, 1), lines.length) - 1;
	let offset = 0;
	for (let current = 0; current < index; current += 1) offset += lines[current]!.length + 1;
	return offset + Math.min(Math.max(column, 1) - 1, lines[index]!.length);
}

/**
 * Reads a go-to-line target written as `line` or `line:column`, both 1-based.
 *
 * @returns The line and column, or `null` when the text names no positive line.
 * @example parseLinePosition("12:4") // { line: 12, column: 4 }
 */
export function parseLinePosition(text: string): { line: number; column: number } | null {
	let match = /^\s*(\d+)(?::(\d+))?\s*$/.exec(text);
	if (!match) return null;
	let line = Number(match[1]);
	if (line < 1) return null;
	return { line, column: match[2] ? Math.max(Number(match[2]), 1) : 1 };
}

/** Lines the text draws: one more than its newlines, so an empty text still has line 1. */
export function countLines(value: string): number {
	let lines = 1;
	for (let index = value.indexOf("\n"); index !== -1; index = value.indexOf("\n", index + 1)) {
		lines += 1;
	}
	return lines;
}
