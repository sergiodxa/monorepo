/**
 * Monitor detail page uptime-history fragment controller. GET
 * /app/:team/monitors/:monitorId/cards/uptime-history — loads the monitor's 90-day
 * daily stats and renders just the status strip, so the monitor page's history `Frame` can
 * load it after the page shell.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { notFound } from "@sdxc/http/response/html";
import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import type { SelectMonitorDailyStats } from "~/database/schema";

import requireTeam from "~/app/http/middleware/require-team";
import requireUser from "~/app/http/middleware/require-user";
import MonitorUptimeHistory from "~/resources/views/monitors/uptime-history";
import routes from "~/routes/web";

/**
 * GET /app/:team/monitors/:monitorId/cards/uptime-history — the monitor's 90-day status
 * strip, fragment-only. Days are keyed by UTC because `monitor_daily_stats.date` is, and a
 * day with no row is drawn hatched as "no data" rather than as downtime.
 */
export default createAction(routes.app.team.monitors.cards.uptimeHistory, {
	middleware: [requireUser, requireTeam],
	handler: async (ctx) => {
		let { monitorId } = s.parse(s.object({ monitorId: s.string() }), ctx.params);

		let monitor = await ctx.models.monitors.inTeam(ctx.team.id).find(monitorId);
		if (!monitor) return notFound("Not Found");

		let dailyStats: SelectMonitorDailyStats[] = await ctx.models.monitorDailyStats.listRecentDays(
			monitor.id,
			"http",
		);
		return ctx.render(
			<MonitorUptimeHistory dailyStats={dailyStats} intl={ctx.intl} locale={ctx.locale} />,
		);
	},
});
