/**
 * GET /admin/audit/visits/:visitId — everything done in one visit, oldest first. A long one goes on
 * as it is scrolled, each time by asking for the next part of its entries alone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import defaultHandler from "~/app/http/controllers/default-handler";
import subjectAccess, { requireAdminArea } from "~/app/http/middleware/access";
import requireSecondStep from "~/app/http/middleware/require-second-step";
import requireSubject from "~/app/http/middleware/require-subject";
import { isPart, nextPart, pageUrl } from "~/app/http/responses/list-part";
import { toChrome } from "~/app/http/view-models/admin";
import { toAuditVisit } from "~/app/http/view-models/audit";
import AdminLayout from "~/resources/layouts/admin";
import AuditVisitView, { VisitPart } from "~/resources/views/admin/audit-visit-page";
import routes from "~/routes/web";

/** How many entries load at a time. */
const VISIT_PAGE_SIZE = 50;

/** The parameter naming the entry the list goes on from. */
const AFTER_PARAM = "after";

export default createAction(routes.admin.auditVisit, {
	middleware: [requireSubject, subjectAccess, requireAdminArea, requireSecondStep],
	/** Renders the visit, or only its next entries when the ones before them ask for more. */
	handler: async (ctx) => {
		let t = ctx.intl.t;
		let { visitId } = ctx.params;
		let { auditEvents } = ctx.models;
		let after = ctx.url.searchParams.get(AFTER_PARAM) ?? "";

		let [{ visits }, { entries, next }] = await Promise.all([
			auditEvents.visits(1, { visitId }),
			auditEvents.visitEntries(visitId, VISIT_PAGE_SIZE, after),
		]);
		let [found] = visits;
		if (!found || entries.length === 0) return defaultHandler(ctx);

		let visit = await toAuditVisit(ctx, { ...found, entries });
		let part = (
			<VisitPart
				intl={ctx.intl}
				rows={visit.rows}
				later={nextPart(pageUrl(ctx.url), AFTER_PARAM, next)}
				labels={{ refused: t("admin.audit.refused"), later: t("admin.audit.visit.later") }}
			/>
		);
		if (isPart(ctx.url)) return await ctx.render(part);

		return await ctx.render(
			<AdminLayout
				assets={ctx.assets}
				chrome={toChrome(ctx, {
					documentTitle: t("admin.audit.visit.documentTitle"),
					heading: t("admin.audit.visit.title"),
					description: t("admin.audit.visit.description"),
					section: "audit",
					parents: [{ label: t("admin.audit.title"), href: routes.admin.audit.href() }],
				})}
			>
				<AuditVisitView intl={ctx.intl} visit={visit}>
					{part}
				</AuditVisitView>
			</AdminLayout>,
		);
	},
});
