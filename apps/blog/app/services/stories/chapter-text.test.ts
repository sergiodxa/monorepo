/**
 * Tests the pure half of chapter saving: Markdown written from blocks reads back as the same
 * blocks, and alignment keeps an id only for a paragraph left alone or touched up, in order.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { alignBlocks, chapterMarkdown, similarity } from "~/app/services/stories/chapter-text";
import { readBlocks } from "~/app/services/stories/manuscript";

/** A tagged chapter body using every kind of block. */
const BODY = [
	"Narration first.",
	'{% .pansy %}\n"Hello," said Pansy.',
	'{% .pansy .lucius %}\n"Yes," they said together.',
	"*A thought.*",
	"---",
	"{% .sign %}\nKEEP OUT",
	'<letter from="lucius">\nDear Draco,\n\nBehave.\n</letter>',
	'<article paper="Daily Prophet">\nNEWS\n</article>',
	'<decree number="24">\nNo clubs.\n</decree>',
	"> a quote",
].join("\n\n");

/** Aligns two lists of paragraphs, using each text as its own hash. */
function align(previous: Array<string>, next: Array<string>) {
	let entry = (markdown: string) => ({ hash: markdown, markdown });
	return alignBlocks(previous.map(entry), next.map(entry));
}

describe("chapterMarkdown", () => {
	test("writes blocks that read back as the same blocks", () => {
		let blocks = unwrap(readBlocks(BODY));
		let characters = [
			{ id: "c1", slug: "pansy" },
			{ id: "c2", slug: "lucius" },
		];
		let ids = new Map(characters.map((character) => [character.slug, character.id]));
		let stored = blocks.map((block, index) => ({
			id: `b${index}`,
			kind: block.kind,
			character_id: block.voice === null ? null : ids.get(block.voice)!,
			together_character_id: block.together === null ? null : ids.get(block.together)!,
			label: block.label,
			markdown: block.markdown,
			text_hash: "",
		}));
		expect(unwrap(readBlocks(chapterMarkdown(stored, characters)))).toEqual(blocks);
	});
});

describe("alignBlocks", () => {
	test("keeps every unchanged paragraph around an insertion", () => {
		expect(
			align(["a b c", "d e f", "g h i"], ["a b c", "new words here", "d e f", "g h i"]),
		).toEqual([0, null, 1, 2]);
	});

	test("keeps a touched-up paragraph and drops a rewritten one", () => {
		expect(
			align(
				["She walked into the hall slowly.", "Something else entirely different."],
				["She walked into the great hall slowly.", "Nothing alike at all, really."],
			),
		).toEqual([0, null]);
	});

	test("leaves a removed paragraph unmatched", () => {
		expect(align(["one two", "three four", "five six"], ["one two", "five six"])).toEqual([0, 2]);
	});

	test("never pairs paragraphs out of order", () => {
		expect(align(["x y z", "a b c"], ["a b c", "x y z"])).toEqual([1, null]);
	});
});

describe("similarity", () => {
	test("is 1 for the same words and 0 for none shared", () => {
		expect(similarity("Hello there", "hello there")).toBe(1);
		expect(similarity("one two", "three four")).toBe(0);
	});
});
