/**
 * Dashboard tab-panel fragment controller. GET /app/:team/dashboard/panel/:type
 * loads and renders one monitor type's table with no document shell, so the
 * dashboard's `Frame` swaps it in without a full page reload.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import type { MonitorHealth, SparklinePoint } from "~/app/services/analytics";
import type { CronJobRow } from "~/resources/views/dashboard/panel";

import requireTeam from "~/app/http/middleware/require-team";
import requireUser from "~/app/http/middleware/require-user";
import { getTeamHttpSparklines, getTeamHttpSummaries } from "~/app/services/analytics";
import { describeSchedule } from "~/app/services/cron-text";
import DashboardPanel, { DASHBOARD_TABS, refreshInterval } from "~/resources/views/dashboard/panel";
import routes from "~/routes/web";

/**
 * Short, private cache window: long enough that a `<link rel="prefetch">` for an
 * inactive tab is reused by the real `Frame` fetch moments later, and shorter than the
 * briefest auto-refresh interval, so every automatic reload reaches the server.
 */
const CACHE_CONTROL = "private, max-age=5";

/**
 * GET /app/:team/dashboard/panel/:type — one monitor-type table, fragment-only. `?refresh=`
 * carries the auto-refresh interval the dashboard was opened with, so the menu shows it.
 */
export default createAction(routes.app.team.dashboard.panel, {
	middleware: [requireUser, requireTeam],
	handler: async (ctx) => {
		let { type } = s.parse(s.object({ type: s.enum_(DASHBOARD_TABS) }), ctx.params);
		let headers = { "Cache-Control": CACHE_CONTROL };

		let common = {
			team: ctx.team,
			refresh: refreshInterval(ctx.url.searchParams.get("refresh")),
			intl: ctx.intl,
			locale: ctx.locale,
			now: Date.now(),
		};

		if (type === "dns") {
			let dnsMonitors = await ctx.models.dnsMonitors
				.inTeam(ctx.team.id)
				.orderBy("created_at", "desc")
				.all();
			return ctx.render(<DashboardPanel {...common} tab="dns" dnsMonitors={dnsMonitors} />, {
				headers,
			});
		}

		if (type === "tcp") {
			let tcpMonitors = await ctx.models.tcpMonitors
				.inTeam(ctx.team.id)
				.orderBy("created_at", "desc")
				.all();
			return ctx.render(<DashboardPanel {...common} tab="tcp" tcpMonitors={tcpMonitors} />, {
				headers,
			});
		}

		if (type === "cron-jobs") {
			let cronJobMonitors = await ctx.models.cronJobMonitors
				.inTeam(ctx.team.id)
				.orderBy("created_at", "desc")
				.all();
			let cronJobRows: CronJobRow[] = cronJobMonitors.map((monitor) => ({
				monitor,
				schedule: describeSchedule(monitor.cron_expression, {
					locale: ctx.locale,
					t: ctx.intl.t,
				}),
			}));
			return ctx.render(<DashboardPanel {...common} tab="cron-jobs" cronJobRows={cronJobRows} />, {
				headers,
			});
		}

		let [monitors, summaries, sparklines] = await Promise.all([
			ctx.models.monitors.inTeam(ctx.team.id).orderBy("created_at", "desc").all(),
			getTeamHttpSummaries(ctx.team.id),
			getTeamHttpSparklines(ctx.team.id),
		]);
		let summaryList = isFailure(summaries) ? [] : summaries.data;
		let sparklinesByMonitorId: Map<string, SparklinePoint[]> = isFailure(sparklines)
			? new Map()
			: sparklines.data;
		let healthByMonitorId = new Map(
			summaryList.map((summary) => [summary.monitorId, summary.health]),
		);
		let httpRows = monitors.map((monitor) => ({
			monitor,
			health: healthByMonitorId.get(monitor.id) ?? ("pending" as MonitorHealth),
			sparklinePoints: sparklinesByMonitorId.get(monitor.id) ?? [],
		}));

		return ctx.render(<DashboardPanel {...common} tab="http" httpRows={httpRows} />, { headers });
	},
});
