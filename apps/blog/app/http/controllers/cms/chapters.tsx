/**
 * CMS controller for chapters: writing a new one, and one chapter's details, publishing date,
 * text and wide image. Text is pasted or written as tagged Markdown, the format the manuscript
 * import reads. Every write to a chapter purges the story's pages.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { isFailure, succeeded } from "@sdxc/result";
import { slugify } from "@sdxc/strings";
import { validate } from "@sdxc/validate";
import { createAction, createController } from "remix/router";

import type { AppContext } from "~/app/initializers/router";
import type { Chapter } from "~/app/models/chapters";
import type { Story } from "~/app/models/stories";
import type { ChapterValues } from "~/resources/views/cms/stories";

import { flashToast } from "~/app/http/toast";
import {
	ChapterSchema,
	ImageTextSchema,
	instantOf,
	NewChapterSchema,
} from "~/app/http/validators/cms/story";
import { TAGS } from "~/app/initializers/cache";
import {
	chapterMarkdown,
	saveChapterBlocks,
	saveChapterText,
} from "~/app/services/stories/chapter-text";
import { readBlocks, readManuscript } from "~/app/services/stories/manuscript";
import { chapterPurges } from "~/app/services/stories/purges";
import { chapterPreview, imageOf } from "~/app/services/stories/reading";
import { partFor } from "~/app/services/stories/sync";
import { CMSChapterView, CMSNewChapterView } from "~/resources/views/cms/stories";
import { ChapterView } from "~/resources/views/stories/chapter";
import routes from "~/routes/web";

/** The story and the chapter a URL names, or `null` when either is missing or they differ. */
async function findChapter(ctx: AppContext, storyId: string, id: string) {
	let [story, chapter] = await Promise.all([
		ctx.models.stories.find(storyId),
		ctx.models.chapters.find(id),
	]);
	if (story === null || chapter === null || chapter.story_id !== story.id) return null;
	return { story, chapter };
}

/**
 * Renders the chapter's editor, with `error` in its sidebar after a refused write. A refused
 * save shows what was sent, so no typing is lost; otherwise the saved chapter and its text.
 *
 * @param ctx The request's context.
 * @param story The chapter's story.
 * @param chapter The chapter.
 * @param error Why the last write was refused, or `null`.
 * @param sent The fields of a refused save, shown in place of the saved ones.
 */
async function renderChapter(
	ctx: AppContext,
	story: Story,
	chapter: Chapter,
	error: string | null = null,
	sent: Omit<ChapterValues, "published_at"> | null = null,
): Promise<Response> {
	let [image, blocks, cast, parts] = await Promise.all([
		imageOf(ctx.models, chapter.image_id),
		ctx.models.chapterBlocks.inChapter(chapter.id),
		ctx.models.storyCharacters.inStory(story.id),
		ctx.models.storyParts.inStory(story.id),
	]);
	let values: ChapterValues = sent
		? { ...sent, published_at: chapter.published_at }
		: {
				title: chapter.title,
				slug: chapter.slug,
				note_before: chapter.note_before,
				note_after: chapter.note_after,
				status: chapter.status === "published" ? "published" : "draft",
				published_at: chapter.published_at,
				text: chapterMarkdown(blocks, cast),
			};
	return ctx.render(
		CMSChapterView,
		{
			story,
			chapter,
			part: parts.find((part) => part.id === chapter.part_id)?.title ?? null,
			image,
			values,
			error,
			now: new Date().toISOString(),
		},
		{ status: error === null ? 200 : 422 },
	);
}

/** What the new chapter form shows: the values sent back, or the story's next chapter. */
interface NewChapterFields {
	part: string;
	title: string;
	note_before: string;
	note_after: string;
	text: string;
}

/**
 * Renders the new chapter form, filled with `fields` or, when blank, the last chapter's part,
 * and says which number the chapter will get.
 */
async function renderNewChapter(
	ctx: AppContext,
	story: Story,
	fields: NewChapterFields | null,
	error: string | null = null,
): Promise<Response> {
	let [chapters, parts] = await Promise.all([
		ctx.models.chapters.inStory(story.id),
		ctx.models.storyParts.inStory(story.id),
	]);
	let last = chapters.at(-1);
	let lastPart = parts.find((part) => part.id === last?.part_id)?.title ?? "";
	return ctx.render(
		CMSNewChapterView,
		{
			story,
			parts: parts.map((part) => part.title),
			number: (last?.number ?? 0) + 1,
			fields: fields ?? {
				part: lastPart,
				title: "",
				note_before: "",
				note_after: "",
				text: "",
			},
			error,
		},
		{ status: error === null ? 200 : 422 },
	);
}

/**
 * A new chapter's part, title and body, filling blank fields from a pasted `# Chapter …`
 * first line, whose number is ignored: a new chapter always goes last.
 */
function readNewChapter(fields: NewChapterFields) {
	let text = fields.text.replace(/\r\n/g, "\n").trim();
	if (text.startsWith("# Chapter ")) {
		let read = readManuscript(text);
		if (isFailure(read)) {
			return { error: read.error.problems.map((problem) => problem.message).join("; ") };
		}
		let [heading] = read.data;
		if (read.data.length !== 1 || heading === undefined) {
			return { error: "Paste one chapter at a time." };
		}
		return {
			part: fields.part.trim() || (heading.part ?? ""),
			title: fields.title.trim() || heading.title,
			blocks: heading.blocks,
		};
	}
	let blocks = readBlocks(text);
	if (isFailure(blocks)) return { error: blocks.error.message };
	return {
		part: fields.part.trim(),
		title: fields.title.trim(),
		blocks: blocks.data,
	};
}

/** Answers with the chapter's edit page after a write. */
function backTo(story: Story, chapter: Chapter): Response {
	return redirect(routes.cms.chapters.edit.href({ storyId: story.id, id: chapter.id }), {
		status: redirect.Status.SeeOther,
	});
}

/** CMS chapter screens; every write answers with a 303 back to the chapter or a 422 page. */
export default createController(routes.cms.chapters, {
	middleware: [],

	actions: {
		/** The form for the story's next chapter; an unknown story answers 404. */
		async new(ctx) {
			let story = await ctx.models.stories.find(ctx.params.storyId);
			if (story === null) return new Response("Story not found", { status: 404 });
			return renderNewChapter(ctx, story, null);
		},

		/**
		 * Adds the chapter as a draft after the story's last one and opens it. A missing title or
		 * text that does not read as a chapter shows the form again with what was sent.
		 */
		async create(ctx) {
			let story = await ctx.models.stories.find(ctx.params.storyId);
			if (story === null) return new Response("Story not found", { status: 404 });
			let form = await validate(ctx.get(FormData), NewChapterSchema);
			succeeded(form, "Invalid chapter form data");
			let read = readNewChapter(form.data);
			if ("error" in read) return renderNewChapter(ctx, story, form.data, read.error ?? null);

			if (read.title === "") {
				return renderNewChapter(ctx, story, form.data, "Give the chapter a title.");
			}
			let chapters = await ctx.models.chapters.inStory(story.id);
			let number = (chapters.at(-1)?.number ?? 0) + 1;

			let parts = new Map(
				(await ctx.models.storyParts.inStory(story.id)).map((part) => [part.title, part.id]),
			);
			let partId = await partFor(ctx.models, story.id, read.part || null, parts);
			if (isFailure(partId)) return renderNewChapter(ctx, story, form.data, partId.error.message);
			let now = new Date().toISOString();
			let created = await ctx.models.chapters.create({
				story_id: story.id,
				part_id: partId.data,
				number,
				slug: slugify(read.title),
				title: read.title,
				note_before: form.data.note_before.trim(),
				note_after: form.data.note_after.trim(),
				image_id: null,
				word_count: 0,
				status: "draft",
				published_at: null,
				created_at: now,
				updated_at: now,
			});
			if (isFailure(created)) {
				return renderNewChapter(ctx, story, form.data, created.error.message);
			}
			let saved = await saveChapterBlocks(ctx.models, created.data, read.blocks);
			if (isFailure(saved)) return renderChapter(ctx, story, created.data, saved.error.message);
			flashToast(`Chapter ${number} added as a draft`);
			return backTo(story, created.data);
		},

		/** The chapter's details and image; an unknown chapter answers 404. */
		async edit(ctx) {
			let found = await findChapter(ctx, ctx.params.storyId, ctx.params.id);
			if (found === null) return new Response("Chapter not found", { status: 404 });
			return renderChapter(ctx, found.story, found.chapter);
		},

		/**
		 * Saves the chapter: its text, keeping the ids of the paragraphs it keeps, then its
		 * details. A published chapter keeps its date unless a new one is given, and one put back
		 * to draft loses it; only publishing a draft needs the story's cover. A refused save writes
		 * nothing and shows what was sent.
		 */
		async update(ctx) {
			let found = await findChapter(ctx, ctx.params.storyId, ctx.params.id);
			if (found === null) return new Response("Chapter not found", { status: 404 });
			let { story, chapter } = found;
			let form = await validate(ctx.get(FormData), ChapterSchema);
			succeeded(form, "Invalid chapter form data");
			let { at, offset, status, text, ...fields } = form.data;
			let sent = { ...fields, status, text };
			let refuse = (error: string) => renderChapter(ctx, story, chapter, error, sent);

			let publishedAt: string | null = null;
			if (status === "published") {
				let fallback = chapter.published_at ? new Date(chapter.published_at) : new Date();
				publishedAt = instantOf(at, offset, fallback);
				if (publishedAt === null) return refuse("The publishing time is not a date.");
				if (story.cover_id === null && chapter.status !== "published") {
					return refuse("Upload a cover before publishing.");
				}
			}
			if (text.trim() === "") return refuse("A chapter needs its text.");

			let written = await saveChapterText(ctx.models, chapter, text);
			if (isFailure(written)) return refuse(written.error.message);
			let saved = await ctx.models.chapters.update(chapter.id, {
				...fields,
				title: fields.title.trim(),
				slug: fields.slug.trim() || slugify(fields.title),
				status,
				published_at: publishedAt,
			});
			if (isFailure(saved)) return refuse(saved.error.message);
			if (status === "published" && story.published_at === null) {
				await ctx.models.stories.update(story.id, { published_at: publishedAt });
				ctx.cache.purgeLater(TAGS.postList());
			}
			let purges = chapterPurges(story.slug, chapter, saved.data);
			if (purges.length > 0) ctx.cache.purgeLater(...purges);
			let fresh = written.data.newCharacters;
			flashToast(fresh.length > 0 ? `Chapter saved; review ${fresh.join(", ")}` : "Chapter saved");
			return backTo(story, chapter);
		},
	},
});

/** The chapter as readers will see it, drafts included; never cached. */
export const previewAction = createAction(routes.cms.chapterPreview, async (ctx) => {
	let story = await ctx.models.stories.find(ctx.params.storyId);
	if (story === null) return new Response("Story not found", { status: 404 });
	let page = await chapterPreview(ctx.models, story, ctx.params.id);
	if (page === null) return new Response("Chapter not found", { status: 404 });
	return ctx.render(ChapterView, { ...page, quote: null });
});

/**
 * Uploads a wide image and shows it under the chapter's title; with no file chosen it saves the
 * current image's description and credit.
 */
export const imageAction = createAction(routes.cms.chapterImage, async (ctx) => {
	let found = await findChapter(ctx, ctx.params.storyId, ctx.params.id);
	if (found === null) return new Response("Chapter not found", { status: 404 });
	let { story, chapter } = found;
	let data = ctx.get(FormData);
	let text = await validate(data, ImageTextSchema);
	succeeded(text, "Invalid image form data");
	let image = await ctx.models.storyImages.save({
		storyId: story.id,
		file: data.get("image"),
		current: chapter.image_id,
		...text.data,
	});
	if (isFailure(image)) return renderChapter(ctx, story, chapter, image.error.message);
	let saved = await ctx.models.chapters.update(chapter.id, { image_id: image.data.id });
	if (!isFailure(saved)) {
		let purges = chapterPurges(story.slug, chapter, saved.data);
		if (purges.length > 0) ctx.cache.purgeLater(...purges);
	}
	flashToast(image.data.id === chapter.image_id ? "Image saved" : "Image uploaded");
	return backTo(story, chapter);
});
