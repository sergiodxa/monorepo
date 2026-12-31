/**
 * Flow monitors list controller. Renders every flow monitor for the team with its last-known
 * status and what its last run concluded, or an empty state when there are none yet. Requires
 * `requireUser` + `requireTeam`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { PlusIcon } from "@sdxc/icons";
import { LinkButton } from "@sdxc/ui";
import { createAction } from "remix/router";

import { teamAccess } from "~/app/http/middleware/access";
import appShellData from "~/app/http/middleware/app-shell-data";
import { getViewer } from "~/app/http/middleware/auth";
import requireTeam from "~/app/http/middleware/require-team";
import requireUser from "~/app/http/middleware/require-user";
import abilities from "~/app/policies/abilities";
import { withPrefix } from "~/app/services/prefixed-translate";
import AppShell from "~/resources/layouts/app-shell";
import DocumentLayout from "~/resources/layouts/document";
import FlowMonitorListView from "~/resources/views/flow-monitors/list";
import routes from "~/routes/web";

/**
 * GET /app/:team/flows — the team's flow monitors list. `q` matches the name and `status`
 * (repeatable) keeps the named last-run statuses, both read over the rows already loaded, so
 * a filtered list is a link someone can send.
 */
export default createAction(routes.app.team.flowMonitors.index, {
	middleware: [requireUser, requireTeam, appShellData(), teamAccess],
	handler: async (ctx) => {
		let viewer = getViewer();
		if (!viewer) throw new Error("requireUser must run before this handler");

		await ctx.access.load(abilities.flowMonitors.delete);
		let canDelete = ctx.access.can(abilities.flowMonitors.delete);

		let monitors = await ctx.models.flowMonitors
			.inTeam(ctx.team.id)
			.orderBy("created_at", "desc")
			.all();
		let t = withPrefix(ctx.intl.t, "page.flowMonitors");
		let newHref = routes.app.team.flowMonitors.new.href({ team: ctx.team.slug });

		return ctx.render(
			<DocumentLayout assets={ctx.assets} title={`${ctx.team.name} · ${t("header.title")}`}>
				<AppShell
					team={ctx.team}
					currentPath={ctx.url.pathname}
					teams={ctx.teams}
					viewer={viewer}
					isAdmin={ctx.membership.role === "admin"}
					intl={ctx.intl}
					heading={t("header.title")}
					breadcrumbs={[
						{
							label: ctx.intl.t("app.layout.sidebar.navigation.items.dashboard"),
							href: routes.app.team.dashboard.index.href({ team: ctx.team.slug }),
						},
					]}
					primaryAction={
						<LinkButton href={newHref}>
							<PlusIcon size={16} strokeWidth={1.5} />
							{t("header.action.create")}
						</LinkButton>
					}
				>
					<FlowMonitorListView
						monitors={monitors}
						canDelete={canDelete}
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
