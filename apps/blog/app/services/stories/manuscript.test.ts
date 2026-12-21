/**
 * Reading a manuscript: chapter headings in words or digits, speakers from annotations, letters
 * and articles from tags, thoughts from unmarked italics, and scene breaks wherever a `---`
 * line sits, glued to a paragraph or not.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import {
	chapterNumber,
	readBlocks,
	readManuscript,
	slugify,
} from "~/app/services/stories/manuscript";

describe("chapterNumber", () => {
	test("reads digits and English number words", () => {
		expect(chapterNumber("5")).toBe(5);
		expect(chapterNumber("Five")).toBe(5);
		expect(chapterNumber("Eighty-Eight")).toBe(88);
		expect(chapterNumber("One Hundred and Two")).toBe(102);
		expect(chapterNumber("Prologue")).toBeNull();
	});
});

describe("slugify", () => {
	test("keeps letters and digits, dropping apostrophes", () => {
		expect(slugify("Madam Malkin's")).toBe("madam-malkins");
		expect(slugify("The Worst Memory")).toBe("the-worst-memory");
	});
});

describe("readBlocks", () => {
	test("takes a paragraph's speaker from the annotation above it", () => {
		let blocks = unwrap(readBlocks("{% .pansy %}\n“That sounds dreadful.”\n\nNarration."));
		expect(blocks).toEqual([
			{
				kind: "paragraph",
				voice: "pansy",
				together: null,
				label: null,
				markdown: "“That sounds dreadful.”",
			},
			{ kind: "paragraph", voice: null, together: null, label: null, markdown: "Narration." },
		]);
	});

	test("names both speakers of a line two characters say at once", () => {
		let blocks = unwrap(readBlocks("{% .dracaena .theo %}\n“Yes,” they said together."));
		expect(blocks).toEqual([
			{
				kind: "paragraph",
				voice: "dracaena",
				together: "theo",
				label: null,
				markdown: "“Yes,” they said together.",
			},
		]);
	});

	test("joins a letter's paragraphs into one block from its writer", () => {
		let blocks = unwrap(
			readBlocks('<letter from="narcissa">\n*My darling,*\n\n*All my love,*\n\n*Mummy*\n</letter>'),
		);
		expect(blocks).toEqual([
			{
				kind: "letter",
				voice: "narcissa",
				together: null,
				label: null,
				markdown: "*My darling,*\n\n*All my love,*\n\n*Mummy*",
			},
		]);
	});

	test("labels an article with its paper", () => {
		let blocks = unwrap(readBlocks('<article paper="Witch Weekly">\n**HEADLINE**\n</article>'));
		expect(blocks[0]).toMatchObject({ kind: "article", voice: null, label: "Witch Weekly" });
	});

	test("reads a decree's number from its tag and its paragraphs as its text", () => {
		let blocks = unwrap(
			readBlocks(
				'<decree number="27">\nPossession is forbidden.\n\nOffenders will be expelled.\n</decree>',
			),
		);

		expect(blocks).toEqual([
			{
				kind: "decree",
				voice: null,
				together: null,
				label: "27",
				markdown: "Possession is forbidden.\n\nOffenders will be expelled.",
			},
		]);
	});

	test("reads unmarked italics as a thought and a sign from its annotation", () => {
		let blocks = unwrap(readBlocks("*I'm at Hogwarts.*\n\n{% .sign %}\n**POTTER STINKS**"));
		expect(blocks.map((block) => block.kind)).toEqual(["thought", "sign"]);
	});

	test("splits a scene break glued under a paragraph, which would make it a heading", () => {
		let blocks = unwrap(readBlocks("The end of a scene.\n---\nThe next one."));
		expect(blocks.map((block) => block.kind)).toEqual(["paragraph", "break", "paragraph"]);
	});

	test("refuses a tag that never closes", () => {
		expect(isFailure(readBlocks('<note from="harry">\n*Three.*'))).toBe(true);
	});
});

describe("readManuscript", () => {
	test("splits chapters on their headings with the part and title", () => {
		let chapters = unwrap(
			readManuscript(
				"# Chapter One - First Year: Madam Malkin's\n\nShe went in.\n\n# Chapter Two - First Year: The Train\n\nIt left.\n",
			),
		);
		expect(
			chapters.map(({ number, part, title, wordCount }) => ({ number, part, title, wordCount })),
		).toEqual([
			{ number: 1, part: "First Year", title: "Madam Malkin's", wordCount: 3 },
			{ number: 2, part: "First Year", title: "The Train", wordCount: 2 },
		]);
	});

	test("reports every unreadable heading and repeated number", () => {
		let result = readManuscript(
			"# Chapter Prologue - Intro\n\nx\n\n# Chapter 1 - A\n\ny\n\n# Chapter One - B\n\nz\n",
		);
		expect(isFailure(result) && result.error.problems.map((problem) => problem.message)).toEqual([
			"unreadable heading: # Chapter Prologue - Intro",
			"the number is used twice",
		]);
	});
});
