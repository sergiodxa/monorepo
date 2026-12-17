/**
 * `/account/connections/finish` — connects the account a provider just authorized to whoever
 * asked for it. The provider's answer arrives at the sign-in callback and is sent on here, so it
 * passes the same guards as the page that started it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { addressKey } from "@sdxc/rate-limit";
import { createAction } from "remix/router";

import type { LinkOutcome } from "~/app/services/github-login";

import subjectAccess from "~/app/http/middleware/access";
import { requireSecondStepWhenOn } from "~/app/http/middleware/require-second-step";
import requireSubject from "~/app/http/middleware/require-subject";
import { takeLinking } from "~/app/http/middleware/session";
import { linkGitHub } from "~/app/services/github-login";
import { spendRateLimit } from "~/app/services/rate-limit";
import routes from "~/routes/web";

/** How long a person has at the provider before connecting starts over. */
const LINKING_TTL = 15 * 60 * 1000;

/**
 * GET /account/connections/finish — finishes a connection this browser started for this same
 * subject, once, and reports how it went on the list.
 */
export default createAction(routes.account.connectionFinish, {
	middleware: [requireSubject, subjectAccess, requireSecondStepWhenOn],
	handler: async (ctx) => {
		let limited = await spendRateLimit(ctx.limiters.login, addressKey(ctx.ip));
		if (limited) return limited;

		let linking = takeLinking(ctx.url.searchParams.get("state"));
		let current =
			linking?.subjectId === ctx.subject.id && Date.now() - linking.issuedAt < LINKING_TTL;
		let result: LinkOutcome = current ? await linkGitHub(ctx) : "failed";

		return redirect(routes.account.connections.index.href(null, { searchParams: { result } }), {
			status: redirect.Status.SeeOther,
		});
	},
});
