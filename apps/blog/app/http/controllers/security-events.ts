/**
 * `POST /.well-known/security-events`: where the identity provider pushes its security events
 * (RFC 8935). When an account is deleted there, what the blog keeps about that person goes too;
 * the provider sends a notice again until it is answered with a 2xx.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { json } from "@sdxc/http/response";
import { isFailure, wrap } from "@sdxc/result";
import { createAction } from "remix/router";

import { getEnv } from "~/app/http/middleware/env";
import { issuer } from "~/app/initializers/issuer";
import { readAccountPurge } from "~/app/services/account-purge";
import routes from "~/routes/web";

/** The answer headers for a machine whose message must be handled every time it is sent. */
const NO_STORE = { "Cache-Control": "no-store" };

/** Refuses a notice for good, in the body RFC 8935 asks for. */
function refuse(description: string): Response {
	return json({ err: "invalid_request", description }, { status: 400, headers: NO_STORE });
}

/**
 * Answers 202 once the person is forgotten, 400 for a notice to refuse, 503 for one to resend. The
 * provider sends an empty notice to learn whether an app listens, and reads its 400 as a yes.
 */
export default createAction(routes.securityEvents, async (ctx) => {
	let raw = await ctx.request.text();
	if (raw.trim() === "") return refuse("The request carries no notice");

	let read = await wrap(() => readAccountPurge(raw, issuer(), getEnv("CLIENT_ID")));
	if (isFailure(read)) {
		ctx.log.warn("auth.keys_unavailable", { message: read.error.message });
		return new Response("Try again later", { status: 503, headers: NO_STORE });
	}

	let purge = read.data;
	if (isFailure(purge)) {
		ctx.log.warn("auth.security_event_refused", { message: purge.error.message });
		return refuse(purge.error.message);
	}

	if (purge.data !== null) {
		let { subjectId } = purge.data;
		let forgotten = await wrap(() => ctx.models.users.forget(subjectId));
		if (isFailure(forgotten)) {
			ctx.log.fail(forgotten.error, { "subject.id": subjectId });
			return new Response("Try again later", { status: 503, headers: NO_STORE });
		}
		ctx.log.note("accounts.forgotten", { "subject.id": subjectId, held: forgotten.data });
	}

	return new Response(null, { status: 202, headers: NO_STORE });
});
