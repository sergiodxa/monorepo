/**
 * Builds a story, or one of its parts, as an EPUB for e-readers: each readable chapter as plain
 * book typography, with letters, articles, signs and decrees set the way a printed novel sets
 * them, so the book reads the same in any reading app.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EpubError } from "@sdxc/epub";
import type { Result } from "@sdxc/result";

import { EPUB } from "@sdxc/epub";
import { Markdown } from "@sdxc/markdown";
import { toHTML } from "@sdxc/markdown/html";
import { toPlainText } from "@sdxc/markdown/plain";
import { isFailure } from "@sdxc/result";

import type { BlogModels } from "~/app/models";
import type { ChapterBlock } from "~/app/models/chapter-blocks";
import type { Chapter } from "~/app/models/chapters";
import type { Story } from "~/app/models/stories";
import type { StoryImage } from "~/app/models/story-images";
import type { StoryPart } from "~/app/models/story-parts";

import { slugify } from "~/app/services/stories/manuscript";
import { imageOf, readableStory } from "~/app/services/stories/reading";
import storyEpubCss from "~/resources/css/story-epub.css?raw";

/** The author every story is credited to. */
const AUTHOR = { name: "Sergio Xalambrí", role: "aut", fileAs: "Xalambrí, Sergio" };

/** Options every Markdown fragment is serialized with, so an XML parser reads the chapter. */
const XHTML = { syntax: "xhtml" } as const;

/** The chapters one book holds, and the part it is, or `null` for the whole story. */
export interface EbookSelection {
	part: StoryPart | null;
	chapters: Array<Chapter>;
}

/** A chapter with its blocks in reading order. */
export interface EbookChapter {
	chapter: Chapter;
	blocks: ReadonlyArray<Pick<ChapterBlock, "kind" | "label" | "markdown">>;
}

/** A book's story, part and chapters as stored, with the cover's record. */
export interface EbookSource {
	story: Story;
	part: StoryPart | null;
	chapters: Array<EbookChapter>;
	cover: StoryImage | null;
}

/** What one book is built from. */
export interface StoryEbookInput {
	story: Story;
	part: StoryPart | null;
	chapters: ReadonlyArray<EbookChapter>;
	/** The cover's bytes and the bucket key naming its format; `null` for a story without one. */
	cover: { key: string; alt: string; bytes: Uint8Array } | null;
	/** The story page's absolute URL, which every link in the text resolves against. */
	url: string;
}

/** Whether a reader can open the chapter at `now`: published, and its date has come. */
function isReadable(chapter: Chapter, now: string): boolean {
	return (
		chapter.status === "published" && chapter.published_at !== null && chapter.published_at <= now
	);
}

/**
 * The chapters a book holds: every readable one, or only those of the part at a 1-based
 * position. A book needs a chapter, so a part with none readable, or a position no part has,
 * answers `null`, as does a story with nothing out yet.
 *
 * @param parts The story's parts.
 * @param chapters The story's chapters; drafts and scheduled ones are left out.
 * @param partNumber The part's 1-based position, or `null` for the whole story.
 * @param now The moment that decides which chapters are out.
 */
export function ebookSelection(
	parts: ReadonlyArray<StoryPart>,
	chapters: ReadonlyArray<Chapter>,
	partNumber: number | null,
	now: string,
): EbookSelection | null {
	let readable = chapters
		.filter((chapter) => isReadable(chapter, now))
		.sort((a, b) => a.number - b.number);
	let part = partNumber === null ? null : parts.find((it) => it.position === partNumber - 1);
	if (part === undefined) return null;
	let selected = part === null ? readable : readable.filter((it) => it.part_id === part.id);
	return selected.length === 0 ? null : { part, chapters: selected };
}

/**
 * Everything a story's book is built from, read from storage; `null` when the story is not
 * published or the selection holds no chapter.
 *
 * @param models The request's models.
 * @param slug The story's slug.
 * @param partNumber The part's 1-based position, or `null` for the whole story.
 * @param now The moment that decides which chapters are out.
 */
export async function ebookSource(
	models: BlogModels,
	slug: string,
	partNumber: number | null,
	now: string,
): Promise<EbookSource | null> {
	let story = await readableStory(models, slug, now);
	if (story === null) return null;
	let [parts, chapters, cover] = await Promise.all([
		models.storyParts.inStory(story.id),
		models.chapters.readable(story.id, now).all(),
		imageOf(models, story.cover_id),
	]);
	let selection = ebookSelection(parts, chapters, partNumber, now);
	if (selection === null) return null;
	let blocks = await Promise.all(
		selection.chapters.map((chapter) => models.chapterBlocks.inChapter(chapter.id)),
	);
	return {
		story,
		part: selection.part,
		cover,
		chapters: selection.chapters.map((chapter, index) => ({ chapter, blocks: blocks[index]! })),
	};
}

/**
 * Builds the book. Its identifier is the story's id, or the part's for a part's book, so a
 * new download replaces the copy in a reader's library, and its modified date is the newest
 * chapter's, so a reading app sees a new chapter as an update.
 *
 * @param input The story, the chapters with their blocks, the cover and the story's URL.
 * @returns The publication, or the rule its content broke.
 */
export function storyEbook(input: StoryEbookInput): Result<EPUB, EpubError> {
	let { story, part } = input;
	let title = part === null ? story.title : `${story.title} — ${part.title}`;
	let dates = input.chapters
		.map((it) => it.chapter.published_at)
		.filter((date) => date !== null)
		.sort();
	let modified = new Date(dates.at(-1) ?? story.updated_at);
	let description = summaryText(story.summary);
	let extension = input.cover?.key.split(".").at(-1) ?? "";

	return EPUB.build({
		metadata: {
			identifier: `urn:uuid:${part?.id ?? story.id}`,
			title,
			language: story.language || "en",
			modified,
			...(story.published_at ? { published: new Date(story.published_at) } : {}),
			creators: [AUTHOR],
			publisher: AUTHOR.name,
			...(description ? { description } : {}),
			rights: `© ${modified.getUTCFullYear()} ${AUTHOR.name}`,
			accessibility: {
				summary: "A novel in chapters, with a table of contents.",
				modes: ["textual"],
				modesSufficient: ["textual"],
				features: ["structuralNavigation", "tableOfContents"],
				hazards: ["none"],
			},
		},
		...(input.cover
			? {
					cover: {
						image: { path: `images/cover.${extension}`, bytes: input.cover.bytes },
						alt: input.cover.alt || `Cover of ${story.title}`,
					},
				}
			: {}),
		styles: [{ path: "styles/story.css", text: storyEpubCss }],
		chapters: input.chapters.map(({ chapter, blocks }) => ({
			id: `chapter-${chapter.number}`,
			title: `Chapter ${chapter.number}: ${chapter.title}`,
			body: chapterXhtml(chapter, blocks, input.url),
		})),
	});
}

/**
 * The file name a book downloads as: the story's slug, and the part's title in dashes for a
 * part's book.
 *
 * @param story The story.
 * @param part The part, or `null` for the whole story.
 */
export function ebookFileName(story: Pick<Story, "slug">, part: Pick<StoryPart, "title"> | null) {
	if (part === null) return `${story.slug}.epub`;
	let suffix = slugify(part.title);
	return suffix ? `${story.slug}-${suffix}.epub` : `${story.slug}.epub`;
}

/**
 * One chapter's XHTML: its number over its title, the author's note before it and after it
 * when there is one, each set off by a rule, and its blocks between.
 *
 * @param chapter The chapter.
 * @param blocks Its blocks in reading order.
 * @param base The absolute URL links in the text resolve against.
 */
export function chapterXhtml(
	chapter: Pick<Chapter, "number" | "title" | "note_before" | "note_after">,
	blocks: ReadonlyArray<Pick<ChapterBlock, "kind" | "label" | "markdown">>,
	base: string,
): string {
	let before = chapter.note_before.trim();
	let after = chapter.note_after.trim();
	return [
		`<p class="chapter-number">Chapter ${chapter.number}</p>`,
		`<h1 class="chapter-title">${escape(chapter.title)}</h1>`,
		before ? `<aside class="author-note">${markdownXhtml(before, base)}</aside><hr/>` : "",
		...blocks.map((block) => blockXhtml(block, base)),
		after ? `<hr/><aside class="author-note">${markdownXhtml(after, base)}</aside>` : "",
	].join("\n");
}

/**
 * One block as plain book typography: narration and speech as paragraphs, thoughts in
 * italics, letters and notes as italic quotations, an article under its paper's name, a sign
 * as a centered line, a decree under its number, and a scene break as a centered asterism.
 *
 * @param block The block's kind, label and Markdown.
 * @param base The absolute URL links in the text resolve against.
 */
export function blockXhtml(
	block: Pick<ChapterBlock, "kind" | "label" | "markdown">,
	base: string,
): string {
	let paragraph = (inner: string) => `<p>${inner}</p>`;
	switch (block.kind) {
		case "break":
			return `<p class="break">⁂</p>`;
		case "thought":
			return paragraphsXhtml(
				block.markdown,
				base,
				(inner) => `<p class="thought"><em>${inner}</em></p>`,
				"emphasis",
			);
		case "letter":
		case "note":
			return `<blockquote class="${block.kind}">${paragraphsXhtml(block.markdown, base, paragraph, "emphasis")}</blockquote>`;
		case "article": {
			let paper = block.label ? `<p class="paper">${escape(block.label)}</p>` : "";
			return `<blockquote class="article">${paper}${paragraphsXhtml(block.markdown, base, paragraph)}</blockquote>`;
		}
		case "sign":
			return paragraphsXhtml(
				block.markdown,
				base,
				(inner) => `<p class="sign">${inner}</p>`,
				"strong",
			);
		case "decree": {
			let heading = block.label
				? `Educational Decree No. ${escape(block.label)}`
				: "Educational Decree";
			return `<div class="decree"><p class="decree-title">${heading}</p>${paragraphsXhtml(block.markdown, base, paragraph)}</div>`;
		}
		case "block":
			return markdownXhtml(block.markdown, base);
		default:
			return paragraphsXhtml(block.markdown, base, paragraph);
	}
}

/**
 * A Markdown document's top-level nodes, with links made absolute and images turned into
 * links to them, since a book embeds only the files it carries; `null` when it does not parse.
 */
function nodesOf(markdown: string, base: string): Array<Markdown.Block> | null {
	let parsed = Markdown.parse(markdown);
	if (isFailure(parsed)) return null;
	let walked = Markdown.walk(parsed.data.document, {
		link(node) {
			return { ...node, href: absolute(node.href, base) };
		},
		image(node, parent) {
			let alt = node.children
				.map((child) => toPlainText(child))
				.join("")
				.trim();
			let label = alt ? `Image: ${alt}` : "Image";
			if (parent?.type === "link") return { type: "text", value: label, position: node.position };
			return {
				type: "link",
				href: absolute(node.src, base),
				children: [{ type: "text", value: label, position: node.position }],
				position: node.position,
			};
		},
	});
	if (isFailure(walked)) return null;
	return walked.data.children;
}

/** A whole Markdown document as XHTML, or its text in one paragraph when it does not parse. */
function markdownXhtml(markdown: string, base: string): string {
	let nodes = nodesOf(markdown, base);
	if (nodes === null) return `<p>${escape(markdown)}</p>`;
	return nodes.map((node) => toHTML(node, XHTML)).join("");
}

/**
 * Every paragraph of the Markdown wrapped by `wrap`, and any other node as XHTML. A paragraph
 * wholly in the emphasis named by `unwrap` loses it, where the wrapper sets that style itself.
 */
function paragraphsXhtml(
	markdown: string,
	base: string,
	wrap: (inner: string) => string,
	unwrap?: "emphasis" | "strong",
): string {
	let nodes = nodesOf(markdown, base);
	if (nodes === null) return wrap(escape(markdown));
	return nodes
		.map((node) => {
			if (node.type !== "paragraph") return toHTML(node, XHTML);
			let children = node.children;
			let only = children.length === 1 ? children[0] : undefined;
			if (unwrap && only?.type === unwrap) children = only.children;
			return wrap(children.map((child) => toHTML(child, XHTML)).join(""));
		})
		.join("");
}

/** The summary's opening paragraph as plain text, the book's description. */
function summaryText(summary: string): string {
	let first = summary.split(/\n\s*\n/).find((paragraph) => paragraph.trim() !== "") ?? "";
	let parsed = Markdown.parse(first);
	if (isFailure(parsed)) return first.trim();
	return toPlainText(parsed.data.document).trim();
}

/**
 * Resolves a link against the story's URL, so a site-relative path opens the blog; a
 * reference that is no URL at all is left as written.
 */
function absolute(href: string, base: string): string {
	return URL.parse(href, base)?.href ?? href;
}

/** Escapes text for the XHTML written around the rendered Markdown. */
function escape(value: string): string {
	return value
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;");
}
