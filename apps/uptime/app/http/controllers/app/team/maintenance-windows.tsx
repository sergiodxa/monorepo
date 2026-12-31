/**
 * Maintenance windows list controller. Requires `requireUser` + `requireTeam`. Windows group
 * into active, upcoming and past, each a table whose times render in the viewer's own zone,
 * and an active window can be ended from its row without opening it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { PlusIcon } from "@sdxc/icons";
import { LinkButton } from "@sdxc/ui";
import { createAction } from "remix/router";
import { Session } from "remix/session";

import appShellData from "~/app/http/middleware/app-shell-data";
import { getViewer } from "~/app/http/middleware/auth";
import requireTeam from "~/app/http/middleware/require-team";
import requireUser from "~/app/http/middleware/require-user";
import { listScopeMonitors } from "~/app/services/scope-monitors";
import AppShell from "~/resources/layouts/app-shell";
import DocumentLayout from "~/resources/layouts/document";
import MaintenanceWindowListView from "~/resources/views/maintenance-windows/list";
import routes from "~/routes/web";

/** The flash the create, update, end and delete actions leave for the list they redirect to. */
interface Toast {
	intent: "success" | "error";
	message: string;
}

/** GET /app/:team/maintenance — the team's maintenance windows list. */
export default createAction(routes.app.team.maintenanceWindows.index, {
	middleware: [requireUser, requireTeam, appShellData()],
	handler: async (ctx) => {
		let viewer = getViewer();
		if (!viewer) throw new Error("requireUser must run before this handler");

		let windows = await ctx.models.maintenanceWindows
			.inTeam(ctx.team.id)
			.orderBy("created_at", "desc")
			.all();
		let toast = ctx.get(Session)?.get("toast") as Toast | undefined;
		let team = { team: ctx.team.slug };
		let newHref = routes.app.team.maintenanceWindows.new.href(team);

		let scopeGroups = await listScopeMonitors(ctx.models, ctx.team.id);

		return ctx.render(
			<DocumentLayout
				assets={ctx.assets}
				title={`${ctx.team.name} · ${ctx.intl.t("page.maintenance.header.title")}`}
			>
				<AppShell
					team={ctx.team}
					currentPath={ctx.url.pathname}
					teams={ctx.teams}
					viewer={viewer}
					isAdmin={ctx.membership.role === "admin"}
					intl={ctx.intl}
					toast={toast}
					heading={ctx.intl.t("page.maintenance.header.title")}
					breadcrumbs={[
						{
							label: ctx.intl.t("app.layout.sidebar.navigation.items.dashboard"),
							href: routes.app.team.dashboard.index.href(team),
						},
					]}
					primaryAction={
						<LinkButton href={newHref}>
							<PlusIcon size={16} strokeWidth={1.5} />
							{ctx.intl.t("page.maintenance.header.action.create")}
						</LinkButton>
					}
				>
					<MaintenanceWindowListView
						windows={windows}
						scopeGroups={scopeGroups}
						team={ctx.team}
						intl={ctx.intl}
						locale={ctx.locale}
						now={Date.now()}
					/>
				</AppShell>
			</DocumentLayout>,
		);
	},
});
