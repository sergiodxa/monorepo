/**
 * Alerts list controller. Requires `requireUser` + `requireTeam`. Each row opens the alert's
 * edit form, says where it delivers and how often it may repeat, and marks a channel whose
 * destination stopped existing, so a broken alert is found before the next outage.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { BellPlusIcon, RotateCcwClockIcon } from "@sdxc/icons";
import { LinkButton } from "@sdxc/ui";
import { createAction } from "remix/router";
import { Session } from "remix/session";

import appShellData from "~/app/http/middleware/app-shell-data";
import { getViewer } from "~/app/http/middleware/auth";
import requireTeam from "~/app/http/middleware/require-team";
import requireUser from "~/app/http/middleware/require-user";
import { MAX_ALERTS_PER_TEAM } from "~/app/models/alerts";
import { listScopeMonitors } from "~/app/services/scope-monitors";
import AppShell from "~/resources/layouts/app-shell";
import DocumentLayout from "~/resources/layouts/document";
import AlertListView from "~/resources/views/alerts/list";
import routes from "~/routes/web";

/** The flash the create, update and delete actions leave for the list they redirect to. */
interface Toast {
	intent: "success" | "error";
	message: string;
}

/** GET /app/:team/alerts — the team's alerts list. */
export default createAction(routes.app.team.alerts.index, {
	middleware: [requireUser, requireTeam, appShellData()],
	handler: async (ctx) => {
		let viewer = getViewer();
		if (!viewer) throw new Error("requireUser must run before this handler");

		let alerts = await ctx.models.alerts.inTeam(ctx.team.id).orderBy("created_at", "desc").all();
		let atLimit = alerts.length >= MAX_ALERTS_PER_TEAM;
		let toast = ctx.get(Session)?.get("toast") as Toast | undefined;
		let team = { team: ctx.team.slug };

		let scopeGroups = await listScopeMonitors(ctx.models, ctx.team.id);

		return ctx.render(
			<DocumentLayout
				assets={ctx.assets}
				title={`${ctx.team.name} · ${ctx.intl.t("page.alerts.header.title")}`}
			>
				<AppShell
					team={ctx.team}
					currentPath={ctx.url.pathname}
					teams={ctx.teams}
					viewer={viewer}
					isAdmin={ctx.membership.role === "admin"}
					intl={ctx.intl}
					toast={toast}
					heading={ctx.intl.t("page.alerts.header.title")}
					breadcrumbs={[
						{
							label: ctx.intl.t("app.layout.sidebar.navigation.items.dashboard"),
							href: routes.app.team.dashboard.index.href(team),
						},
					]}
					description={
						atLimit
							? ctx.intl.t("page.alerts.limitReached", { limit: MAX_ALERTS_PER_TEAM })
							: undefined
					}
					actions={
						<LinkButton
							href={routes.app.team.alerts.history.href(team)}
							variant="outline"
							color="neutral"
						>
							<RotateCcwClockIcon size={16} strokeWidth={1.5} />
							{ctx.intl.t("page.alerts.header.action.history")}
						</LinkButton>
					}
					primaryAction={
						atLimit ? undefined : (
							<LinkButton href={routes.app.team.alerts.new.href(team)}>
								<BellPlusIcon size={16} strokeWidth={1.5} />
								{ctx.intl.t("page.alerts.header.action.create")}
							</LinkButton>
						)
					}
				>
					<AlertListView
						alerts={alerts}
						scopeGroups={scopeGroups}
						team={ctx.team}
						intl={ctx.intl}
					/>
				</AppShell>
			</DocumentLayout>,
		);
	},
});
