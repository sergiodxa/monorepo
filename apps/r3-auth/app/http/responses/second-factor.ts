/**
 * When a sign-in needs its second step. Every path that answers an app asks here first, so an
 * app that requires two-step sign-in never receives a code without it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";

import type { AuthzState, SignInProof } from "~/app/http/middleware/session";
import type { AppContext } from "~/app/initializers/router";
import type { SelectClient } from "~/database/schema";

import { setHeldSignIn } from "~/app/http/middleware/session";
import { MFA_CONTEXT } from "~/config/oidc";
import routes from "~/routes/web";

/** Whether this request needs a second step: its app always does, or it asked for one this time. */
export function requiresSecondFactor(
	client: Pick<SelectClient, "second_factor_required">,
	acrValues: string[] | undefined,
): boolean {
	return client.second_factor_required === "true" || (acrValues?.includes(MFA_CONTEXT) ?? false);
}

/**
 * Whether the parked request still waits for the second step. A client deleted meanwhile
 * counts as waiting, since nothing says its requirement is gone.
 */
export async function awaitsSecondFactor(
	ctx: AppContext,
	authz: AuthzState,
	proof: SignInProof,
): Promise<boolean> {
	if (proof.secondFactorAt !== null) return false;
	let client = await ctx.models.clients.find(authz.clientId);
	return !client || requiresSecondFactor(client, authz.acrValues);
}

/** Holds a sign-in at the second step and sends the browser to it. */
export function askForSecondFactor(
	ctx: AppContext,
	proof: SignInProof & { unnamed: boolean },
): Response {
	setHeldSignIn({ ...proof, secondFactorAt: null, issuedAt: Date.now(), step: "two-step" });
	ctx.log.note("two_step.asked", { renewed: proof.renewed ?? false });
	return redirect(routes.twoStep.index.href(), { status: redirect.Status.SeeOther });
}
