/**
 * CMS controller for stories: lists them, creates one, edits its details, uploads its cover and
 * publishes its chapters, now or at a later time. A story is published only once it has a
 * cover; every write purges the story's pages so readers see it at once.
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
import type { Story } from "~/app/models/stories";

import { flashToast } from "~/app/http/toast";
import {
	ImageTextSchema,
	instantOf,
	NewStorySchema,
	PublishSchema,
	StorySchema,
} from "~/app/http/validators/cms/story";
import { TAGS } from "~/app/initializers/cache";
import { imageOf } from "~/app/services/stories/reading";
import { CMSStoriesIndexView, CMSStoryView } from "~/resources/views/cms/stories";
import routes from "~/routes/web";

/** The story's edit page, where every story form returns. */
function editHref(story: Pick<Story, "id">): string {
	return routes.cms.stories.edit.href({ id: story.id });
}

/** Answers with the story's edit page after a write. */
function backTo(story: Pick<Story, "id">): Response {
	return redirect(editHref(story), { status: redirect.Status.SeeOther });
}

/**
 * Renders a story's edit page, with `error` above the forms after a refused write.
 *
 * @param ctx The request's context.
 * @param story The story.
 * @param error Why the last write was refused, or `null`.
 */
export async function renderStory(
	ctx: AppContext,
	story: Story,
	error: string | null = null,
): Promise<Response> {
	let chapters = await ctx.models.chapters.inStory(story.id);
	let [cover, toReview, reads, kudos] = await Promise.all([
		imageOf(ctx.models, story.cover_id),
		ctx.models.storyCharacters.query().where({ story_id: story.id, reviewed_at: null }).count(),
		ctx.models.storyChapterReads.of(chapters.map((chapter) => chapter.id)),
		ctx.models.storyKudos.inStory(story.id),
	]);
	return ctx.render(
		CMSStoryView,
		{ story, cover, chapters, reads, kudos, toReview, error, now: new Date().toISOString() },
		{ status: error === null ? 200 : 422 },
	);
}

/** CMS story screens; every write answers with a 303 back to the story or a 422 page. */
export default createController(routes.cms.stories, {
	middleware: [],

	actions: {
		/** Every story with how many of its chapters are out. */
		async index(ctx) {
			let stories = await ctx.models.stories.query().orderBy("created_at", "desc").all();
			let now = new Date().toISOString();
			let items = await Promise.all(
				stories.map(async (story) => {
					let chapters = await ctx.models.chapters.inStory(story.id);
					let reads = await ctx.models.storyChapterReads.of(chapters.map((chapter) => chapter.id));
					let kudos = await ctx.models.storyKudos.inStory(story.id);
					return {
						story,
						kudos: [...kudos.values()].reduce((sum, count) => sum + count, 0),
						total: chapters.length,
						reads: [...reads.values()].reduce((sum, count) => sum + count, 0),
						published: chapters.filter(
							(chapter) =>
								chapter.status === "published" &&
								chapter.published_at !== null &&
								chapter.published_at <= now,
						).length,
					};
				}),
			);
			return ctx.render(CMSStoriesIndexView, { items, error: null });
		},

		/** The new-story form, shown on the index page. */
		async new() {
			return redirect(routes.cms.stories.index.href(), { status: redirect.Status.SeeOther });
		},

		/** Creates an unpublished story; its chapters come from `stories import`. */
		async create(ctx) {
			let form = await validate(ctx.get(FormData), NewStorySchema);
			succeeded(form, "Invalid story form data");
			let slug = form.data.slug.trim() || slugify(form.data.title);
			let created = await ctx.models.stories.create({ title: form.data.title.trim(), slug });
			if (isFailure(created)) {
				flashToast(`The story was not created: ${created.error.message}`, "danger");
				return redirect(routes.cms.stories.index.href(), { status: redirect.Status.SeeOther });
			}
			flashToast("Story created");
			return backTo(created.data);
		},

		/** The story's details, cover, publishing and chapters; an unknown id answers 404. */
		async edit(ctx) {
			let story = await ctx.models.stories.find(ctx.params.id);
			if (story === null) return new Response("Story not found", { status: 404 });
			return renderStory(ctx, story);
		},

		/** Saves the details; a refused save shows why above the forms. */
		async update(ctx) {
			let story = await ctx.models.stories.find(ctx.params.id);
			if (story === null) return new Response("Story not found", { status: 404 });
			let form = await validate(ctx.get(FormData), StorySchema);
			succeeded(form, "Invalid story form data");
			let url = form.data.external_url.trim();
			if (url !== "" && !/^https?:\/\//.test(url)) {
				return renderStory(ctx, story, "The external link must start with http:// or https://.");
			}
			let saved = await ctx.models.stories.update(story.id, {
				...form.data,
				title: form.data.title.trim(),
				slug: form.data.slug.trim() || slugify(form.data.title),
				external_url: url || null,
			});
			if (isFailure(saved)) return renderStory(ctx, story, saved.error.message);
			ctx.cache.purgeLater(TAGS.story(story.slug), TAGS.story(saved.data.slug));
			flashToast("Story saved");
			return backTo(story);
		},
	},
});

/**
 * Uploads a new cover and makes it the story's, the old file staying for pages still cached; with
 * no file chosen it saves the current cover's description and credit.
 */
export const coverAction = createAction(routes.cms.storyCover, async (ctx) => {
	let story = await ctx.models.stories.find(ctx.params.id);
	if (story === null) return new Response("Story not found", { status: 404 });
	let data = ctx.get(FormData);
	let text = await validate(data, ImageTextSchema);
	succeeded(text, "Invalid cover form data");
	if (text.data.alt.trim() === "") {
		return renderStory(ctx, story, "Describe the cover for readers who cannot see it.");
	}

	let image = await ctx.models.storyImages.save({
		storyId: story.id,
		file: data.get("image"),
		current: story.cover_id,
		...text.data,
	});
	if (isFailure(image)) return renderStory(ctx, story, image.error.message);
	await ctx.models.stories.update(story.id, { cover_id: image.data.id });
	ctx.cache.purgeLater(TAGS.story(story.slug));
	flashToast(image.data.id === story.cover_id ? "Cover saved" : "Cover uploaded");
	return backTo(story);
});

/**
 * Publishes the story's drafts up to a chapter, dated now or at the time given, and publishes
 * the story itself on its first chapter. A story without a cover is refused.
 */
export const publishAction = createAction(routes.cms.storyPublish, async (ctx) => {
	let story = await ctx.models.stories.find(ctx.params.id);
	if (story === null) return new Response("Story not found", { status: 404 });
	if (story.cover_id === null) {
		return renderStory(ctx, story, "Upload a cover before publishing the story.");
	}
	let form = await validate(ctx.get(FormData), PublishSchema);
	succeeded(form, "Invalid publish form data");
	let through = Number(form.data.through);
	let now = new Date();
	let at = instantOf(form.data.at, form.data.offset, now);
	if (!Number.isInteger(through) || through < 1) {
		return renderStory(ctx, story, "Choose the last chapter to publish.");
	}
	if (at === null) return renderStory(ctx, story, "The publishing time is not a date.");

	let published = await ctx.models.chapters.publishThrough(story.id, through, at);
	if (story.published_at === null && published > 0) {
		await ctx.models.stories.update(story.id, { published_at: at });
	}
	ctx.cache.purgeLater(TAGS.story(story.slug));
	let when = at > now.toISOString() ? "scheduled" : "published";
	flashToast(published === 0 ? "No drafts up to that chapter" : `${published} chapters ${when}`);
	return backTo(story);
});
