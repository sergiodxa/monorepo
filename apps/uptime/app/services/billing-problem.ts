/**
 * Why a team's monitoring is paused for a billing reason, if it is: a payment that failed and
 * left the owner's subscription past due (a paused one reads the same), or monitors waiting on
 * an owner with no subscription. The signed-in shell answers it with a banner.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { UptimeModels } from "~/app/models";

import { isEntitlingStatus } from "~/app/models/subscriptions";

/** The stored status a failed or paused payment leaves a subscription in. */
const PAST_DUE_STATUS = "past_due";

/**
 * Why a team's monitoring is paused: a payment its owner has to fix, or a subscription the
 * owner never started or let end while the team has monitors waiting to run.
 */
export type BillingProblem = "past_due" | "unsubscribed";

/**
 * Reads the owner's recorded subscriptions once, and the team's monitors only when none of
 * them grants monitoring. A revoked row is history, so it leaves the owner unsubscribed.
 *
 * @param models - The request's model registry.
 * @param team - The team being looked at, whose owner is the billing customer.
 * @returns What the owner has to resolve, or `null` when nothing is waiting on them.
 * @example
 * let problem = await findBillingProblem(ctx.models, ctx.team);
 */
export async function findBillingProblem(
	models: UptimeModels,
	team: { id: string; owner_id: string },
): Promise<BillingProblem | null> {
	let rows = await models.subscriptions
		.query()
		.where({ external_customer_id: team.owner_id })
		.all();
	let live = rows.filter((row) => row.revoked_at === null);
	if (live.some((row) => isEntitlingStatus(row.status))) return null;
	if (live.some((row) => row.status === PAST_DUE_STATUS)) return "past_due";
	return (await models.subscriptions.hasWaitingMonitors(team.id)) ? "unsubscribed" : null;
}
