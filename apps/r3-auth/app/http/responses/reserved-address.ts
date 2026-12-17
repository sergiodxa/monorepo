/**
 * The answer to signing up with an address that belongs to an account already: one it left days
 * ago, which its owner can bring back, or its backup. It says what to do instead of making a
 * second account with it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";

import type { AppContext } from "~/app/initializers/router";
import type { ReservedAs } from "~/app/services/reserved-address";

import { startOver } from "~/app/http/responses/held-sign-in";
import { getParkedSignIn, signInPage } from "~/app/http/responses/sign-in-page";
import routes from "~/routes/web";

/** Query parameter that has the recovery page say why a sign-in landed there. */
export const FROM_SIGN_IN_PARAM = "backup";

/**
 * Shows the first step again for an address that was left, with both ways on above it. A backup
 * address leads to recovery, which is what it is for.
 */
export async function reservedAddressPage(ctx: AppContext, as: ReservedAs): Promise<Response> {
	if (as === "backup") {
		return redirect(
			routes.recover.index.href(null, { searchParams: { [FROM_SIGN_IN_PARAM]: "1" } }),
			{ status: redirect.Status.SeeOther },
		);
	}

	let parked = await getParkedSignIn(ctx);
	if (!parked) return startOver(ctx);
	return await signInPage(ctx, parked.client, parked.authz, {
		error: ctx.intl.t("authorize.errors.addressHeld"),
		status: 400,
	});
}
