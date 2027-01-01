/**
 * POST /authorize/code/cancel — abandons the address given and shows the first sign-in
 * step again, for a person who mistyped it or wants another way in. The parked
 * authorization request stays, so they continue the same sign-in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import {
	unsetEmailCode,
	unsetHeldSignIn,
	unsetPasswordAddress,
} from "~/app/http/middleware/session";
import { getParkedSignIn, signInPage } from "~/app/http/responses/sign-in-page";
import { signInProblemPage } from "~/app/http/responses/sign-in-problem-page";
import routes from "~/routes/web";

/**
 * Forgets this browser's pending code and leaves the password step or the second step. The code row stays until
 * it expires, and without the browser's nonce nothing can check a code against it.
 */
export default createAction(routes.emailCode.cancel, async (ctx) => {
	unsetEmailCode();
	unsetPasswordAddress();
	unsetHeldSignIn();

	let parked = await getParkedSignIn(ctx);
	if (!parked) return signInProblemPage(ctx, "expired");

	return signInPage(ctx, parked.client, parked.authz);
});
