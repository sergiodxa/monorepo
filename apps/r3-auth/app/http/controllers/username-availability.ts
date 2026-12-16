/**
 * `GET /usernames/availability?username=` — tells a form whether a username is free while
 * it is typed. Only someone who proved who they are gets an answer, so the names in use are
 * never readable by the public, and each person's checks have a budget.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { badRequest, ok, unauthorized } from "@sdxc/http/response/json";
import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createAction } from "remix/router";

import type { AppContext } from "~/app/initializers/router";

import { getAccessToken } from "~/app/http/middleware/session";
import { getHeldSignIn } from "~/app/http/responses/held-sign-in";
import { UsernameQuerySchema } from "~/app/http/validators/username";
import { getSubjectFromAccessToken } from "~/app/services/access-token-claims";
import { spendRateLimit } from "~/app/services/rate-limit";
import routes from "~/routes/web";

/** An answer belongs to one person and one moment, so nothing keeps it. */
const NO_STORE: HeadersInit = { "Cache-Control": "private, no-store" };

/**
 * Who is asking: the new person at the onboarding step, whose sign-in is proved and still
 * held, or the signed-in subject of this browser's session.
 */
async function askingSubject(ctx: AppContext) {
	let held = await getHeldSignIn(ctx, "onboarding");
	let accessToken = getAccessToken();
	let subjectId = held?.subjectId ?? (accessToken ? getSubjectFromAccessToken(accessToken) : null);
	return subjectId ? await ctx.models.subjects.find(subjectId) : null;
}

/** Answers `{ available }`; a person's own username is available to them. */
export default createAction(routes.usernameAvailability, async (ctx) => {
	let subject = await askingSubject(ctx);
	if (!subject) return unauthorized({ message: "Sign in first" }, { headers: NO_STORE });

	let limited = await spendRateLimit(ctx.limiters.username, subject.id);
	if (limited) return limited;

	let query = await validate(ctx.url.searchParams, UsernameQuerySchema);
	if (isFailure(query)) return badRequest({ message: "Invalid username" }, { headers: NO_STORE });

	let { username } = query.data;
	let available =
		username === subject.username || !(await ctx.models.subjects.usernameTaken(username));
	return ok({ available }, { headers: NO_STORE });
});
