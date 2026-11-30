/**
 * `POST /showcase/:slug/demo/<kind>/<post>` — a comment from a demo blog's reply form. The
 * comment is read and dropped, since the blog is invented, and the reader lands back on the
 * post told it awaits moderation, so the form behaves like a real one without storing anything.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import * as s from "remix/data-schema";
import { createAction } from "remix/router";

import { demoBlogHref } from "~/resources/views/demo-blogs";
import routes from "~/routes/web";

/** The `:slug` and the post path the form posted under. */
const PARAMS = s.object({ slug: s.string(), page: s.string() });

/** A comment as the reply form posts it; the name and website stay optional. */
const COMMENT = s.object({ comment: s.string() });

/** The query a held comment lands on, which the post page reads. */
export const COMMENTED_PARAM = "commented";

/** The query naming the comment a reply answers, which opens the form under that comment. */
export const REPLY_TO_PARAM = "replyto";

/** The fragment of the reply form, where the acknowledgement is drawn. */
export const REPLY_FRAGMENT = "reply";

/**
 * Answers a comment with a redirect back to the post's reply form, marked as held when the
 * post carried a comment, so a reload never posts twice.
 */
export default createAction(routes.showcase.demoAction, async (ctx) => {
	let { page, slug } = s.parse(PARAMS, ctx.params);
	let parsed = await validate(ctx.formData, COMMENT);
	let post = demoBlogHref(slug)(page);
	let held = !isFailure(parsed) && parsed.data.comment.trim() !== "";
	let location = held
		? `${post}?${COMMENTED_PARAM}=1#${REPLY_FRAGMENT}`
		: `${post}#${REPLY_FRAGMENT}`;
	return new Response(null, { status: 303, headers: { Location: location } });
});
