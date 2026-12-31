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
import { deleteClient } from "~/app/services/delete-client";
import AdminLayout from "~/resources/layouts/admin";
import ClientsView from "~/resources/views/admin/clients";
import { NewClientLink } from "~/resources/views/admin/page-actions";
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

			let createHref = routes.admin.clientNew.index.href();
			let createLabel = ctx.intl.t("admin.clients.actions.create");

			return ctx.render(
				<AdminLayout
					assets={ctx.assets}
					chrome={chrome}
					actions={clients.length > 0 && <NewClientLink href={createHref} label={createLabel} />}
				>
					<ClientsView
						createHref={createHref}
						clients={clients.map((client) => ({
							...toClientRow(
								client,
								ctx.locale,
								ctx.access.decide(abilities.admin.client, { client }),
							),
							confirmation: toDeleteClientCopy(ctx, client.name),
						}))}
						pagination={toPagination(ctx, page, totalCount)}
						labels={{
							empty: {
								title: ctx.intl.t("admin.clients.empty.title"),
								description: ctx.intl.t("admin.clients.empty.description"),
							},
							create: createLabel,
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
					/>
				</AdminLayout>,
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

			let deleted = await deleteClient(ctx.models, clientId);
			if (deleted) ctx.audit.admin("client.deleted", { clientId, details: { name: deleted.name } });

			ctx.log.note("admin.client.deleted");

			return redirect(routes.admin.clients.index.href(), { status: redirect.Status.SeeOther });
		},
	},
});
