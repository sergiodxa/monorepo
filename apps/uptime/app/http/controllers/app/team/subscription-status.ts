/**
 * Subscription status probe. GET /app/:team/subscription-status answers the team's owner with
 * whether their monitoring subscription is active, as JSON, so the dashboard a checkout returns
 * to can wait for the platform's webhook to land.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { notFound, ok } from "@sdxc/http/response/json";
import { createAction } from "remix/router";

import { teamAccess } from "~/app/http/middleware/access";
import requireTeam from "~/app/http/middleware/require-team";
import requireUser from "~/app/http/middleware/require-user";
import abilities from "~/app/policies/abilities";
import routes from "~/routes/web";

/** GET /app/:team/subscription-status — for the owner only; a member reads a 404. */
export default createAction(routes.app.team.subscriptionStatus, {
	middleware: [requireUser, requireTeam, teamAccess],
	handler: async (ctx) => {
		await ctx.access.load(abilities.billing.manage);
		if (!ctx.access.can(abilities.billing.manage)) return notFound({ error: "Not Found" });

		return ok({ active: await ctx.models.subscriptions.isActive(ctx.team.owner_id) });
	},
});
