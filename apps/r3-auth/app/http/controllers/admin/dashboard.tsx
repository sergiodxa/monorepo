/**
 * GET /admin — the admin landing page: how many clients are registered, how many
 * subjects exist, and how many sessions have not expired. The three counts are read in
 * parallel because none of them depends on another.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import subjectAccess, { requireAdminArea } from "~/app/http/middleware/access";
import requireSecondStep from "~/app/http/middleware/require-second-step";
import requireSubject from "~/app/http/middleware/require-subject";
import { toChrome } from "~/app/http/view-models/admin";
import DashboardView from "~/resources/views/admin/dashboard";
import routes from "~/routes/web";

export default createAction(routes.admin.dashboard, {
	middleware: [requireSubject, subjectAccess, requireAdminArea, requireSecondStep],
	/**
	 * Renders the three aggregate counts that describe the server's size and liveness.
	 */
	handler: async (ctx) => {
		let [clients, subjects, activeSessions] = await Promise.all([
			ctx.models.clients.query().count(),
			ctx.models.subjects.query().count(),
			ctx.models.sessions.active().count(),
		]);

		let t = ctx.intl.t;
		/** Groups a large count the way the reader's language writes it. */
		let format = (count: number) => new Intl.NumberFormat(ctx.locale).format(count);

		let chrome = toChrome(ctx, {
			documentTitle: t("admin.dashboard.documentTitle"),
			heading: t("admin.dashboard.title"),
			description: t("admin.dashboard.description"),
			section: "dashboard",
		});

		return ctx.render(
			<DashboardView
				assets={ctx.assets}
				chrome={chrome}
				stats={[
					{
						label: t("admin.dashboard.stats.clients.label"),
						value: format(clients),
						description: t("admin.dashboard.stats.clients.description"),
						href: routes.admin.clients.index.href(),
					},
					{
						label: t("admin.dashboard.stats.subjects.label"),
						value: format(subjects),
						description: t("admin.dashboard.stats.subjects.description"),
						href: routes.admin.subjects.href(),
					},
					{
						label: t("admin.dashboard.stats.sessions.label"),
						value: format(activeSessions),
						description: t("admin.dashboard.stats.sessions.description"),
					},
				]}
			/>,
		);
	},
});
