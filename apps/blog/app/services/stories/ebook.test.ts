/**
 * Building a story's EPUB: every block kind becomes XHTML the EPUB builder accepts, text is
 * escaped, a part's book holds only its chapters, and a chapter not yet out is left out of
 * every book.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EPUB } from "@sdxc/epub";

import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { ChapterBlock } from "~/app/models/chapter-blocks";
import type { Chapter } from "~/app/models/chapters";
import type { Story } from "~/app/models/stories";
import type { StoryPart } from "~/app/models/story-parts";

import {
	blockXhtml,
	chapterXhtml,
	ebookFileName,
	ebookSelection,
	storyEbook,
} from "~/app/services/stories/ebook";
import { BLOCK_KINDS } from "~/database/schema/stories";

const NOW = "2026-12-17T12:00:00.000Z";
const BASE = "https://sergiodxa.com/stories/dracaena";

const STORY: Story = {
	id: "0193c0de-0000-7000-8000-000000000001",
	slug: "dracaena",
	title: "Dracaena Malfoy and The Boy Who Lived",
	summary: "A *Malfoy* at Hogwarts.\n\nMore later.",
	fandom: "Harry Potter",
	rating: "teen",
	warnings: "[]",
	characters: "[]",
	relationships: "[]",
	tags: "[]",
	status: "ongoing",
	cover_id: null,
	language: "en",
	external_url: null,
	comments: "open",
	published_at: "2026-01-01T00:00:00.000Z",
	created_at: "2026-01-01T00:00:00.000Z",
	updated_at: "2026-01-01T00:00:00.000Z",
};

const PARTS: Array<StoryPart> = [
	{
		id: "0193c0de-0000-7000-8000-0000000000a1",
		story_id: STORY.id,
		position: 0,
		title: "First Year",
	},
	{
		id: "0193c0de-0000-7000-8000-0000000000a2",
		story_id: STORY.id,
		position: 1,
		title: "Second Year",
	},
];

/** A published chapter in `part`, out since `published_at` unless overridden. */
function chapter(number: number, part: StoryPart, overrides: Partial<Chapter> = {}): Chapter {
	return {
		id: `chapter-${number}`,
		story_id: STORY.id,
		part_id: part.id,
		number,
		slug: `chapter-${number}`,
		title: `Title ${number}`,
		note_before: "",
		note_after: "",
		image_id: null,
		word_count: 100,
		status: "published",
		published_at: `2026-0${number}-01T00:00:00.000Z`,
		created_at: "2026-01-01T00:00:00.000Z",
		updated_at: "2026-01-01T00:00:00.000Z",
		...overrides,
	};
}

/** A block of `kind` with the given Markdown and label. */
function block(
	kind: ChapterBlock["kind"],
	markdown: string,
	label: string | null = null,
): Pick<ChapterBlock, "kind" | "label" | "markdown"> {
	return { kind, label, markdown };
}

/** The text of a built book's file at `path`. */
function fileText(epub: EPUB, path: string): string {
	let file = epub.files.find((it) => it.path === path);
	expect(file, path).toBeDefined();
	return new TextDecoder().decode(file!.bytes);
}

/** The chapter files a built book holds, in archive order. */
function chapterFiles(epub: EPUB): Array<string> {
	return epub.files.map((it) => it.path).filter((path) => /text\/chapter-\d+\.xhtml$/.test(path));
}

describe("blockXhtml", () => {
	test("renders every block kind to XHTML the EPUB builder accepts", () => {
		let samples: Record<(typeof BLOCK_KINDS)[number], ReturnType<typeof block>> = {
			paragraph: block("paragraph", '"Hello," she said. *Really*.\n\nAnd **then**.'),
			thought: block("thought", "*Not again.*"),
			break: block("break", ""),
			letter: block("letter", "*Dear Draco,*\n\n*Love, Mother*"),
			note: block("note", "Meet me at [the lake](/stories/dracaena)."),
			article: block("article", "**Boy Who Lived Sorted**\n\nBy Rita Skeeter", "Daily Prophet"),
			sign: block("sign", "**NO MAGIC IN THE CORRIDORS**"),
			decree: block("decree", "All student organisations are disbanded.", "24"),
			block: block("block", "- one\n- two\n\n![Map](/map.png)"),
		};
		for (let kind of BLOCK_KINDS) {
			let built = storyEbook({
				story: STORY,
				part: null,
				chapters: [{ chapter: chapter(1, PARTS[0]!), blocks: [samples[kind]] }],
				cover: null,
				url: BASE,
			});
			expect(built.status, kind).toBe("success");
		}
	});

	test("sets each kind as plain book typography", () => {
		expect(blockXhtml(block("break", ""), BASE)).toBe('<p class="break">⁂</p>');
		expect(blockXhtml(block("thought", "*Not again.*"), BASE)).toBe(
			'<p class="thought"><em>Not again.</em></p>',
		);
		expect(blockXhtml(block("letter", "*Dear Draco,*"), BASE)).toBe(
			'<blockquote class="letter"><p>Dear Draco,</p></blockquote>',
		);
		expect(blockXhtml(block("article", "Text", "Witch Weekly"), BASE)).toBe(
			'<blockquote class="article"><p class="paper">Witch Weekly</p><p>Text</p></blockquote>',
		);
		expect(blockXhtml(block("sign", "**CLOSED**"), BASE)).toBe('<p class="sign">CLOSED</p>');
		expect(blockXhtml(block("decree", "Text", "24"), BASE)).toContain(
			'<p class="decree-title">Educational Decree No. 24</p><p>Text</p>',
		);
		expect(blockXhtml(block("note", "[the lake](/lake)"), BASE)).toContain(
			'href="https://sergiodxa.com/lake"',
		);
	});

	test("escapes text, labels and titles", () => {
		expect(blockXhtml(block("paragraph", "Fish & <chips>"), BASE)).toBe(
			"<p>Fish &amp; &lt;chips&gt;</p>",
		);
		expect(blockXhtml(block("article", "Text", "<Prophet> & Co"), BASE)).toContain(
			'<p class="paper">&lt;Prophet&gt; &amp; Co</p>',
		);
		let body = chapterXhtml(
			{ number: 3, title: "Snakes & <Lions>", note_before: "", note_after: "" },
			[],
			BASE,
		);
		expect(body).toContain('<h1 class="chapter-title">Snakes &amp; &lt;Lions&gt;</h1>');
	});

	test("includes the author's notes only when there are any, set off by a rule", () => {
		let bare = chapterXhtml({ number: 1, title: "A", note_before: "", note_after: " " }, [], BASE);
		expect(bare).not.toContain("author-note");
		let noted = chapterXhtml(
			{ number: 1, title: "A", note_before: "Before.", note_after: "After." },
			[],
			BASE,
		);
		expect(noted).toContain('<aside class="author-note"><p>Before.</p></aside><hr/>');
		expect(noted).toContain('<hr/><aside class="author-note"><p>After.</p></aside>');
	});
});

describe("ebookSelection", () => {
	let chapters = [
		chapter(1, PARTS[0]!),
		chapter(2, PARTS[0]!),
		chapter(3, PARTS[1]!),
		chapter(4, PARTS[1]!, { status: "draft", published_at: null }),
		chapter(5, PARTS[1]!, { published_at: "2999-01-01T00:00:00.000Z" }),
	];

	test("holds every chapter out for the whole story, leaving drafts and scheduled ones out", () => {
		let selection = ebookSelection(PARTS, chapters, null, NOW);
		expect(selection?.part).toBeNull();
		expect(selection?.chapters.map((it) => it.number)).toEqual([1, 2, 3]);
	});

	test("holds only the part's chapters for a part's book", () => {
		expect(ebookSelection(PARTS, chapters, 1, NOW)?.chapters.map((it) => it.number)).toEqual([
			1, 2,
		]);
		let second = ebookSelection(PARTS, chapters, 2, NOW);
		expect(second?.part?.title).toBe("Second Year");
		expect(second?.chapters.map((it) => it.number)).toEqual([3]);
	});

	test("answers null for a part no story has, or one with nothing out", () => {
		expect(ebookSelection(PARTS, chapters, 3, NOW)).toBeNull();
		expect(ebookSelection(PARTS, [chapters[3]!, chapters[4]!], 2, NOW)).toBeNull();
	});
});

describe("storyEbook", () => {
	test("builds a part's book from its chapters, titled with the part and dated by the newest", () => {
		let selection = ebookSelection(
			PARTS,
			[chapter(1, PARTS[0]!), chapter(2, PARTS[0]!), chapter(3, PARTS[1]!)],
			1,
			NOW,
		)!;
		let epub = unwrap(
			storyEbook({
				story: STORY,
				part: selection.part,
				chapters: selection.chapters.map((it) => ({
					chapter: it,
					blocks: [block("paragraph", `Text of ${it.number}.`)],
				})),
				cover: null,
				url: BASE,
			}),
		);
		expect(chapterFiles(epub)).toEqual(["EPUB/text/chapter-1.xhtml", "EPUB/text/chapter-2.xhtml"]);
		let opf = fileText(epub, "EPUB/package.opf");
		expect(opf).toContain("Dracaena Malfoy and The Boy Who Lived — First Year");
		expect(opf).toContain(`urn:uuid:${PARTS[0]!.id}`);
		expect(opf).toContain("2026-02-01T00:00:00Z");
		expect(fileText(epub, "EPUB/text/chapter-2.xhtml")).toContain("<p>Text of 2.</p>");
	});
});

describe("ebookFileName", () => {
	test("names a part's book after the story and the part", () => {
		expect(ebookFileName(STORY, null)).toBe("dracaena.epub");
		expect(ebookFileName(STORY, PARTS[0]!)).toBe("dracaena-first-year.epub");
	});
});
