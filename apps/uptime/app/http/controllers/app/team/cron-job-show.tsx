/**
 * Cron-job monitor detail page. Requires `requireUser` and `requireTeam`, and 404s
 * when the monitor doesn't belong to the current team.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { notFound } from "@sdxc/http/response/html";
import { PencilIcon, TrashIcon } from "@sdxc/icons";
import { Badge, LinkButton, Menu } from "@sdxc/ui";
import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import type { BadgeTone } from "~/resources/components/badge";

import { teamAccess } from "~/app/http/middleware/access";
import appShellData from "~/app/http/middleware/app-shell-data";
import { getViewer } from "~/app/http/middleware/auth";
import requireTeam from "~/app/http/middleware/require-team";
import requireUser from "~/app/http/middleware/require-user";
import abilities from "~/app/policies/abilities";
import { withPrefix } from "~/app/services/prefixed-translate";
import { badgeVariant } from "~/resources/components/badge";
import RowMenu from "~/resources/components/row-menu";
import AppShell from "~/resources/layouts/app-shell";
import DocumentLayout from "~/resources/layouts/document";
import CronJobDetailView, { DELETE_DIALOG_ID } from "~/resources/views/cron-jobs/detail";
import routes from "~/routes/web";

const STATUS_BADGE_TONE: Record<string, BadgeTone> = {
	healthy: "up",
	late: "degraded",
	missed: "down",
	new: "neutral",
};

/**
 * GET /app/:team/cron-jobs/:monitorId — a cron-job monitor's detail page. Ping snippets sit
 * inside an `IntlProvider` so `CopyButton`'s island resolves `intl(handle)` server-side; every
 * instant reads relative to now, with the job's own zone and UTC in its title.
 */
export default createAction(routes.app.team.cronJobs.show, {
	middleware: [requireUser, requireTeam, appShellData(), teamAccess],
	handler: async (ctx) => {
		let viewer = getViewer();
		if (!viewer) throw new Error("requireUser must run before this handler");

		let { monitorId } = s.parse(s.object({ monitorId: s.string() }), ctx.params);
		let monitor = await ctx.models.cronJobMonitors.inTeam(ctx.team.id).find(monitorId);
		if (!monitor) return notFound("Not Found");

		await ctx.access.load(abilities.cronJobs.delete);
		let canDelete = ctx.access.can(abilities.cronJobs.delete);

		let t = withPrefix(ctx.intl.t, "page.cronJobDetail");
		let pings = await ctx.models.cronJobPings.recent(monitor.id);
		let pingUrl = new URL(
			routes.api.cronJobPing.href({ cronJobId: monitor.id }),
			ctx.request.url,
		).toString();
		let dailyStats = await ctx.models.monitorDailyStats.listRecentDays(monitor.id, "cron");

		let editHref = routes.app.team.cronJobs.edit.href({
			team: ctx.team.slug,
			monitorId: monitor.id,
		});

		return ctx.render(
			<DocumentLayout
				assets={ctx.assets}
				title={ctx.intl.t("app.titles.record", { team: ctx.team.name, name: monitor.name })}
			>
				<AppShell
					team={ctx.team}
					currentPath={ctx.url.pathname}
					teams={ctx.teams}
					viewer={viewer}
					isAdmin={ctx.membership.role === "admin"}
					intl={ctx.intl}
					heading={monitor.name}
					breadcrumbs={[
						{
							label: ctx.intl.t("app.layout.sidebar.navigation.items.dashboard"),
							href: routes.app.team.dashboard.index.href({ team: ctx.team.slug }),
						},
						{
							label: t("header.breadcrumb.cronJobs"),
							href: routes.app.team.cronJobs.index.href({ team: ctx.team.slug }),
						},
					]}
					description={monitor.description ?? undefined}
					status={
						<Badge {...badgeVariant(STATUS_BADGE_TONE[monitor.status] ?? "neutral")}>
							{ctx.intl.t(`page.cronJobs.table.status.${monitor.status}`)}
						</Badge>
					}
					overflow={
						canDelete ? (
							<RowMenu id="cron-job-overflow" label={t("header.action.more")}>
								<Menu.Item danger commandfor={DELETE_DIALOG_ID} command="show-modal">
									<TrashIcon size={16} strokeWidth={1.5} />
									{t("header.action.delete")}
								</Menu.Item>
							</RowMenu>
						) : undefined
					}
					primaryAction={
						<LinkButton href={editHref}>
							<PencilIcon size={16} strokeWidth={1.5} />
							{t("header.action.edit")}
						</LinkButton>
					}
				>
					<CronJobDetailView
						monitor={monitor}
						pings={pings}
						dailyStats={dailyStats}
						pingUrl={pingUrl}
						canDelete={canDelete}
						team={ctx.team}
						intl={ctx.intl}
						locale={ctx.locale}
					/>
				</AppShell>
			</DocumentLayout>,
		);
	},
});
