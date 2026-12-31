/**
 * GET /admin — the admin landing page: what may need an administrator, how much is registered,
 * who joined, how people signed in and which apps they use. Everything is read in parallel,
 * because nothing on the page depends on anything else.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import subjectAccess, { requireAdminArea } from "~/app/http/middleware/access";
import requireSecondStep from "~/app/http/middleware/require-second-step";
import requireSubject from "~/app/http/middleware/require-subject";
import { toChrome, toSubjectRow } from "~/app/http/view-models/admin";
import {
	describeMethodsPeriod,
	formatCount,
	toAppRows,
	toAttentionItem,
	toDailyChart,
	toMethodRow,
} from "~/app/http/view-models/dashboard";
import {
	countNewPeople,
	findAttention,
	newestPeople,
	rankApps,
	totalSignIns,
} from "~/app/services/dashboard";
import AdminLayout from "~/resources/layouts/admin";
import DashboardView from "~/resources/views/admin/dashboard";
import routes from "~/routes/web";

export default createAction(routes.admin.dashboard, {
	middleware: [requireSubject, subjectAccess, requireAdminArea, requireSecondStep],
	/**
	 * Renders the dashboard from one instant, so every list and chart agrees on what today is.
	 */
	handler: async (ctx) => {
		let now = Date.now();
		let [clients, subjects, activeSessions, attention, newPeople, signIns, apps, newest] =
			await Promise.all([
				ctx.models.clients.query().count(),
				ctx.models.subjects.query().count(),
				ctx.models.sessions.active().count(),
				findAttention(ctx.models, now),
				countNewPeople(ctx.db, now),
				totalSignIns(ctx.models, now),
				rankApps(ctx.db, ctx.models),
				newestPeople(ctx.models),
			]);

		let t = ctx.intl.t;
		let format = (count: number) => formatCount(ctx, count);

		let chrome = toChrome(ctx, {
			documentTitle: t("admin.dashboard.documentTitle"),
			heading: t("admin.dashboard.title"),
			description: t("admin.dashboard.description"),
			section: "dashboard",
		});

		return ctx.render(
			<AdminLayout assets={ctx.assets} chrome={chrome}>
				<DashboardView
					attention={{
						title: t("admin.dashboard.attention.title"),
						empty: t("admin.dashboard.attention.empty"),
						items: attention.map((item) => toAttentionItem(ctx, item)),
					}}
					charts={[
						toDailyChart(ctx, "people", newPeople),
						toDailyChart(ctx, "signIns", signIns.accepted),
						toDailyChart(ctx, "refused", signIns.refused),
					]}
					methods={{
						title: t("admin.dashboard.methods.title"),
						description: describeMethodsPeriod(ctx, signIns.accepted),
						empty: t("admin.dashboard.methods.empty"),
						columns: {
							method: t("admin.dashboard.methods.columns.method"),
							accepted: t("admin.dashboard.methods.columns.accepted"),
							refused: t("admin.dashboard.methods.columns.refused"),
						},
						rows: signIns.methods.map((total) => toMethodRow(ctx, total)),
					}}
					apps={{
						title: t("admin.dashboard.apps.title"),
						description: t("admin.dashboard.apps.description"),
						empty: t("admin.dashboard.apps.empty"),
						rows: toAppRows(ctx, apps),
					}}
					people={{
						title: t("admin.dashboard.people.title"),
						all: t("admin.dashboard.people.all"),
						allHref: routes.admin.subjects.href(),
						rows: newest.map((subject) => toSubjectRow(subject, ctx.locale)),
					}}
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
				/>
			</AdminLayout>,
		);
	},
});
