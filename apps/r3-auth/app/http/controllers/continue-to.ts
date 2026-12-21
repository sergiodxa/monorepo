/**
 * `POST /authorize/continue` — someone already signed in says they want the app that asked. The
 * answer is remembered, and the app's request then runs from the start, so every check it has to
 * pass still applies.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { unwrap } from "@sdxc/result";
import { createAction } from "remix/router";

import { unsetAuthz } from "~/app/http/middleware/session";
import { getParkedSignIn, getSignInHref } from "~/app/http/responses/sign-in-page";
import { CONTINUE_APP_FIELD } from "~/app/http/validators/continue-to";
import { getBrowserSession } from "~/app/services/browser-session";
import routes from "~/routes/web";

/**
 * Remembers the answer only when the app named on the page is the one still waiting: another tab
 * may have asked for a different one since, and that one gets its own page instead.
 */
export default createAction(routes.continueTo, async (ctx) => {
	let session = await getBrowserSession(ctx);
	let parked = await getParkedSignIn(ctx);
	let href = getSignInHref();

	if (session && parked && ctx.formData.get(CONTINUE_APP_FIELD) === parked.client.id) {
		ctx.log.set({ subject: { id: session.subjectId } });
		unwrap(await ctx.models.grants.findOrCreate(session.subjectId, parked.client.id));
		unsetAuthz();
		ctx.log.note("oidc.authorize.continued");
		ctx.audit.person("app.allowed", session.subjectId, { clientId: parked.client.id });
	} else {
		ctx.log.note("oidc.authorize.continue_outdated");
	}

	return redirect(href, { status: redirect.Status.SeeOther });
});
