/**
 * Every case the diff benchmarks time: line diffs of long files, word ranges of edited lines,
 * and a large git patch read and written, against diff and diff-match-patch.
 * `bun run bench --only diff` reads this list, so the README times exactly these calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { BenchCase, Suite } from "@sdxc/bench";
import type { StructuredPatch } from "diff";

import { defineCase } from "@sdxc/bench";
import { diffWordsWithSpace, formatPatch, parsePatch as jsParsePatch, structuredPatch } from "diff";
import DiffMatchPatch from "diff-match-patch";

import type { PatchEntry } from "../src/index.js";

import {
	edited,
	file,
	minified,
	moved,
	multiFilePatch,
	random,
	sourceLines,
} from "../src/fixtures/inputs.js";
import { diffLines, diffWords, parseHunks, parsePatch, stringifyPatch } from "../src/index.js";

/** How many edited line pairs the word-diff case marks per call, as a diff of a large change does. */
const WORD_PAIRS = 1_000;

/** Lines changed in one place, the shape of an ordinary edit. */
function aFewEdits(): [string, string] {
	let lines = sourceLines(10_000, 1);
	return [file(lines), file(lines.map((l, i) => (i % 2000 === 7 ? `${l}!` : l)))];
}

/** diff-match-patch's line mode: every line becomes one character, diffed, then mapped back. */
function dmpLines([before, after]: [string, string]): unknown {
	let dmp = new DiffMatchPatch();
	let { chars1, chars2, lineArray } = dmp.diff_linesToChars_(before, after);
	let diffs = dmp.diff_main(chars1, chars2, false);
	dmp.diff_charsToLines_(diffs, lineArray);
	return diffs;
}

/** A line diff of two texts into hunks with three lines of context, in every library. */
function lineCase(name: string, input: () => [string, string]): BenchCase {
	return defineCase({
		name,
		input,
		libraries: [
			{
				name: "@sdxc/diff",
				run: ([before, after]) => diffLines(before, after, { words: false }),
			},
			{
				name: "diff",
				package: "diff",
				run: ([before, after]) => structuredPatch("a", "b", before, after, "", "", { context: 3 }),
			},
			{ name: "diff-match-patch", package: "diff-match-patch", run: dmpLines },
		],
	});
}

/** Pairs of source lines that differ in one identifier, as the paired lines of a hunk do. */
function wordPairs(): [string, string][] {
	let next = random(7);
	let pairs: [string, string][] = [];
	for (let line of sourceLines(WORD_PAIRS * 2, 8)) {
		let match = /\b(value|result|items|index|count)\b/.exec(line);
		if (!match) continue;
		let swapped = ["next", "error", "options", "path"][Math.floor(next() * 4)]!;
		pairs.push([line, line.replace(match[0], swapped)]);
		if (pairs.length === WORD_PAIRS) break;
	}
	return pairs;
}

/**
 * A 150-file patch, about 1.3 MB, in each library's own parsed form. diff drops the section
 * heading after `@@` when it reads a patch, so this package's hunks leave it out too, and both
 * write the same lines.
 */
interface WriteInput {
	entries: PatchEntry[];
	structured: StructuredPatch[];
}

/** Every case, in the order the README lists them. */
const CASES: BenchCase[] = [
	lineCase("10,000 lines, a few edits", aFewEdits),
	lineCase("10,000 lines, every 50th line edited", () => {
		let lines = sourceLines(10_000, 1);
		return [file(lines), file(edited(lines, 50))];
	}),
	lineCase("10,000 lines, a 500-line block moved", () => {
		let lines = sourceLines(10_000, 1);
		return [file(lines), file(moved(lines, 500))];
	}),
	lineCase("3,000 lines, full rewrite", () => [
		file(sourceLines(3_000, 2)),
		file(sourceLines(3_000, 3)),
	]),
	lineCase("200 kB minified one-line file", () => [minified(200_000, 4), minified(200_000, 5)]),
	defineCase({
		name: `word ranges of ${WORD_PAIRS.toLocaleString("en-US")} edited lines`,
		input: wordPairs,
		libraries: [
			{
				name: "@sdxc/diff",
				run: (pairs) => pairs.map(([before, after]) => diffWords(before, after)),
			},
			{
				name: "diff",
				package: "diff",
				run: (pairs) => pairs.map(([before, after]) => diffWordsWithSpace(before, after)),
			},
			{
				name: "diff-match-patch",
				package: "diff-match-patch",
				run: (pairs) => {
					let dmp = new DiffMatchPatch();
					return pairs.map(([before, after]) => {
						let diffs = dmp.diff_main(before, after);
						dmp.diff_cleanupSemantic(diffs);
						return diffs;
					});
				},
			},
		],
	}),
	defineCase({
		name: "parse a 1.3 MB, 150-file patch",
		input: () => multiFilePatch(150, 6),
		libraries: [
			{
				name: "@sdxc/diff",
				run: (patch) =>
					parsePatch(patch).map((entry) => parseHunks(patch, entry, { words: false })),
			},
			{ name: "diff", package: "diff", run: (patch) => jsParsePatch(patch) },
		],
	}),
	defineCase<WriteInput>({
		name: "write a 1.3 MB, 150-file patch",
		input: () => {
			let patch = multiFilePatch(150, 6);
			let entries = parsePatch(patch).map((entry) => ({
				...entry,
				hunks: parseHunks(patch, entry, { words: false }).map((hunk) => ({
					oldStart: hunk.oldStart,
					oldLines: hunk.oldLines,
					newStart: hunk.newStart,
					newLines: hunk.newLines,
					lines: hunk.lines,
				})),
			}));
			return { entries, structured: jsParsePatch(patch) };
		},
		libraries: [
			{ name: "@sdxc/diff", run: ({ entries }) => stringifyPatch(entries) },
			{ name: "diff", package: "diff", run: ({ structured }) => formatPatch(structured) },
		],
	}),
];

export const SUITE: Suite = { layout: "tables", cases: CASES };
