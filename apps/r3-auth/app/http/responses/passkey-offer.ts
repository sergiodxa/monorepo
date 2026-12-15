/**
 * Finishing a sign-in by code or GitHub: a subject with no passkey is first offered one,
 * holding the proved sign-in in this browser's session, and everyone else is answered at
 * once. A browser that declined the offer is answered at once from then on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { createCookie } from "remix/cookie";

import type { AuthzState } from "~/app/http/middleware/session";
import type { AppContext } from "~/app/initializers/router";

import { setPasskeyOffer } from "~/app/http/middleware/session";
import { completeSubjectSignIn } from "~/app/http/responses/subject-sign-in";
import routes from "~/routes/web";

/** How long a held sign-in waits on the offer before it must be proved again. */
export const PASSKEY_OFFER_TTL = 10 * 60 * 1000;

/**
 * Marks a browser whose person chose "Not now", for 180 days. It only skips the offer, so
 * a forged one costs nothing beyond going without it.
 */
export const passkeyOfferDeclined = createCookie("passkey_offer_declined", {
	path: "/",
	httpOnly: true,
	secure: true,
	sameSite: "Lax",
	maxAge: 60 * 60 * 24 * 180,
});

/**
 * Whether this sign-in should pause on the passkey offer: never for `prompt=none`, never
 * in a browser that declined, and only while the subject has no passkey.
 */
async function shouldOfferPasskey(
	ctx: AppContext,
	authz: AuthzState,
	subjectId: string,
): Promise<boolean> {
	if (authz.prompt?.includes("none")) return false;
	if ((await passkeyOfferDeclined.parse(ctx.request.headers.get("Cookie"))) === "1") {
		return false;
	}
	let passkeys = await ctx.models.passkeys.listBySubject(subjectId);
	return passkeys.length === 0;
}

/**
 * Completes a sign-in proved by code or GitHub, or holds it and sends the browser to the
 * passkey offer, which completes it once answered.
 */
export async function completeSignInOfferingPasskey(
	ctx: AppContext,
	authz: AuthzState,
	subjectId: string,
): Promise<Response> {
	if (!(await shouldOfferPasskey(ctx, authz, subjectId))) {
		return await completeSubjectSignIn(ctx, authz, subjectId);
	}

	setPasskeyOffer({ subjectId, issuedAt: Date.now() });
	ctx.log.note("passkey.offered");
	return redirect(routes.passkeyOffer.index.href(), { status: redirect.Status.SeeOther });
}
