/**
 * GET /admin/clients/:clientId/audit — what happened in one app and to its registration. It keeps
 * answering after the app is deleted, for as long as an entry names it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import defaultHandler from "~/app/http/controllers/default-handler";
import subjectAccess, { requireAdminArea } from "~/app/http/middleware/access";
import requireSecondStep from "~/app/http/middleware/require-second-step";
import requireSubject from "~/app/http/middleware/require-subject";
import { auditPage } from "~/app/http/responses/audit-page";
import routes from "~/routes/web";

export default createAction(routes.admin.clientAudit, {
	middleware: [requireSubject, subjectAccess, requireAdminArea, requireSecondStep],
	/** Renders the log of one app, under its own page while it has one. */
	handler: async (ctx) => {
		let t = ctx.intl.t;
		let { clientId } = ctx.params;
		let client = await ctx.models.clients.find(clientId);

		if (client) {
			let { name } = client;
			return await auditPage(ctx, {
				clientId,
				documentTitle: t("admin.audit.about.documentTitle", { name }),
				description: t("admin.audit.about.client", { name }),
				section: "clients",
				parents: [
					{ label: t("admin.clients.title"), href: routes.admin.clients.index.href() },
					{ label: name, href: routes.admin.client.index.href({ clientId }) },
				],
			});
		}

		if ((await ctx.models.auditEvents.countMatching({ clientIds: [clientId] })) === 0) {
			return defaultHandler(ctx);
		}
		let names = await ctx.models.auditEvents.deletedClientNames([clientId]);
		let name = names.get(clientId) ?? t("admin.audit.deleted.app");
		return await auditPage(ctx, {
			clientId,
			documentTitle: t("admin.audit.about.documentTitle", { name }),
			description: t("admin.audit.about.deletedClient", { name }),
			section: "audit",
			parents: [{ label: t("admin.audit.title"), href: routes.admin.audit.href() }],
		});
	},
});
