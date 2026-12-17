/**
 * `POST /.well-known/security-events`: where the identity provider pushes its security events
 * (RFC 8935). A deleted account is recorded and its erasure queued before the answer, since a
 * 2xx is what stops the provider from sending the notice again.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { json } from "@sdxc/http/response";
import { isFailure, wrap } from "@sdxc/result";
import { env } from "cloudflare:workers";
import { createAction } from "remix/router";

import { dispatcher } from "~/app/initializers/dispatcher";
import { issuer } from "~/app/initializers/issuer";
import jobs from "~/app/jobs";
import { requestAccountDeletion } from "~/app/models/registry";
import { readAccountPurge } from "~/app/services/account-purge";
import routes from "~/routes/web";

/** The answer headers for a machine whose message must be handled every time it is sent. */
const NO_STORE = { "Cache-Control": "no-store" };

/**
 * Answers 202 once the deletion is on record, 400 for a notice to refuse, 503 for one to resend.
 * The provider sends an empty notice to learn whether an app listens, and reads its 400 as a yes.
 */
export default createAction(routes.securityEvents, async (ctx) => {
	let raw = new TextDecoder().decode(await ctx.request.arrayBuffer());
	if (raw.trim() === "") return refuse("The request carries no notice");

	let read = await wrap(() => readAccountPurge(raw, issuer(), env.CLIENT_ID));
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
		let { subject } = purge.data;
		await requestAccountDeletion(subject);
		ctx.log.note("account.deletion_requested", { subject });

		/** The row is what promises the erasure, so a queue that refuses only delays it a day. */
		let queued = await wrap(() => dispatcher.enqueue(jobs.accounts.erase, { subject }));
		if (isFailure(queued)) {
			ctx.log.warn("account.erase_not_queued", { message: queued.error.message });
		}
	}

	return new Response(null, { status: 202, headers: NO_STORE });
});

/** The refusal RFC 8935 describes, for a notice that will never be accepted as it is. */
function refuse(description: string): Response {
	return json({ err: "invalid_request", description }, { status: 400, headers: NO_STORE });
}
