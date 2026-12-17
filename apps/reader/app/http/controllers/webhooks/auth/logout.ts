/**
 * `POST /webhooks/auth/logout`: where the identity provider says a session of its own ended. A
 * support visit it names ends here at once. A person's own session is renewed against the
 * provider every hour, so it ends at its next renewal and its notice changes nothing here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, wrap } from "@sdxc/result";
import { env } from "cloudflare:workers";
import { createAction } from "remix/router";

import { issuer } from "~/app/initializers/issuer";
import { endSupportVisit } from "~/app/models/registry";
import { readLogoutNotice } from "~/app/services/support/logout-notice";
import routes from "~/routes/web";

/** The answer headers the specification asks for, so no cache keeps one. */
const NO_STORE = { "Cache-Control": "no-store" };

/** Answers 200 once the notice is applied, 400 for one to refuse, 503 for one to send again. */
export default createAction(routes.webhooks.auth.logout, async (ctx) => {
	let raw = ctx.formData.get("logout_token");
	if (typeof raw !== "string") {
		return new Response("Missing logout_token", { status: 400, headers: NO_STORE });
	}

	let read = await wrap(() => readLogoutNotice(raw, issuer(), env.CLIENT_ID));
	if (isFailure(read)) {
		ctx.log.warn("auth.keys_unavailable", { message: read.error.message });
		return new Response("Try again later", { status: 503, headers: NO_STORE });
	}

	let notice = read.data;
	if (isFailure(notice)) {
		ctx.log.warn("auth.logout_refused", { message: notice.error.message });
		return new Response("Invalid logout_token", { status: 400, headers: NO_STORE });
	}

	let { sessionId } = notice.data;
	if (sessionId !== null) await endSupportVisit(sessionId);

	return new Response(null, { status: 200, headers: NO_STORE });
});
