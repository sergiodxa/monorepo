/**
 * Reads a story manuscript written in Markdown: splits it into chapters on their headings and
 * each chapter into the blocks the reading page sets, taking each block's kind and speaker from
 * the markers the manuscript carries. Every block keeps its Markdown exactly as written.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import type { BlockKind } from "~/database/schema";

/** One block of a chapter as the manuscript writes it. */
export interface ManuscriptBlock {
	kind: BlockKind;
	/** The marker's character slug: who speaks a paragraph or wrote a letter or note. */
	voice: string | null;
	/** A second speaker saying the paragraph with `voice`, the two at the same moment. */
	together: string | null;
	/** An article's paper, or a decree's number. */
	label: string | null;
	/** The block's Markdown, without its marker. */
	markdown: string;
}

/** One chapter as the manuscript writes it. */
export interface ManuscriptChapter {
	number: number;
	/** The part the heading names, such as "First Year"; `null` for a heading without one. */
	part: string | null;
	title: string;
	blocks: Array<ManuscriptBlock>;
	wordCount: number;
}

/** A manuscript line or heading the reader cannot make sense of, with where it is. */
export interface ManuscriptProblem {
	chapter: number | null;
	message: string;
}

/** A manuscript that cannot be read whole, with every problem found in it. */
export class ManuscriptError extends Error {
	override name = "ManuscriptError";
	/** Every problem, in manuscript order. */
	readonly problems: ReadonlyArray<ManuscriptProblem>;

	constructor(problems: ReadonlyArray<ManuscriptProblem>) {
		super(`The manuscript has ${problems.length} problem(s)`);
		this.problems = problems;
	}
}

/** Number words up to nineteen, then the tens, as chapter headings spell them. */
const UNITS = [
	"zero",
	"one",
	"two",
	"three",
	"four",
	"five",
	"six",
	"seven",
	"eight",
	"nine",
	"ten",
	"eleven",
	"twelve",
	"thirteen",
	"fourteen",
	"fifteen",
	"sixteen",
	"seventeen",
	"eighteen",
	"nineteen",
];

/** The tens from twenty, as headings spell them. */
const TENS = ["twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];

/** A chapter heading: `# Chapter <number> - <Part>: <Title>`, with the part optional. */
const HEADING = /^# Chapter ([\w-]+(?: [\w-]+)*?)\s*[-–—:]\s*(?:([^:]+?):\s*)?(.+?)\s*$/;

/** A line holding only a scene break. */
const BREAK = /^(?:-{3,}|\*{3,}|_{3,}|\* \* \*)$/;

/** An annotation line naming a paragraph's speaker, or two speaking at once, or `sign`. */
const ANNOTATION = /^\{% \.([a-z][a-z-]*)(?: \.([a-z][a-z-]*))? %\}$/;

/** The opening line of a letter, note, article or decree, naming its writer, paper or number. */
const OPEN_TAG = /^<(letter|note|article|decree) (from|paper|number)="([^"]*)">$/;

/**
 * The number a heading writes in digits or English words, such as `88` or `Eighty-Eight`;
 * `null` for anything else.
 *
 * @param text The number as the heading writes it.
 */
export function chapterNumber(text: string): number | null {
	if (/^\d+$/.test(text)) return Number(text);
	let total = 0;
	for (let word of text.toLowerCase().split(/[\s-]+/)) {
		if (word === "and") continue;
		if (word === "hundred") {
			total = (total === 0 ? 1 : total) * 100;
			continue;
		}
		let unit = UNITS.indexOf(word);
		let ten = TENS.indexOf(word);
		if (unit >= 0) total += unit;
		else if (ten >= 0) total += (ten + 2) * 10;
		else return null;
	}
	return total > 0 ? total : null;
}

/**
 * A URL segment for a title: lowercase words of letters and digits joined by hyphens.
 *
 * @param title A chapter's title.
 */
export function slugify(title: string): string {
	return title
		.normalize("NFKD")
		.replace(/[̀-ͯ]/g, "")
		.toLowerCase()
		.replace(/['’]/g, "")
		.replace(/[^a-z0-9]+/g, "-")
		.replace(/^-|-$/g, "");
}

/** Whether a paragraph is one run of italics: a thought, when nothing else marks it. */
function isItalic(text: string): boolean {
	return /^\*(?!\*)[^*]+(?:\*\*[^*]+\*\*[^*]*)*\*$/.test(text) || /^_[^_]+_$/.test(text);
}

/** The words a reader reads in a block, without its Markdown punctuation. */
export function countWords(markdown: string): number {
	let words = markdown.replace(/[*_#>`]/g, " ").match(/[\p{L}\p{N}’'-]+/gu);
	return words?.length ?? 0;
}

/**
 * Splits a paragraph a scene break is glued to, before or after it, into the paragraph and
 * the break, since a `---` under a paragraph would otherwise turn it into a heading.
 */
function splitGluedBreaks(paragraph: string): Array<string> {
	let lines = paragraph.split("\n");
	if (lines.length < 2) return [paragraph];
	let parts: Array<string> = [];
	let current: Array<string> = [];
	for (let line of lines) {
		if (BREAK.test(line.trim())) {
			if (current.length > 0) parts.push(current.join("\n"));
			parts.push(line.trim());
			current = [];
		} else current.push(line);
	}
	if (current.length > 0) parts.push(current.join("\n"));
	return parts;
}

/**
 * The blocks of one chapter's body, in order. A paragraph under an annotation takes its
 * speaker, a tag's paragraphs become one letter, note, article or decree, and an italic
 * paragraph with no marker is a thought.
 *
 * @param body The chapter's Markdown after its heading.
 * @returns The blocks, or the first marker left open or never opened.
 */
export function readBlocks(body: string): Result<Array<ManuscriptBlock>, Error> {
	let paragraphs = body
		.split(/\n[ \t]*\n/)
		.map((paragraph) => paragraph.replace(/^\n+|\s+$/g, ""))
		.filter((paragraph) => paragraph.trim() !== "")
		.flatMap(splitGluedBreaks);

	let blocks: Array<ManuscriptBlock> = [];
	let open: {
		kind: "letter" | "note" | "article" | "decree";
		value: string;
		inner: Array<string>;
	} | null = null;

	for (let raw of paragraphs) {
		let lines = raw.split("\n");
		let annotation: string | null = null;
		let together: string | null = null;
		if (open === null) {
			let opening = OPEN_TAG.exec(lines[0]!.trim());
			if (opening) {
				open = { kind: opening[1] as "letter", value: opening[3]!, inner: [] };
				lines = lines.slice(1);
			}
		}
		let closes =
			lines.length > 0 && /^<\/(letter|note|article|decree)>$/.test(lines.at(-1)!.trim());
		if (closes) {
			if (open === null)
				return failure(new Error(`a closing tag with no opening: ${lines.at(-1)}`));
			lines = lines.slice(0, -1);
		}
		let match = ANNOTATION.exec(lines[0]?.trim() ?? "");
		if (match) {
			annotation = match[1]!;
			together = match[2] ?? null;
			lines = lines.slice(1);
		}
		let text = lines.join("\n");

		if (open !== null) {
			if (text.trim() !== "") open.inner.push(text);
			if (closes) {
				blocks.push({
					kind: open.kind,
					voice: open.kind === "letter" || open.kind === "note" ? open.value : null,
					together: null,
					label: open.kind === "article" || open.kind === "decree" ? open.value : null,
					markdown: open.inner.join("\n\n"),
				});
				open = null;
			}
			continue;
		}

		let trimmed = text.trim();
		if (BREAK.test(trimmed))
			blocks.push({ kind: "break", voice: null, together: null, label: null, markdown: "" });
		else if (annotation === "sign")
			blocks.push({ kind: "sign", voice: null, together: null, label: null, markdown: text });
		else if (annotation !== null)
			blocks.push({ kind: "paragraph", voice: annotation, together, label: null, markdown: text });
		else if (/^(#{1,6} |> |[-+*] |\d+\. |```|\||<)/.test(trimmed))
			blocks.push({ kind: "block", voice: null, together: null, label: null, markdown: text });
		else if (isItalic(trimmed))
			blocks.push({ kind: "thought", voice: null, together: null, label: null, markdown: text });
		else
			blocks.push({ kind: "paragraph", voice: null, together: null, label: null, markdown: text });
	}

	if (open !== null) return failure(new Error(`a <${open.kind}> that never closes`));
	return success(blocks);
}

/**
 * Every chapter of a manuscript, in order, from headings like
 * `# Chapter Eighty-Eight - Fifth Year: The Final Match`. Text before the first heading is
 * ignored, and a heading whose number cannot be read is a problem.
 *
 * @param text The whole manuscript.
 * @returns The chapters, or every problem found.
 */
export function readManuscript(text: string): Result<Array<ManuscriptChapter>, ManuscriptError> {
	let sections = text.replace(/\r\n/g, "\n").split(/^(?=# Chapter )/m);
	let chapters: Array<ManuscriptChapter> = [];
	let problems: Array<ManuscriptProblem> = [];

	for (let section of sections) {
		if (!section.startsWith("# Chapter ")) continue;
		let newline = section.indexOf("\n");
		let headingLine = newline === -1 ? section : section.slice(0, newline);
		let heading = HEADING.exec(headingLine);
		let number = heading ? chapterNumber(heading[1]!) : null;
		if (heading === null || number === null) {
			problems.push({ chapter: null, message: `unreadable heading: ${headingLine}` });
			continue;
		}
		let blocks = readBlocks(newline === -1 ? "" : section.slice(newline + 1));
		if (isFailure(blocks)) {
			problems.push({ chapter: number, message: blocks.error.message });
			continue;
		}
		chapters.push({
			number,
			part: heading[2]?.trim() ?? null,
			title: heading[3]!,
			blocks: blocks.data,
			wordCount: blocks.data.reduce((sum, block) => sum + countWords(block.markdown), 0),
		});
	}

	let seen = new Set<number>();
	for (let chapter of chapters) {
		if (seen.has(chapter.number))
			problems.push({ chapter: chapter.number, message: "the number is used twice" });
		seen.add(chapter.number);
	}

	return problems.length > 0 ? failure(new ManuscriptError(problems)) : success(chapters);
}
