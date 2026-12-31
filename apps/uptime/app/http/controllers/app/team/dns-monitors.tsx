/**
 * DNS monitors list controller. Renders every DNS monitor for the team with its last-known
 * status and how much of its domain it watches, narrowed by the search and status filters
 * the URL carries, or an empty state when there are none yet. Requires `requireUser` + `requireTeam`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Database } from "remix/data-table";

import { PlusIcon } from "@sdxc/icons";
import { LinkButton } from "@sdxc/ui";
import { getTableName } from "remix/data-table";
import { createAction } from "remix/router";

import type { RecordCounts } from "~/resources/views/dns-monitors/list";

import appShellData from "~/app/http/middleware/app-shell-data";
import { getViewer } from "~/app/http/middleware/auth";
import requireTeam from "~/app/http/middleware/require-team";
import requireUser from "~/app/http/middleware/require-user";
import { dnsMonitorRecords } from "~/database/schema";
import AppShell from "~/resources/layouts/app-shell";
import DocumentLayout from "~/resources/layouts/document";
import DnsMonitorListView from "~/resources/views/dns-monitors/list";
import routes from "~/routes/web";

/**
 * Counts every listed monitor's records in one statement, keyed by monitor.
 * A single `GROUP BY` counts every monitor's records in one round trip; the `IN`
 * list stays within the per-team cap, keeping the query under the bound-parameter limit.
 *
 * @returns Counts for the monitors that have records. A monitor with none is absent, and the caller reads that as the zero it is.
 */
async function countRecords(
	db: Database,
	monitorIds: string[],
): Promise<Map<string, RecordCounts>> {
	if (monitorIds.length === 0) return new Map();

	let result = await db.exec(
		`SELECT dns_monitor_id, COUNT(*) AS total, SUM(is_enabled) AS watched
		   FROM ${getTableName(dnsMonitorRecords)}
		  WHERE dns_monitor_id IN (${monitorIds.map(() => "?").join(", ")})
		  GROUP BY dns_monitor_id`,
		monitorIds,
	);

	let rows = (result.rows ?? []) as unknown as {
		dns_monitor_id: string;
		total: number;
		watched: number;
	}[];

	return new Map(
		rows.map((row) => [row.dns_monitor_id, { total: row.total, watched: row.watched }]),
	);
}

/**
 * GET /app/:team/dns — the team's DNS monitors list.
 *
 * A monitor with no records shows "None yet": discovery might still be pending, and a
 * settled "0 of 0" would misreport it as already checked and empty. Filtering reads the rows
 * already loaded, so the facet counts always describe the whole team.
 */
export default createAction(routes.app.team.dnsMonitors.index, {
	middleware: [requireUser, requireTeam, appShellData()],
	handler: async (ctx) => {
		let viewer = getViewer();
		if (!viewer) throw new Error("requireUser must run before this handler");

		let monitors = await ctx.models.dnsMonitors
			.inTeam(ctx.team.id)
			.orderBy("created_at", "desc")
			.all();
		let counts = await countRecords(
			ctx.db,
			monitors.map((monitor) => monitor.id),
		);

		let newHref = routes.app.team.dnsMonitors.new.href({ team: ctx.team.slug });
		return ctx.render(
			<DocumentLayout
				assets={ctx.assets}
				title={ctx.intl.t("app.titles.dnsMonitors", { team: ctx.team.name })}
			>
				<AppShell
					team={ctx.team}
					currentPath={ctx.url.pathname}
					teams={ctx.teams}
					viewer={viewer}
					isAdmin={ctx.membership.role === "admin"}
					intl={ctx.intl}
					heading={ctx.intl.t("page.dnsMonitors.header.title")}
					breadcrumbs={[
						{
							label: ctx.intl.t("app.layout.sidebar.navigation.items.dashboard"),
							href: routes.app.team.dashboard.index.href({ team: ctx.team.slug }),
						},
					]}
					primaryAction={
						<LinkButton href={newHref} size="sm">
							<PlusIcon size={16} strokeWidth={1.5} />
							{ctx.intl.t("page.dnsMonitors.header.action.create")}
						</LinkButton>
					}
				>
					<DnsMonitorListView
						monitors={monitors}
						counts={counts}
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
