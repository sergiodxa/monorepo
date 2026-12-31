/**
 * HTTP monitors list controller. Each row's status and check time come from
 * columns cached on the monitor row instead of a live query per monitor, so a
 * monitor with no cached status has never been checked and renders as `unknown`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { PlusIcon, UploadIcon } from "@sdxc/icons";
import { LinkButton } from "@sdxc/ui";
import { createAction } from "remix/router";

import { teamAccess } from "~/app/http/middleware/access";
import appShellData from "~/app/http/middleware/app-shell-data";
import { getViewer } from "~/app/http/middleware/auth";
import requireTeam from "~/app/http/middleware/require-team";
import requireUser from "~/app/http/middleware/require-user";
import abilities from "~/app/policies/abilities";
import AppShell from "~/resources/layouts/app-shell";
import DocumentLayout from "~/resources/layouts/document";
import MonitorListView from "~/resources/views/monitors/list";
import routes from "~/routes/web";

/**
 * GET /app/:team/http — the team's HTTP monitors list. Search (`?q=`) and the status facet
 * (`?status=`) narrow the rows already loaded, so a filtered list is a URL to share and the
 * facet counts always describe the whole team. Import sits beside "Create Monitor" since that
 * is when someone with a list of URLs decides how to enter them.
 */
export default createAction(routes.app.team.monitors.index, {
	middleware: [requireUser, requireTeam, appShellData(), teamAccess],
	handler: async (ctx) => {
		let viewer = getViewer();
		if (!viewer) throw new Error("requireUser must run before this handler");

		await ctx.access.load(abilities.monitors.delete);
		let canDelete = ctx.access.can(abilities.monitors.delete);

		let monitors = await ctx.models.monitors
			.inTeam(ctx.team.id)
			.orderBy("created_at", "desc")
			.all();

		let t = ctx.intl.t;
		let newHref = routes.app.team.monitors.new.href({ team: ctx.team.slug });

		return ctx.render(
			<DocumentLayout
				assets={ctx.assets}
				title={ctx.intl.t("app.titles.httpMonitors", { team: ctx.team.name })}
			>
				<AppShell
					team={ctx.team}
					currentPath={ctx.url.pathname}
					teams={ctx.teams}
					viewer={viewer}
					isAdmin={ctx.membership.role === "admin"}
					intl={ctx.intl}
					heading={t("page.httpMonitors.header.title")}
					breadcrumbs={[
						{
							label: t("app.layout.sidebar.navigation.items.dashboard"),
							href: routes.app.team.dashboard.index.href({ team: ctx.team.slug }),
						},
					]}
					actions={
						<LinkButton
							href={routes.app.team.monitorsImport.href({ team: ctx.team.slug })}
							variant="outline"
							color="neutral"
						>
							<UploadIcon size={16} strokeWidth={1.5} />
							{t("page.httpMonitors.header.action.import")}
						</LinkButton>
					}
					primaryAction={
						<LinkButton href={newHref}>
							<PlusIcon size={16} strokeWidth={1.5} />
							{t("page.httpMonitors.header.action.create")}
						</LinkButton>
					}
				>
					<MonitorListView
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
