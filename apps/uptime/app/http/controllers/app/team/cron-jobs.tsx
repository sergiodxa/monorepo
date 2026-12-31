/**
 * Cron-job monitors list controller. Requires `requireUser` + `requireTeam`. The search and
 * status filters are URL parameters read over the rows the page already loads, so a filtered
 * list is a link someone can send.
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
import { withPrefix } from "~/app/services/prefixed-translate";
import AppShell from "~/resources/layouts/app-shell";
import DocumentLayout from "~/resources/layouts/document";
import CronJobListView from "~/resources/views/cron-jobs/list";
import routes from "~/routes/web";

/**
 * GET /app/:team/cron-jobs — the team's cron-job monitors list. `q` matches the name and
 * `status` (repeatable) keeps the named statuses; facet counts follow the search, so each
 * count says how many rows that status would add.
 */
export default createAction(routes.app.team.cronJobs.index, {
	middleware: [requireUser, requireTeam, appShellData()],
	handler: async (ctx) => {
		let viewer = getViewer();
		if (!viewer) throw new Error("requireUser must run before this handler");

		let t = withPrefix(ctx.intl.t, "page.cronJobs");
		let monitors = await ctx.models.cronJobMonitors
			.inTeam(ctx.team.id)
			.orderBy("created_at", "desc")
			.all();

		let newHref = routes.app.team.cronJobs.new.href({ team: ctx.team.slug });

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
					<CronJobListView
						monitors={monitors}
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
