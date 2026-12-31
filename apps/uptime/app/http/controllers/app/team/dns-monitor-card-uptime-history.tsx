/**
 * DNS monitor detail page uptime-history fragment controller. GET
 * /app/:team/dns/:monitorId/cards/uptime-history — loads just this one monitor's last
 * 90 days of daily stats and draws them as a status strip, with no document shell.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { notFound } from "@sdxc/http/response/html";
import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import requireTeam from "~/app/http/middleware/require-team";
import requireUser from "~/app/http/middleware/require-user";
import UptimeHistory from "~/resources/views/shared/uptime-history";
import routes from "~/routes/web";

/**
 * GET /app/:team/dns/:monitorId/cards/uptime-history — the monitor's 90-day status strip,
 * fragment-only. The summary totals the window's checks, so a busy day weighs more than a
 * quiet one, and it is left out until the window holds a check.
 */
export default createAction(routes.app.team.dnsMonitors.cards.uptimeHistory, {
	middleware: [requireUser, requireTeam],
	handler: async (ctx) => {
		let { monitorId } = s.parse(s.object({ monitorId: s.string() }), ctx.params);

		let monitor = await ctx.models.dnsMonitors.inTeam(ctx.team.id).find(monitorId);
		if (!monitor) return notFound("Not Found");

		let dailyStats = await ctx.models.monitorDailyStats.listRecentDays(monitor.id, "dns");

		return ctx.render(
			<UptimeHistory
				title={ctx.intl.t("page.dnsMonitorDetail.uptimeHistory")}
				dailyStats={dailyStats}
				intl={ctx.intl}
				locale={ctx.locale}
			/>,
		);
	},
});
