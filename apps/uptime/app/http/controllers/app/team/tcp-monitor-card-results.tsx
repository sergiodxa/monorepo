/**
 * TCP monitor detail page results fragment controller. GET
 * /app/:team/tcp/:monitorId/cards/results — loads the monitor's recent check results
 * once and renders both what is derived from them (uptime rate, average response time,
 * total checks) and the check log itself, so the page never queries the results twice.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { notFound } from "@sdxc/http/response/html";
import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import requireTeam from "~/app/http/middleware/require-team";
import requireUser from "~/app/http/middleware/require-user";
import TcpMonitorResults from "~/resources/views/tcp-monitors/results";
import routes from "~/routes/web";

/**
 * GET /app/:team/tcp/:monitorId/cards/results — the monitor's result-derived stats and
 * result table, fragment-only. A figure with no checks behind it reads as a dash, never as
 * a zero that would claim the port was down or instant.
 */
export default createAction(routes.app.team.tcpMonitors.cards.results, {
	middleware: [requireUser, requireTeam],
	handler: async (ctx) => {
		let { monitorId } = s.parse(s.object({ monitorId: s.string() }), ctx.params);

		let monitor = await ctx.models.tcpMonitors.inTeam(ctx.team.id).where({ id: monitorId }).first();
		if (!monitor) return notFound("Not Found");

		let results = await ctx.models.tcpMonitorResults.recent(monitor.id);

		return ctx.render(
			<TcpMonitorResults results={results} intl={ctx.intl} locale={ctx.locale} now={Date.now()} />,
		);
	},
});
