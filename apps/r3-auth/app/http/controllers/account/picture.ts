/**
 * `GET /account/picture`: the picture the signed-in person just uploaded, shown to them alone
 * while it waits for its check. Everyone else is answered by `/user/:username/avatar`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { createAction } from "remix/router";

import requireSubject from "~/app/http/middleware/require-subject";
import { AVATAR_CONTENT_TYPE, openWaitingAvatar } from "~/app/models/avatars";
import { pictureSrc } from "~/app/services/picture-url";
import routes from "~/routes/web";

/** The picture may never be shown to anyone else, so no cache keeps it. */
const PRIVATE: HeadersInit = {
	"Cache-Control": "private, no-store",
	"Content-Type": AVATAR_CONTENT_TYPE,
	"X-Content-Type-Options": "nosniff",
};

/** Answers with the waiting picture, or leads to the current one when none waits anymore. */
export default createAction(routes.account.picture, {
	middleware: [requireSubject],
	handler: async (ctx) => {
		let { id, avatar_waiting_at } = ctx.subject;
		let picture =
			avatar_waiting_at === null ? null : await openWaitingAvatar(id, avatar_waiting_at);
		if (picture) return new Response(picture, { headers: PRIVATE });
		return redirect(pictureSrc(ctx.subject), {
			status: redirect.Status.SeeOther,
			headers: { "Cache-Control": "private, no-store" },
		});
	},
});
