/**
 * `POST /.well-known/security-events`: where the identity provider pushes its security events
 * (RFC 8935). A deleted account is queued for the daily deletion sweep, which erases what the
 * app holds about the person; the provider sends a notice again until it is answered with a 2xx.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { json } from "@sdxc/http/response";
import { isFailure, wrap } from "@sdxc/result";
import { env } from "cloudflare:workers";
import { createAction } from "remix/router";

import { issuer } from "~/app/initializers/issuer";
import { readAccountPurge } from "~/app/services/account-purge";
import routes from "~/routes/web";

/** The answer headers for a machine whose message must be handled every time it is sent. */
const NO_STORE = { "Cache-Control": "no-store" };

/**
 * Answers 202 once the deletion is queued, 400 for a notice to refuse, 503 for one to resend. The
 * provider sends an empty notice to learn whether an app listens, and reads its 400 as a yes.
 */
export default createAction(routes.securityEvents, async (ctx) => {
	let raw = await ctx.request.text();
	if (raw.trim() === "") {
		return json(
			{ err: "invalid_request", description: "The request carries no notice" },
			{ status: 400, headers: NO_STORE },
		);
	}

	let read = await wrap(() => readAccountPurge(raw, issuer(), env.CLIENT_ID));
	if (isFailure(read)) {
		ctx.log.warn("auth.keys_unavailable", { message: read.error.message });
		return new Response("Try again later", { status: 503, headers: NO_STORE });
	}

	let purge = read.data;
	if (isFailure(purge)) {
		ctx.log.warn("auth.security_event_refused", { message: purge.error.message });
		return json(
			{ err: "invalid_request", description: purge.error.message },
			{ status: 400, headers: NO_STORE },
		);
	}

	if (purge.data !== null) {
		await ctx.models.accountDeletions.enqueuePurged(purge.data.subjectId);
		ctx.log.note("accounts.purge_queued", { "subject.id": purge.data.subjectId });
	}

	return new Response(null, { status: 202, headers: NO_STORE });
});
