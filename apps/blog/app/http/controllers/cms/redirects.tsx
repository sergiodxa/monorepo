/**
 * CMS controller for URL redirect rules backed by the REDIRECTS KV namespace. It renders the
 * index and creation form and handles create and destroy actions, normalizing and URI-encoding
 * source paths so nested paths survive as route params.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { succeeded } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createController } from "remix/router";

import { flashToast } from "~/app/http/toast";
import { RedirectSchema } from "~/app/http/validators/cms/redirect";
import { Redirect } from "~/app/models/redirect";
import { createRedirectsService } from "~/app/services/redirects";
import { CMSRedirectsIndexView, CMSRedirectsNewView } from "~/resources/views/cms/redirects";
import routes from "~/routes/web";

/**
 * CMS redirect CRUD backed by the REDIRECTS KV namespace. Auth and CMS scoping are resolved
 * by higher-level route composition before these actions execute.
 */
export default createController(routes.cms.redirects, {
	/**
	 * Every action runs under the globally applied middleware alone and resolves redirect
	 * persistence through the redirects service.
	 */
	middleware: [],

	actions: {
		/**
		 * Redirect sources are URI-encoded when building `deleteAction` so nested paths like
		 * `/docs/getting-started` survive as a single route param.
		 *
		 * @returns SSR HTML view model for the CMS redirects listing page.
		 */
		index: async (ctx) => {
			let redirects = await createRedirectsService().findAll();
			let items: Array<CMSRedirectsIndexView.Item> = redirects.map((item) => ({
				from: item.from,
				to: item.to,
				status: item.status,
				deleteAction: routes.cms.redirects.destroy.href({ id: encodeURIComponent(item.from) }),
			}));

			return ctx.render(CMSRedirectsIndexView, { url: ctx.url, items });
		},

		/**
		 * Invalid payloads fail fast through `succeeded(...)`, while a blank or non-normalizable
		 * path counts as a recoverable UX error and returns to the creation form.
		 *
		 * @param ctx - Request context providing form data extraction and params.
		 * @returns See Other redirect to `new` on missing paths, otherwise `index`.
		 */
		create: async (ctx) => {
			let result = await validate(ctx.get(FormData), RedirectSchema);
			succeeded(result, "Invalid redirect form data");

			let from = Redirect.normalizePath(result.data.from);
			let to = result.data.to;
			let status = Number(result.data.status) as Redirect.Status;

			if (!from || !to) {
				return redirect(routes.cms.redirects.new.href(), { status: redirect.Status.SeeOther });
			}

			await createRedirectsService().upsert({ from, to, status });
			flashToast("Redirect created");
			return redirect(routes.cms.redirects.index.href(), { status: redirect.Status.SeeOther });
		},

		/**
		 * A malformed or empty `:id` resolves to a plain redirect, so delete links stay idempotent
		 * and a decoding failure ends as a harmless navigation.
		 *
		 * @param ctx - Request context exposing route params.
		 * @returns See Other redirect to the redirects index in all cases.
		 */
		destroy: async (ctx) => {
			let from = getRedirectFromParam(ctx.params.id);
			if (!from)
				return redirect(routes.cms.redirects.index.href(), { status: redirect.Status.SeeOther });

			await createRedirectsService().destroy(from);
			flashToast("Redirect deleted");
			return redirect(routes.cms.redirects.index.href(), { status: redirect.Status.SeeOther });
		},

		/**
		 * The live redirect count is informational and helps operators gauge namespace usage
		 * while creating rules.
		 *
		 * @returns SSR HTML view model for the CMS "New redirect" page.
		 */
		new: async (ctx) => {
			let redirects = await createRedirectsService().findAll();
			let count = redirects.length === 1 ? "1 redirect" : `${String(redirects.length)} redirects`;
			return ctx.render(CMSRedirectsNewView, {
				title: "New redirect",
				description: `Send an old path to a new address. The site has ${count} so far.`,
				action: routes.cms.redirects.index.href(),
			});
		},
	},
});

/**
 * Returns `null` when no usable path can be produced, so callers can short-circuit
 * destructive operations.
 *
 * @param id - URI-encoded redirect source path captured from `:id`.
 * @returns Normalized path string when valid, otherwise `null`.
 */
function getRedirectFromParam(id: string | undefined) {
	if (!id) return null;
	return Redirect.normalizePath(decodeURIComponent(id));
}
