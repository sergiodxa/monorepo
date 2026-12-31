/**
 * The page at `GET /mcp`, explaining what answers a `POST` to the same address: what the
 * server offers, how a person allows an assistant, and what a client needs to connect.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import { chrome } from "~/app/http/controllers/chrome";
import { agentEndpoint } from "~/app/http/controllers/tokens/section";
import { getViewer } from "~/app/http/middleware/auth";
import requireUser from "~/app/http/middleware/require-user";
import { userStore } from "~/app/models/user-store";
import AppLayout from "~/resources/layouts/app";
import AgentsPage from "~/resources/views/settings/agents";
import SettingsPage from "~/resources/views/settings/settings";
import routes from "~/routes/web";

/** GET /mcp — what answers an agent at this address, and how to point one at it. */
export default createAction(routes.mcp.index, {
	middleware: [requireUser],
	async handler(ctx) {
		let viewer = getViewer();
		if (!viewer) throw new Error("requireUser must run before this handler");

		let entitlement = await userStore(viewer.id).entitlement();

		return ctx.render(
			<AppLayout
				assets={ctx.assets}
				documentTitle={ctx.intl.t("agent.page.title")}
				heading={ctx.intl.t("agent.page.heading")}
				locale={ctx.locale}
				{...await chrome(ctx)}
			>
				<SettingsPage intl={ctx.intl} current="agents" filters={entitlement.can.rules.apply}>
					<AgentsPage intl={ctx.intl} endpoint={agentEndpoint(ctx)} />
				</SettingsPage>
			</AppLayout>,
		);
	},
});
