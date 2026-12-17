/**
 * The answer to signing up with an address an account left days ago. Its owner was mailed a link
 * that brings it back, so a second account must not take it first; this says what to do instead.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AppContext } from "~/app/initializers/router";

import { startOver } from "~/app/http/responses/held-sign-in";
import { getParkedSignIn, signInPage } from "~/app/http/responses/sign-in-page";

/** Shows the first step again with both ways on, the new address and the link, above it. */
export async function heldAddressPage(ctx: AppContext): Promise<Response> {
	let parked = await getParkedSignIn(ctx);
	if (!parked) return startOver(ctx);
	return await signInPage(ctx, parked.client, parked.authz, {
		error: ctx.intl.t("authorize.errors.addressHeld"),
		status: 400,
	});
}
