/**
 * CMS controller for glossary-term CRUD. It renders index and edit/new HTML views and
 * handles create, update, and destroy actions, validating form data with the glossary
 * schema, deriving slugs from the term via `slugify`, and using 303 redirects.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { isFailure, succeeded } from "@sdxc/result";
import { slugify } from "@sdxc/strings";
import { validate } from "@sdxc/validate";
import { createController } from "remix/router";

import { getAuthUser } from "~/app/http/middleware/auth";
import { flashToast } from "~/app/http/toast";
import { GlossarySchema } from "~/app/http/validators/cms/glossary";
import { CMSGlossaryActionView, CMSGlossaryIndexView } from "~/resources/views/cms/glossary";
import routes from "~/routes/web";

/**
 * CMS glossary CRUD. `ctx.models.glossary` is the data boundary, and every action answers with an
 * HTML view or a 303 redirect.
 */
export default createController(routes.cms.glossary, {
	/**
	 * Each action enforces its own auth and redirect contract.
	 */
	middleware: [],

	actions: {
		/**
		 * Every stored term is listed with its definition and public anchor, each row carrying its
		 * own edit and delete endpoint.
		 *
		 * @param ctx Request context carrying the database.
		 * @returns CMS glossary index view response.
		 */
		index: async (ctx) => {
			let glossary = await ctx.models.glossary.findAll();
			let items = glossary.map((item) => ({
				id: item.id,
				term: item.meta.term,
				slug: item.meta.slug,
				definition: item.meta.definition,
				createdAt: item.created_at,
				href: routes.cms.glossary.edit.href({ id: item.id }),
				publicHref: `${routes.glossary.href()}#${item.meta.slug}`,
				deleteAction: routes.cms.glossary.destroy.href({ id: item.id }),
			}));

			return ctx.render(CMSGlossaryIndexView, { url: ctx.url, items });
		},

		/**
		 * An omitted `slug` is derived from `term` via `slugify`, so every term keeps a stable
		 * anchor on the public glossary page.
		 * @param ctx Request context containing `FormData` and database bindings.
		 * @returns Redirect to login, index fallback, or the created term edit route.
		 */
		create: async (ctx) => {
			let user = getAuthUser();
			if (!user)
				return redirect(routes.auth.login.index.href(), { status: redirect.Status.SeeOther });

			let result = await validate(ctx.get(FormData), GlossarySchema);
			succeeded(result, "Invalid glossary form data");

			let saved = await ctx.models.glossary.create({
				author_id: user.id,
				meta: {
					term: result.data.term,
					title: result.data.title,
					slug: result.data.slug || slugify(result.data.term),
					definition: result.data.definition,
				},
			});

			if (isFailure(saved))
				return redirect(routes.cms.glossary.index.href(), { status: redirect.Status.SeeOther });

			let created = saved.data;

			flashToast("Term created");
			return redirect(routes.cms.glossary.edit.href({ id: created.id }), {
				status: redirect.Status.SeeOther,
			});
		},

		/**
		 * @param ctx Request context with route params and database bindings.
		 * @returns 303 redirect to glossary index, even when `id` is missing.
		 */
		destroy: async (ctx) => {
			let id = ctx.params.id;
			if (!id)
				return redirect(routes.cms.glossary.index.href(), { status: redirect.Status.SeeOther });

			if (await ctx.models.glossary.tombstone(id)) flashToast("Term deleted");
			return redirect(routes.cms.glossary.index.href(), { status: redirect.Status.SeeOther });
		},

		/**
		 * An absent or unknown `id` answers with a 404 form view in "new" mode so editors stay
		 * inside the CMS shell.
		 * @param ctx Request context with route params and database bindings.
		 * @returns Edit form view for an existing term, or a 404 fallback form response.
		 */
		edit: async (ctx) => {
			let id = ctx.params.id;
			let glossary = id ? await ctx.models.glossary.find(id) : null;

			if (!glossary) {
				let viewProps = {
					title: "Term not found",
					description: `Term ${id} was not found. Create it again below.`,
					mode: "new",
					action: routes.cms.glossary.index.href(),
					submitLabel: "Create term",
					values: { term: "", title: "", slug: "", definition: "" },
				} satisfies CMSGlossaryActionView.Props;

				return ctx.render(CMSGlossaryActionView, viewProps, { status: 404 });
			}

			let viewProps = {
				title: glossary.meta.term,
				description: `Listed at ${routes.glossary.href()}#${glossary.meta.slug}.`,
				mode: "edit",
				action: routes.cms.glossary.update.href({ id: glossary.id }),
				submitLabel: "Save term",
				deleteAction: routes.cms.glossary.destroy.href({ id: glossary.id }),
				publicHref: `${routes.glossary.href()}#${glossary.meta.slug}`,
				values: {
					term: glossary.meta.term ?? "",
					title: glossary.meta.title ?? "",
					slug: glossary.meta.slug ?? "",
					definition: glossary.meta.definition ?? "",
				},
			} satisfies CMSGlossaryActionView.Props;

			return ctx.render(CMSGlossaryActionView, viewProps);
		},

		/**
		 * The description carries the current glossary size to give operators context while they
		 * add a term.
		 *
		 * @param ctx Request context with database bindings.
		 * @returns CMS glossary creation form view.
		 */
		new: async (ctx) => {
			let total = (await ctx.models.glossary.findAll()).length;
			let viewProps = {
				title: "New term",
				description: `The glossary holds ${String(total)} terms.`,
				mode: "new",
				action: routes.cms.glossary.index.href(),
				submitLabel: "Create term",
				values: { term: "", title: "", slug: "", definition: "" },
			} satisfies CMSGlossaryActionView.Props;

			return ctx.render(CMSGlossaryActionView, viewProps);
		},

		/**
		 * Missing auth or `id` sends the editor back to the index, while an update against an
		 * unknown record answers with the 404 form view.
		 * @param ctx Request context containing auth state, params, form data, and database.
		 * @returns Redirect back to edit page, index fallback, or 404 form view when update target is missing.
		 */
		update: async (ctx) => {
			let user = getAuthUser();
			let id = ctx.params.id;
			if (!user || !id)
				return redirect(routes.cms.glossary.index.href(), { status: redirect.Status.SeeOther });

			let result = await validate(ctx.get(FormData), GlossarySchema);
			succeeded(result, "Invalid glossary form data");

			let updated = await ctx.models.glossary.update(id, {
				author_id: user.id,
				meta: {
					term: result.data.term,
					title: result.data.title,
					slug: result.data.slug || slugify(result.data.term),
					definition: result.data.definition,
				},
			});

			if (isFailure(updated)) {
				let viewProps = {
					title: "Term not found",
					description: `Term ${id} was not found. Create it again below.`,
					mode: "new",
					action: routes.cms.glossary.index.href(),
					submitLabel: "Create term",
					values: { term: "", title: "", slug: "", definition: "" },
				} satisfies CMSGlossaryActionView.Props;

				return ctx.render(CMSGlossaryActionView, viewProps, { status: 404 });
			}

			flashToast("Term saved");
			return redirect(routes.cms.glossary.edit.href({ id }), { status: redirect.Status.SeeOther });
		},
	},
});
