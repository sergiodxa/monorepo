/**
 * DNS monitor detail page check-history fragment controller. GET
 * /app/:team/dns/:monitorId/cards/check-history — renders the monitor's result log with
 * no document shell, so the detail page's history `Frame` loads independently of the
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { notFound } from "@sdxc/http/response/html";
import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import requireTeam from "~/app/http/middleware/require-team";
import requireUser from "~/app/http/middleware/require-user";
import DnsMonitorCheckHistory from "~/resources/views/dns-monitors/check-history";
import routes from "~/routes/web";

/**
 * GET /app/:team/dns/:monitorId/cards/check-history — the monitor's result log,
 * fragment-only. Failed queries are surfaced separately from findings, and each row
 * reports that check's own resolver latency, scoped to explain that single row.
 */
export default createAction(routes.app.team.dnsMonitors.cards.checkHistory, {
	middleware: [requireUser, requireTeam],
	handler: async (ctx) => {
		let { monitorId } = s.parse(s.object({ monitorId: s.string() }), ctx.params);

		let monitor = await ctx.models.dnsMonitors.inTeam(ctx.team.id).where({ id: monitorId }).first();
		if (!monitor) return notFound("Not Found");

		let results = await ctx.models.dnsMonitorResults.recent(monitor.id);

		return ctx.render(
			<DnsMonitorCheckHistory
				results={results}
				intl={ctx.intl}
				locale={ctx.locale}
				now={Date.now()}
			/>,
		);
	},
});
