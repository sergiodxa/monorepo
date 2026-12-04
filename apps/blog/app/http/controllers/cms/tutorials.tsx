/**
 * CMS controller for tutorial CRUD. It renders index and edit/new HTML views and handles
 * create, update, and destroy actions, validating form data against the tutorial schema
 * and using See Other redirects for the post/redirect/get flow.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { isFailure, succeeded } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createController } from "remix/router";

import { getAuthUser } from "~/app/http/middleware/auth";
import { flashToast } from "~/app/http/toast";
import { PlacementSchema } from "~/app/http/validators/cms/placement";
import { TutorialSchema } from "~/app/http/validators/cms/tutorial";
import { PlacementViewModel } from "~/app/http/view-models/cms/placement";
import { TutorialViewModel } from "~/app/http/view-models/cms/tutorials";
import { TAGS } from "~/app/initializers/cache";
import jobs from "~/app/jobs";
import { isPublishedAt, tutorialTags } from "~/app/models/post-values";
import { checkTeaser } from "~/app/services/share";
import { CMSTutorialsActionView, CMSTutorialsIndexView } from "~/resources/views/cms/tutorials";
import routes from "~/routes/web";

/**
 * CMS tutorial routes. The controller owns auth and flow decisions and delegates parsing,
 * shaping, and persistence to the schema, view-model, and repository layers.
 */
export default createController(routes.cms.tutorials, {
	/**
	 * CMS auth is enforced per mutating action, so read-only views stay reachable through the
	 * existing route wiring while create and update paths guard themselves with redirects.
	 */
	middleware: [],

	actions: {
		/**
		 * Preview badges come from `isPublishedAt`, so they match the shared publish
		 * contract: `null` or a past date is published, a future date is preview.
		 *
		 * @param ctx Request context carrying the database.
		 * @returns HTML response with the tutorials list view-model.
		 */
		index: async (ctx) => {
			let tutorials = await ctx.models.tutorials.findAll({ includePreview: true });
			let sources: Array<TutorialViewModel.SourceIndexItem> = tutorials.map((tutorial) => ({
				id: tutorial.id,
				title: tutorial.meta.title,
				slug: tutorial.meta.slug,
				preview: !isPublishedAt(tutorial.published_at),
				publishedAt: tutorial.published_at,
				teaser: tutorial.meta.teaser ?? undefined,
				excerpt: tutorial.meta.excerpt ?? undefined,
				tags: tutorialTags(tutorial.meta.tags),
			}));
			let items = TutorialViewModel.index({ items: sources });

			return ctx.render(CMSTutorialsIndexView, { items });
		},

		/**
		 * Unauthenticated callers go to login, and saves answer See Other so a reload only
		 * repeats a read. A teaser too long for X re-renders the form as submitted with 422.
		 *
		 * @param ctx Request context carrying the submitted form data and the database.
		 * @returns Redirect response to login, tutorials index fallback, or newly created edit page.
		 */
		create: async (ctx) => {
			let user = getAuthUser();
			if (!user)
				return redirect(routes.auth.login.index.href(), { status: redirect.Status.SeeOther });

			let result = await validate(ctx.get(FormData), TutorialSchema);
			succeeded(result, "Invalid tutorial form data");
			let placement = await validate(ctx.get(FormData), PlacementSchema);
			succeeded(placement, "Invalid tutorial placement");
			let input = TutorialViewModel.input({ data: result.data });
			let teaser = checkTeaser({
				kind: "tutorial",
				title: input.meta.title,
				teaser: input.meta.teaser,
			});
			if (isFailure(teaser)) {
				let rejected = TutorialViewModel.rejected({
					data: result.data,
					teaserError: teaser.error.message,
				});
				return ctx.render(
					CMSTutorialsActionView,
					{
						...rejected,
						placement: PlacementViewModel.form(
							await ctx.models.topics.findAll(),
							PlacementViewModel.submitted(placement.data),
						),
					},
					{ status: 422 },
				);
			}

			let saved = await ctx.models.tutorials.create({
				author_id: user.id,
				published_at: input.published_at,
				meta: {
					...input.meta,
					teaser: teaser.data,
					...PlacementViewModel.input(placement.data),
				},
			});

			if (isFailure(saved))
				return redirect(routes.cms.tutorials.index.href(), {
					status: redirect.Status.SeeOther,
				});

			let created = saved.data;

			await ctx.jobs.enqueue(jobs.webmentions.send, { postId: created.id });
			await ctx.jobs.enqueue(jobs.activityPub.publish, {
				postId: created.id,
				changedAt: new Date().toISOString(),
			});

			flashToast("Tutorial created");
			return redirect(routes.cms.tutorials.edit.href({ id: created.id }), {
				status: redirect.Status.SeeOther,
			});
		},

		/**
		 * A missing id resolves to the same index redirect as a successful delete, so a malformed
		 * request reveals only the list page.
		 *
		 * @param ctx Request context carrying optional route params and database access.
		 * @returns Redirect response to the CMS tutorials index.
		 */
		destroy: async (ctx) => {
			let id = ctx.params.id;
			if (!id)
				return redirect(routes.cms.tutorials.index.href(), { status: redirect.Status.SeeOther });

			let tutorial = await ctx.models.tutorials.find(id);

			let destroyed = await ctx.models.tutorials.tombstone(id);
			if (destroyed) {
				await ctx.jobs.enqueue(jobs.webmentions.send, { postId: id });
				await ctx.jobs.enqueue(jobs.activityPub.publish, {
					postId: id,
					changedAt: new Date().toISOString(),
				});
			}

			if (tutorial) ctx.cache.purgeLater(TAGS.post("tutorials", tutorial.meta.slug));
			if (destroyed) flashToast("Tutorial deleted");

			return redirect(routes.cms.tutorials.index.href(), { status: redirect.Status.SeeOther });
		},

		/**
		 * An unknown id renders the action view with a 404 status, keeping CMS layout and
		 * messaging consistent with other missing-resource flows.
		 *
		 * @param ctx Request context containing route params and database access.
		 * @returns HTML response for either the populated edit form or not-found model.
		 */
		edit: async (ctx) => {
			let id = ctx.params.id;
			let tutorial = id ? await ctx.models.tutorials.find(id) : null;

			let topics = await ctx.models.topics.findAll();
			if (!tutorial) {
				let model = TutorialViewModel.notFound({ id });
				return ctx.render(
					CMSTutorialsActionView,
					{ ...model, placement: PlacementViewModel.form(topics) },
					{ status: 404 },
				);
			}

			let source: TutorialViewModel.SourceEditItem = {
				id: tutorial.id,
				title: tutorial.meta.title,
				slug: tutorial.meta.slug,
				excerpt: tutorial.meta.excerpt,
				teaser: tutorial.meta.teaser ?? undefined,
				tags: tutorialTags(tutorial.meta.tags),
				content: tutorial.meta.content,
				published_at: tutorial.published_at,
			};
			let model = TutorialViewModel.edit({ tutorial: source });

			return ctx.render(CMSTutorialsActionView, {
				...model,
				placement: PlacementViewModel.form(topics, PlacementViewModel.values(tutorial.meta)),
			});
		},

		/**
		 * A dedicated `new` view-model state lets the template reuse the edit action view while
		 * keeping default field semantics explicit.
		 *
		 * @returns HTML response with an empty tutorial form model.
		 */
		async new(ctx) {
			let model = TutorialViewModel.new({});

			return ctx.render(CMSTutorialsActionView, {
				...model,
				placement: PlacementViewModel.form(await ctx.models.topics.findAll()),
			});
		},

		/**
		 * Missing auth or id ends in a redirect, a teaser too long for X re-renders the form as
		 * submitted with 422, and the 404 view appears when the record turns out to be gone.
		 *
		 * @param ctx Request context with route params, form data, and database access.
		 * @returns Redirect response on success/guard failures, or 404 CMS action view when missing.
		 */
		update: async (ctx) => {
			let user = getAuthUser();
			let id = ctx.params.id;
			if (!user || !id)
				return redirect(routes.cms.tutorials.index.href(), { status: redirect.Status.SeeOther });

			let result = await validate(ctx.get(FormData), TutorialSchema);
			succeeded(result, "Invalid tutorial form data");
			let placement = await validate(ctx.get(FormData), PlacementSchema);
			succeeded(placement, "Invalid tutorial placement");
			let input = TutorialViewModel.input({ data: result.data });
			let teaser = checkTeaser({
				kind: "tutorial",
				title: input.meta.title,
				teaser: input.meta.teaser,
			});
			if (isFailure(teaser)) {
				let rejected = TutorialViewModel.rejected({
					id,
					data: result.data,
					teaserError: teaser.error.message,
				});
				return ctx.render(
					CMSTutorialsActionView,
					{
						...rejected,
						placement: PlacementViewModel.form(
							await ctx.models.topics.findAll(),
							PlacementViewModel.submitted(placement.data),
						),
					},
					{ status: 422 },
				);
			}

			let previous = await ctx.models.tutorials.find(id);

			let updated = await ctx.models.tutorials.update(id, {
				author_id: user.id,
				published_at: input.published_at,
				meta: {
					...input.meta,
					teaser: teaser.data,
					...PlacementViewModel.input(placement.data),
				},
			});

			if (isFailure(updated)) {
				let model = TutorialViewModel.notFound({ id });
				return ctx.render(
					CMSTutorialsActionView,
					{ ...model, placement: PlacementViewModel.form(await ctx.models.topics.findAll()) },
					{ status: 404 },
				);
			}

			await ctx.jobs.enqueue(jobs.webmentions.send, { postId: id });
			await ctx.jobs.enqueue(jobs.activityPub.publish, {
				postId: id,
				changedAt: new Date().toISOString(),
			});

			let slugs = new Set([input.meta.slug]);
			if (previous) slugs.add(previous.meta.slug);
			ctx.cache.purgeLater(...[...slugs].map((slug) => TAGS.post("tutorials", slug)));
			flashToast("Tutorial saved");

			return redirect(routes.cms.tutorials.edit.href({ id }), { status: redirect.Status.SeeOther });
		},
	},
});
