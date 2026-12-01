/**
 * CMS controller for chapters: list, create, edit and delete. A chapter names its story and its
 * number; a save that names a number another live chapter of the story holds, or a story or
 * number the model refuses, re-renders the form with 422. Every write queues its Webmentions
 * and ActivityPub publish.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { isFailure, succeeded } from "@sdxc/result";
import { validate, ValidationError } from "@sdxc/validate";
import { createController } from "remix/router";

import type { BlogModels } from "~/app/models";
import type { SelectTopic } from "~/database/schema";

import { getAuthUser } from "~/app/http/middleware/auth";
import { flashToast } from "~/app/http/toast";
import { ChapterSchema } from "~/app/http/validators/cms/chapter";
import { PlacementSchema } from "~/app/http/validators/cms/placement";
import { ChapterViewModel } from "~/app/http/view-models/cms/chapters";
import { PlacementViewModel } from "~/app/http/view-models/cms/placement";
import { TAGS } from "~/app/initializers/cache";
import jobs from "~/app/jobs";
import { chapterNumberOf } from "~/app/models/chapters";
import { CMSChaptersActionView, CMSChaptersIndexView } from "~/resources/views/cms/chapters";
import routes from "~/routes/web";

/** Answers See Other to the list, which a guard failure and a delete both end on. */
function toList() {
	return redirect(routes.cms.chapters.index.href(), { status: redirect.Status.SeeOther });
}

/** Every story a chapter can belong to, by title. */
function storiesOf(topics: ReadonlyArray<SelectTopic>): Array<ChapterViewModel.Story> {
	return topics
		.filter((topic) => topic.type === "story")
		.map((topic) => ({ id: topic.id, title: topic.title, slug: topic.slug }));
}

/** What a refused save names first, which the form shows above the writing column. */
function reason(error: ValidationError | Error): string {
	if (error instanceof ValidationError) return error.issues[0]?.message ?? error.message;
	return error.message;
}

/**
 * Why a chapter cannot take its number or slug, or `null` when both are free: no two live
 * chapters of one story share a number, and no two chapters share a permalink.
 *
 * @param models The request's models.
 * @param input The chapter as it would be written.
 * @param id The chapter being edited, which may keep its own number and slug.
 */
async function conflictOf(
	models: BlogModels,
	input: ChapterViewModel.Input,
	id?: string,
): Promise<string | null> {
	let number = chapterNumberOf(input.meta.chapter_number);
	if (input.meta.story_id !== "" && !Number.isNaN(number)) {
		let siblings = await models.chapters.findForStory(input.meta.story_id, {
			includePreview: true,
		});
		let taken = siblings.find(
			(sibling) => sibling.id !== id && chapterNumberOf(sibling.meta.chapter_number) === number,
		);
		if (taken)
			return `Chapter ${input.meta.chapter_number} of this story is “${taken.meta.title}”.`;
	}
	let holder = await models.chapters.findBySlug(input.meta.slug);
	if (holder && holder.id !== id)
		return `Another chapter already uses the slug “${input.meta.slug}”.`;
	return null;
}

/** CMS chapter routes; parsing stays in the schema and view model, persistence in the model. */
export default createController(routes.cms.chapters, {
	middleware: [],

	actions: {
		/**
		 * Every chapter, previews included, newest first, each naming its story.
		 *
		 * @param ctx Request context carrying the models.
		 */
		index: async (ctx) => {
			let [chapters, topics] = await Promise.all([
				ctx.models.chapters.findAll({ includePreview: true }),
				ctx.models.topics.findAll(),
			]);
			let items = ChapterViewModel.index(
				chapters.map((chapter) => ({
					id: chapter.id,
					published_at: chapter.published_at,
					...chapter.meta,
				})),
				storiesOf(topics),
			);
			return ctx.render(CMSChaptersIndexView, { items });
		},

		/**
		 * An empty form for a new chapter, its story picked when `?story=` names one.
		 *
		 * @param ctx Request context carrying the models.
		 */
		async new(ctx) {
			let topics = await ctx.models.topics.findAll();
			let story = ctx.url.searchParams.get("story") ?? "";
			return ctx.render(CMSChaptersActionView, {
				...ChapterViewModel.new(storiesOf(topics), story),
				placement: PlacementViewModel.form(topics),
			});
		},

		/**
		 * Creates a chapter, its slug suggested from the story and number when blank. A taken
		 * number or slug, or a story or number the model refuses, re-renders the form with 422.
		 *
		 * @param ctx Request context carrying the form data and the models.
		 */
		create: async (ctx) => {
			let user = getAuthUser();
			if (!user)
				return redirect(routes.auth.login.index.href(), { status: redirect.Status.SeeOther });

			let result = await validate(ctx.get(FormData), ChapterSchema);
			succeeded(result, "Invalid chapter form data");
			let placement = await validate(ctx.get(FormData), PlacementSchema);
			succeeded(placement, "Invalid chapter placement");

			let topics = await ctx.models.topics.findAll();
			let stories = storiesOf(topics);
			let input = ChapterViewModel.input(
				result.data,
				stories.find((story) => story.id === result.data.story_id),
			);
			/** The form again with why the save was refused. */
			let refuse = (error: string) =>
				ctx.render(
					CMSChaptersActionView,
					{
						...ChapterViewModel.rejected(stories, { data: result.data, error }),
						placement: PlacementViewModel.form(
							topics,
							PlacementViewModel.submitted(placement.data),
						),
					},
					{ status: 422 },
				);

			let conflict = await conflictOf(ctx.models, input);
			if (conflict !== null) return refuse(conflict);

			let saved = await ctx.models.chapters.create({
				author_id: user.id,
				published_at: input.published_at,
				meta: { ...input.meta, ...PlacementViewModel.input(placement.data) },
			});
			if (isFailure(saved)) return refuse(reason(saved.error));

			let id = saved.data.id;
			await ctx.jobs.enqueue(jobs.webmentions.send, { postId: id });
			await ctx.jobs.enqueue(jobs.activityPub.publish, {
				postId: id,
				changedAt: new Date().toISOString(),
			});

			flashToast("Chapter created");
			return redirect(routes.cms.chapters.edit.href({ id }), { status: redirect.Status.SeeOther });
		},

		/**
		 * The edit form of a chapter, or the create form with 404 for an id no live chapter has.
		 *
		 * @param ctx Request context carrying the route params and the models.
		 */
		edit: async (ctx) => {
			let id = ctx.params.id;
			let [chapter, topics] = await Promise.all([
				id ? ctx.models.chapters.find(id) : null,
				ctx.models.topics.findAll(),
			]);
			let stories = storiesOf(topics);
			if (!chapter) {
				return ctx.render(
					CMSChaptersActionView,
					{ ...ChapterViewModel.notFound(stories, id), placement: PlacementViewModel.form(topics) },
					{ status: 404 },
				);
			}

			return ctx.render(CMSChaptersActionView, {
				...ChapterViewModel.edit(stories, {
					id: chapter.id,
					published_at: chapter.published_at,
					...chapter.meta,
				}),
				placement: PlacementViewModel.form(topics, PlacementViewModel.values(chapter.meta)),
			});
		},

		/**
		 * Saves a chapter. A taken number or slug, or a story or number the model refuses,
		 * re-renders the form with 422; an id no live chapter has renders the 404 form.
		 *
		 * @param ctx Request context carrying the route params, the form data and the models.
		 */
		update: async (ctx) => {
			let user = getAuthUser();
			let id = ctx.params.id;
			if (!user || !id) return toList();

			let [previous, topics] = await Promise.all([
				ctx.models.chapters.find(id),
				ctx.models.topics.findAll(),
			]);
			let stories = storiesOf(topics);
			if (!previous) {
				return ctx.render(
					CMSChaptersActionView,
					{ ...ChapterViewModel.notFound(stories, id), placement: PlacementViewModel.form(topics) },
					{ status: 404 },
				);
			}

			let result = await validate(ctx.get(FormData), ChapterSchema);
			succeeded(result, "Invalid chapter form data");
			let placement = await validate(ctx.get(FormData), PlacementSchema);
			succeeded(placement, "Invalid chapter placement");

			let input = ChapterViewModel.input(
				result.data,
				stories.find((story) => story.id === result.data.story_id),
			);
			/** The form again with why the save was refused. */
			let refuse = (error: string) =>
				ctx.render(
					CMSChaptersActionView,
					{
						...ChapterViewModel.rejected(stories, { id, data: result.data, error }),
						placement: PlacementViewModel.form(
							topics,
							PlacementViewModel.submitted(placement.data),
						),
					},
					{ status: 422 },
				);

			let conflict = await conflictOf(ctx.models, input, id);
			if (conflict !== null) return refuse(conflict);

			let updated = await ctx.models.chapters.update(id, {
				author_id: user.id,
				published_at: input.published_at,
				meta: { ...input.meta, ...PlacementViewModel.input(placement.data) },
			});
			if (isFailure(updated)) return refuse(reason(updated.error));

			await ctx.jobs.enqueue(jobs.webmentions.send, { postId: id });
			await ctx.jobs.enqueue(jobs.activityPub.publish, {
				postId: id,
				changedAt: new Date().toISOString(),
			});

			let slugs = new Set([input.meta.slug, previous.meta.slug]);
			ctx.cache.purgeLater(...[...slugs].map((slug) => TAGS.post("chapters", slug)));
			flashToast("Chapter saved");

			return redirect(routes.cms.chapters.edit.href({ id }), { status: redirect.Status.SeeOther });
		},

		/**
		 * Tombstones a chapter, so its permalink answers 410 and followers receive its `Delete`.
		 * A missing id ends on the list as a delete does.
		 *
		 * @param ctx Request context carrying the route params and the models.
		 */
		destroy: async (ctx) => {
			let id = ctx.params.id;
			if (!id) return toList();

			let chapter = await ctx.models.chapters.find(id);
			let destroyed = await ctx.models.chapters.tombstone(id);
			if (destroyed) {
				await ctx.jobs.enqueue(jobs.webmentions.send, { postId: id });
				await ctx.jobs.enqueue(jobs.activityPub.publish, {
					postId: id,
					changedAt: new Date().toISOString(),
				});
			}
			if (chapter) ctx.cache.purgeLater(TAGS.post("chapters", chapter.meta.slug));
			if (destroyed) flashToast("Chapter deleted");

			return toList();
		},
	},
});
