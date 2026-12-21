/**
 * GET /admin/subjects/:subjectId/audit — what one person did and what was done to their account. It
 * keeps answering after the account is deleted, for as long as an entry names it.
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
import { accountNumber } from "~/app/services/account-number";
import routes from "~/routes/web";

export default createAction(routes.admin.subjectAudit, {
	middleware: [requireSubject, subjectAccess, requireAdminArea, requireSecondStep],
	/** Renders the log of one person, under their own page while they have one. */
	handler: async (ctx) => {
		let t = ctx.intl.t;
		let { subjectId } = ctx.params;
		let subject = await ctx.models.subjects.find(subjectId);

		if (subject) {
			let name = subject.display_name;
			return await auditPage(ctx, {
				subjectId,
				documentTitle: t("admin.audit.about.documentTitle", { name }),
				description: t("admin.audit.about.subject", { name }),
				section: "subjects",
				parents: [
					{ label: t("admin.subjects.title"), href: routes.admin.subjects.href() },
					{ label: name, href: routes.admin.subject.index.href({ subjectId }) },
				],
			});
		}

		if ((await ctx.models.auditEvents.countMatching({ subjectId })) === 0) {
			return defaultHandler(ctx);
		}
		let number = accountNumber(subjectId);
		return await auditPage(ctx, {
			subjectId,
			documentTitle: t("admin.audit.about.documentTitle", {
				name: t("admin.audit.deleted.account"),
			}),
			description: t("admin.audit.about.deletedSubject", { number }),
			section: "audit",
			parents: [{ label: t("admin.audit.title"), href: routes.admin.audit.href() }],
		});
	},
});
