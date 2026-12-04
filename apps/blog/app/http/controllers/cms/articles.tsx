/**
 * CMS controller for article CRUD. It renders index and edit/new HTML views and handles
 * create, update, and destroy actions, validating form data against the article schema and
 * using See Other redirects to preserve post/redirect/get flow.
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
import { ArticleSchema } from "~/app/http/validators/cms/article";
import { AboutSchema, PlacementSchema } from "~/app/http/validators/cms/placement";
import { ArticleViewModel } from "~/app/http/view-models/cms/articles";
import { PlacementViewModel } from "~/app/http/view-models/cms/placement";
import { TAGS } from "~/app/initializers/cache";
import jobs from "~/app/jobs";
import { isPublishedAt } from "~/app/models/post-values";
import { checkTeaser } from "~/app/services/share";
import { CMSArticlesActionView, CMSArticlesIndexView } from "~/resources/views/cms/articles";
import routes from "~/routes/web";

/**
 * CMS article CRUD. Read screens answer with rendered HTML while mutating actions answer
 * with See Other redirects, so a reload never repeats the write.
 */
export default createController(routes.cms.articles, {
	/**
	 * The CMS route group enforces authentication, and each action keeps its own guard so
	 * direct access or a misconfigured mount still redirects.
	 */
	middleware: [],

	actions: {
		/**
		 * Lists every article, preview included, so editors see scheduled work. The `preview`
		 * flag follows `isPublishedAt`: `null` and past timestamps count as published,
		 * future timestamps as preview.
		 *
		 * @param ctx Request context carrying the database.
		 * @returns SSR view response for the article listing page.
		 */
		index: async (ctx) => {
			let articles = await ctx.models.articles.findAll({ includePreview: true });
			let sources: Array<ArticleViewModel.SourceIndexItem> = articles.map((article) => ({
				id: article.id,
				title: article.meta.title,
				slug: article.meta.slug,
				preview: !isPublishedAt(article.published_at),
				publishedAt: article.published_at,
				teaser: article.meta.teaser ?? undefined,
				excerpt: article.meta.excerpt ?? undefined,
			}));
			let items = ArticleViewModel.index({ items: sources });

			return ctx.render(CMSArticlesIndexView, { items });
		},

		/**
		 * Unauthenticated callers go to login, and saves answer See Other so a reload never
		 * repeats the write. A teaser too long for X re-renders the form as submitted with 422.
		 *
		 * @param ctx Request context carrying the submitted form data and the database.
		 * @returns Redirect response to login, index, or the edit page for the created article.
		 */
		create: async (ctx) => {
			let user = getAuthUser();
			if (!user)
				return redirect(routes.auth.login.index.href(), { status: redirect.Status.SeeOther });

			let result = await validate(ctx.get(FormData), ArticleSchema);
			succeeded(result, "Invalid article form data");
			let placement = await validate(ctx.get(FormData), PlacementSchema);
			succeeded(placement, "Invalid article placement");
			let about = await validate(ctx.get(FormData), AboutSchema);
			succeeded(about, "Invalid article reference");
			let input = ArticleViewModel.input({ data: result.data });
			let teaser = checkTeaser({
				kind: "article",
				title: input.meta.title,
				teaser: input.meta.teaser,
			});
			if (isFailure(teaser)) {
				let rejected = ArticleViewModel.rejected({
					data: result.data,
					teaserError: teaser.error.message,
				});
				return ctx.render(
					CMSArticlesActionView,
					{
						...rejected,
						placement: PlacementViewModel.form(
							await ctx.models.topics.findAll(),
							PlacementViewModel.submitted(placement.data),
						),
						about: PlacementViewModel.submittedAbout(about.data),
					},
					{ status: 422 },
				);
			}

			let saved = await ctx.models.articles.create({
				author_id: user.id,
				published_at: input.published_at,
				meta: {
					...input.meta,
					teaser: teaser.data,
					...PlacementViewModel.input(placement.data),
					...PlacementViewModel.aboutInput(about.data),
				},
			});

			if (isFailure(saved))
				return redirect(routes.cms.articles.index.href(), { status: redirect.Status.SeeOther });

			let created = saved.data;

			await ctx.jobs.enqueue(jobs.webmentions.send, { postId: created.id });
			await ctx.jobs.enqueue(jobs.activityPub.publish, {
				postId: created.id,
				changedAt: new Date().toISOString(),
			});

			flashToast("Article created");
			return redirect(routes.cms.articles.edit.href({ id: created.id }), {
				status: redirect.Status.SeeOther,
			});
		},

		/**
		 * A malformed action URL carrying no id lands the editor back on the index, keeping the
		 * CMS flow resilient.
		 *
		 * @param ctx Request context carrying the route params and the database.
		 * @returns Redirect response to the CMS article index.
		 */
		destroy: async (ctx) => {
			let id = ctx.params.id;
			if (!id)
				return redirect(routes.cms.articles.index.href(), { status: redirect.Status.SeeOther });

			let article = await ctx.models.articles.find(id);

			let destroyed = await ctx.models.articles.tombstone(id);
			if (destroyed) {
				await ctx.jobs.enqueue(jobs.webmentions.send, { postId: id });
				await ctx.jobs.enqueue(jobs.activityPub.publish, {
					postId: id,
					changedAt: new Date().toISOString(),
				});
			}

			if (article) ctx.cache.purgeLater(TAGS.post("articles", article.meta.slug));
			if (destroyed) flashToast("Article deleted");

			return redirect(routes.cms.articles.index.href(), { status: redirect.Status.SeeOther });
		},

		/**
		 * An unknown id renders a 404 view inside the CMS shell so editors keep their context
		 * and learn immediately that the record is gone.
		 *
		 * @param ctx Request context carrying the route params and the database.
		 * @returns SSR view response for edit form or not-found state.
		 */
		edit: async (ctx) => {
			let id = ctx.params.id;
			let article = id ? await ctx.models.articles.find(id) : null;

			let topics = await ctx.models.topics.findAll();
			if (!article) {
				let viewProps = ArticleViewModel.notFound({ id });
				return ctx.render(
					CMSArticlesActionView,
					{
						...viewProps,
						placement: PlacementViewModel.form(topics),
						about: PlacementViewModel.about(),
					},
					{ status: 404 },
				);
			}

			let source: ArticleViewModel.SourceEditItem = {
				id: article.id,
				title: article.meta.title,
				slug: article.meta.slug,
				locale: article.meta.locale,
				excerpt: article.meta.excerpt,
				teaser: article.meta.teaser ?? undefined,
				canonical_url: article.meta.canonical_url,
				content: article.meta.content,
				published_at: article.published_at,
			};
			let viewProps = ArticleViewModel.edit({ article: source });

			return ctx.render(CMSArticlesActionView, {
				...viewProps,
				placement: PlacementViewModel.form(topics, PlacementViewModel.values(article.meta)),
				about: PlacementViewModel.about(article.meta),
			});
		},

		/**
		 * @returns SSR view response for the empty article form.
		 */
		async new(ctx) {
			let viewProps = ArticleViewModel.new({});

			return ctx.render(CMSArticlesActionView, {
				...viewProps,
				placement: PlacementViewModel.form(await ctx.models.topics.findAll()),
				about: PlacementViewModel.about(),
			});
		},

		/**
		 * A missing user or id sends the editor back to the index, an unknown id renders the 404
		 * state in place, and a teaser too long for X re-renders the form as submitted with 422.
		 *
		 * @param ctx Request context carrying the route params, form data, and the database.
		 * @returns Redirect response for success/guard paths or a 404 edit-state view.
		 */
		update: async (ctx) => {
			let user = getAuthUser();
			let id = ctx.params.id;
			if (!user || !id)
				return redirect(routes.cms.articles.index.href(), { status: redirect.Status.SeeOther });

			let result = await validate(ctx.get(FormData), ArticleSchema);
			succeeded(result, "Invalid article form data");
			let placement = await validate(ctx.get(FormData), PlacementSchema);
			succeeded(placement, "Invalid article placement");
			let about = await validate(ctx.get(FormData), AboutSchema);
			succeeded(about, "Invalid article reference");
			let input = ArticleViewModel.input({ data: result.data });
			let teaser = checkTeaser({
				kind: "article",
				title: input.meta.title,
				teaser: input.meta.teaser,
			});
			let topics = await ctx.models.topics.findAll();
			if (isFailure(teaser)) {
				let rejected = ArticleViewModel.rejected({
					id,
					data: result.data,
					teaserError: teaser.error.message,
				});
				return ctx.render(
					CMSArticlesActionView,
					{
						...rejected,
						placement: PlacementViewModel.form(
							topics,
							PlacementViewModel.submitted(placement.data),
						),
						about: PlacementViewModel.submittedAbout(about.data),
					},
					{ status: 422 },
				);
			}

			let previous = await ctx.models.articles.find(id);

			let updated = await ctx.models.articles.update(id, {
				author_id: user.id,
				published_at: input.published_at,
				meta: {
					...input.meta,
					teaser: teaser.data,
					...PlacementViewModel.input(placement.data),
					...PlacementViewModel.aboutInput(about.data),
				},
			});

			if (isFailure(updated)) {
				let viewProps = ArticleViewModel.notFound({ id });
				return ctx.render(
					CMSArticlesActionView,
					{
						...viewProps,
						placement: PlacementViewModel.form(topics),
						about: PlacementViewModel.about(),
					},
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
			ctx.cache.purgeLater(...[...slugs].map((slug) => TAGS.post("articles", slug)));
			flashToast("Article saved");

			return redirect(routes.cms.articles.edit.href({ id }), { status: redirect.Status.SeeOther });
		},
	},
});
