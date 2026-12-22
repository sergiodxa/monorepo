/**
 * HTTP controller for the link a reply email carries to stop them. The signed link alone names
 * the commenter, so it works signed out: `GET` shows the choice, since mail scanners open every
 * link, and `POST` makes it, for the reader's button or a mailbox provider's one-click request.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { redirect } from "@sdxc/http/response";
import { isOneClickUnsubscribe } from "@sdxc/mail/unsubscribe";
import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createController } from "remix/router";

import type { AppContext } from "~/app/initializers/router";

import { getEnv } from "~/app/http/middleware/env";
import { ReplyEmailsSchema } from "~/app/http/validators/story-comments";
import { replyEmailsReader } from "~/app/services/stories/comment-emails";
import { ReplyEmailsView } from "~/resources/views/stories/reply-emails";
import routes from "~/routes/web";

/** The page is one person's, so no cache keeps it and no search engine lists it. */
const PAGE_HEADERS = {
	"cache-control": "no-store",
	"x-robots-tag": "noindex",
	"referrer-policy": "no-referrer",
};

/** The commenter the link names, while their account exists. */
async function readerOf(ctx: AppContext, token: string | undefined): Promise<string | null> {
	let userId = await replyEmailsReader(getEnv("COOKIE_SESSION_SECRET"), token ?? "");
	if (userId === null) return null;
	let user = await ctx.models.users.find(userId);
	return user?.id ?? null;
}

/** The page for a link that names nobody. */
function unknownLink(ctx: AppContext): Promise<Response> | Response {
	return ctx.render(
		ReplyEmailsView,
		{ action: ctx.url.pathname, on: null },
		{ status: 404, headers: PAGE_HEADERS },
	);
}

export default createController(routes.replyEmails, {
	actions: {
		/** Whether the commenter gets reply emails, with the button that switches it. */
		async index(ctx) {
			let userId = await readerOf(ctx, ctx.params.token);
			if (userId === null) return unknownLink(ctx);
			let on = await ctx.models.storyCommenters.wantsReplyEmails(userId);
			return ctx.render(
				ReplyEmailsView,
				{ action: ctx.url.pathname, on },
				{ headers: PAGE_HEADERS },
			);
		},

		/**
		 * Turns reply emails off or back on and shows the result. A provider's one-click request
		 * only ever turns them off, and gets an empty `200`, the answer it retries without.
		 */
		async action(ctx) {
			let form = ctx.get(FormData) ?? new FormData();
			let oneClick = isOneClickUnsubscribe(form);
			let userId = await readerOf(ctx, ctx.params.token);
			if (userId === null) return oneClick ? new Response(null) : unknownLink(ctx);
			if (oneClick) {
				await ctx.models.storyCommenters.setReplyEmails(userId, false);
				return new Response(null);
			}
			let parsed = await validate(form, ReplyEmailsSchema);
			if (isFailure(parsed)) return new Response("Invalid choice", { status: 422 });
			await ctx.models.storyCommenters.setReplyEmails(userId, parsed.data.replies === "on");
			return redirect(ctx.url.pathname, { status: redirect.Status.SeeOther });
		},
	},
});
