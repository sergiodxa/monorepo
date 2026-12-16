/**
 * GET/POST /admin/clients — one page of registered relying parties, and the deletion a
 * row's confirmation posts.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { badRequest } from "@sdxc/http/response/json";
import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createController } from "remix/router";

import subjectAccess, { requireAdminArea } from "~/app/http/middleware/access";
import requireSecondStep from "~/app/http/middleware/require-second-step";
import requireSubject from "~/app/http/middleware/require-subject";
import { ClientsIntentSchema } from "~/app/http/validators/admin";
import {
	PAGE_SIZE,
	readPageNumber,
	toChrome,
	toClientRow,
	toDeleteClientCopy,
	toPagination,
} from "~/app/http/view-models/admin";
import abilities from "~/app/policies/abilities";
import ClientsView from "~/resources/views/admin/clients";
import routes from "~/routes/web";

export default createController(routes.admin.clients, {
	middleware: [requireSubject, subjectAccess, requireAdminArea, requireSecondStep],
	actions: {
		/** GET /admin/clients — renders one page of clients with their row actions. */
		index: async (ctx) => {
			let page = readPageNumber(ctx.url);

			let [clients, totalCount] = await Promise.all([
				ctx.models.clients.page({ limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE }),
				ctx.models.clients.query().count(),
			]);

			let chrome = toChrome(ctx, {
				documentTitle: ctx.intl.t("admin.clients.documentTitle"),
				heading: ctx.intl.t("admin.clients.title"),
				description: ctx.intl.t("admin.clients.description"),
				section: "clients",
			});

			return ctx.render(
				<ClientsView
					assets={ctx.assets}
					chrome={chrome}
					createHref={routes.admin.clientNew.index.href()}
					clients={clients.map((client) => ({
						...toClientRow(
							client,
							ctx.locale,
							ctx.access.decide(abilities.admin.client, { client }),
						),
						confirmation: toDeleteClientCopy(ctx, client.name),
					}))}
					pagination={toPagination(ctx.url, page, totalCount, {
						label: ctx.intl.t("admin.pagination.label"),
						previous: ctx.intl.t("admin.pagination.previous"),
						next: ctx.intl.t("admin.pagination.next"),
					})}
					labels={{
						empty: {
							title: ctx.intl.t("admin.clients.empty.title"),
							description: ctx.intl.t("admin.clients.empty.description"),
						},
						create: ctx.intl.t("admin.clients.actions.create"),
						readOnly: ctx.intl.t("admin.clients.readOnly"),
						columns: {
							name: ctx.intl.t("admin.clients.table.name"),
							createdAt: ctx.intl.t("admin.clients.table.createdAt"),
							actions: ctx.intl.t("admin.clients.table.actions"),
						},
						actions: {
							edit: ctx.intl.t("admin.clients.actions.edit"),
							delete: ctx.intl.t("admin.clients.actions.delete"),
							more: ctx.intl.t("admin.clients.actions.more"),
						},
					}}
				/>,
			);
		},

		/**
		 * POST /admin/clients — deletes the client a row's confirmation named. The id comes
		 * from the body, so the check runs here once it validates; a refused one changes
		 * nothing and lands back on the list.
		 */
		action: async (ctx) => {
			let result = await validate(ctx.formData, ClientsIntentSchema);
			if (isFailure(result)) {
				ctx.log.warn("admin.client.intent_invalid");
				return badRequest({ error: "invalid_intent" });
			}

			let { clientId } = result.data;
			ctx.log.set({ client: { id: clientId } });

			let allowed = ctx.access.authorize(abilities.admin.client.delete, {
				client: { id: clientId },
			});
			if (isFailure(allowed)) {
				return redirect(routes.admin.clients.index.href(), { status: redirect.Status.SeeOther });
			}

			await ctx.models.grants.deleteByClientId(clientId);
			await ctx.models.clients.delete(clientId);

			ctx.log.note("admin.client.deleted");

			return redirect(routes.admin.clients.index.href(), { status: redirect.Status.SeeOther });
		},
	},
});
