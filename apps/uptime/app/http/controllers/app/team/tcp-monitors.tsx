/**
 * TCP monitors list controller. Renders every TCP monitor for the team with its last-known
 * status, narrowed by the search and status filters the URL carries, or an empty state when
 * there are none yet. Requires `requireUser` + `requireTeam`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { PlusIcon } from "@sdxc/icons";
import { LinkButton } from "@sdxc/ui";
import { createAction } from "remix/router";

import appShellData from "~/app/http/middleware/app-shell-data";
import { getViewer } from "~/app/http/middleware/auth";
import requireTeam from "~/app/http/middleware/require-team";
import requireUser from "~/app/http/middleware/require-user";
import AppShell from "~/resources/layouts/app-shell";
import DocumentLayout from "~/resources/layouts/document";
import TcpMonitorListView from "~/resources/views/tcp-monitors/list";
import routes from "~/routes/web";

/**
 * GET /app/:team/tcp — the team's TCP monitors list. Filtering reads the rows already
 * loaded for the team, so the facet counts always describe the whole team rather than the
 * filtered page.
 */
export default createAction(routes.app.team.tcpMonitors.index, {
	middleware: [requireUser, requireTeam, appShellData()],
	handler: async (ctx) => {
		let viewer = getViewer();
		if (!viewer) throw new Error("requireUser must run before this handler");

		let monitors = await ctx.models.tcpMonitors
			.inTeam(ctx.team.id)
			.orderBy("created_at", "desc")
			.all();

		let newHref = routes.app.team.tcpMonitors.new.href({ team: ctx.team.slug });
		return ctx.render(
			<DocumentLayout
				assets={ctx.assets}
				title={ctx.intl.t("app.titles.tcpMonitors", { team: ctx.team.name })}
			>
				<AppShell
					team={ctx.team}
					currentPath={ctx.url.pathname}
					teams={ctx.teams}
					viewer={viewer}
					isAdmin={ctx.membership.role === "admin"}
					intl={ctx.intl}
					heading={ctx.intl.t("page.tcpMonitors.header.title")}
					breadcrumbs={[
						{
							label: ctx.intl.t("app.layout.sidebar.navigation.items.dashboard"),
							href: routes.app.team.dashboard.index.href({ team: ctx.team.slug }),
						},
					]}
					primaryAction={
						<LinkButton href={newHref} size="sm">
							<PlusIcon size={16} strokeWidth={1.5} />
							{ctx.intl.t("page.tcpMonitors.header.action.create")}
						</LinkButton>
					}
				>
					<TcpMonitorListView
						monitors={monitors}
						team={ctx.team}
						url={ctx.url}
						intl={ctx.intl}
						locale={ctx.locale}
						now={Date.now()}
					/>
				</AppShell>
			</DocumentLayout>,
		);
	},
});
