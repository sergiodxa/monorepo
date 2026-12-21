/**
 * GET /admin/audit — everything that people, admins, commands and this server did in the last 90
 * days, filtered by `?q=` for a person and `?app=` for apps.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import subjectAccess, { requireAdminArea } from "~/app/http/middleware/access";
import requireSecondStep from "~/app/http/middleware/require-second-step";
import requireSubject from "~/app/http/middleware/require-subject";
import { auditPage } from "~/app/http/responses/audit-page";
import routes from "~/routes/web";

export default createAction(routes.admin.audit, {
	middleware: [requireSubject, subjectAccess, requireAdminArea, requireSecondStep],
	/** Renders the whole log. */
	handler: async (ctx) => {
		return await auditPage(ctx, {
			documentTitle: ctx.intl.t("admin.audit.documentTitle"),
			description: ctx.intl.t("admin.audit.description"),
			section: "audit",
		});
	},
});
