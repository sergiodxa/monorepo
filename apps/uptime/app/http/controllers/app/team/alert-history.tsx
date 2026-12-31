/**
 * Alert history page controller. Requires `requireUser` + `requireTeam`. Reads as an incident
 * log: newest delivery first, what happened to which monitor, and whether the notice went out,
 * narrowed by event and delivery facets held in the URL so a filtered view is a link.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import appShellData from "~/app/http/middleware/app-shell-data";
import { getViewer } from "~/app/http/middleware/auth";
import requireTeam from "~/app/http/middleware/require-team";
import requireUser from "~/app/http/middleware/require-user";
import AppShell from "~/resources/layouts/app-shell";
import DocumentLayout from "~/resources/layouts/document";
import AlertHistoryView, { HISTORY_LIMIT } from "~/resources/views/alerts/history";
import routes from "~/routes/web";

/** GET /app/:team/alert-history — the team's alert delivery history. */
export default createAction(routes.app.team.alerts.history, {
	middleware: [requireUser, requireTeam, appShellData()],
	handler: async (ctx) => {
		let viewer = getViewer();
		if (!viewer) throw new Error("requireUser must run before this handler");

		let alerts = await ctx.models.alerts.inTeam(ctx.team.id).orderBy("created_at", "desc").all();
		let events = await ctx.models.alertEvents.latestForAlerts(
			alerts.map((alert) => alert.id),
			HISTORY_LIMIT,
		);

		let t = ctx.intl.t;
		let team = { team: ctx.team.slug };
		return ctx.render(
			<DocumentLayout
				assets={ctx.assets}
				title={`${ctx.team.name} · ${t("page.alertHistory.header.title")}`}
			>
				<AppShell
					team={ctx.team}
					currentPath={ctx.url.pathname}
					teams={ctx.teams}
					viewer={viewer}
					isAdmin={ctx.membership.role === "admin"}
					intl={ctx.intl}
					heading={t("page.alertHistory.header.title")}
					description={
						events.length > 0
							? t("page.alertHistory.header.description", { limit: HISTORY_LIMIT })
							: undefined
					}
					breadcrumbs={[
						{
							label: t("page.alertHistory.breadcrumbs.alerts"),
							href: routes.app.team.alerts.index.href(team),
						},
					]}
				>
					<AlertHistoryView
						alerts={alerts}
						events={events}
						team={ctx.team}
						url={ctx.url}
						intl={ctx.intl}
						locale={ctx.locale}
					/>
				</AppShell>
			</DocumentLayout>,
		);
	},
});
