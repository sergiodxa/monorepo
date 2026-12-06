/**
 * The home page and the form action. GET renders the notes `ctx.notes` holds and
 * the confirmation the session flashed. POST records one and redirects back, so a
 * refresh does not submit it again.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createRedirectResponse } from "remix/response/redirect";
import { createController } from "remix/router";

import type { AppContext } from "~/app/initializers/router";

import { NoteSchema } from "~/app/http/validators/note";
import { NOTE_MAX_LENGTH } from "~/config/notes";
import HomeView from "~/resources/views/home";
import routes from "~/routes/web";

import { page } from "./page";

/** The sentence a refused submission gets back, shown beside the field. */
const INVALID_NOTE = `Write a note of up to ${NOTE_MAX_LENGTH} characters before adding it.`;

/** The session key the action flashes the added note under, for the next GET to confirm. */
const ADDED_KEY = "added";

export default createController(routes.home, {
	actions: {
		/** Lists the notes, with the note the last POST added named once above them. */
		index(ctx) {
			let added = ctx.session.get(ADDED_KEY);
			return renderHome(ctx, { added: typeof added === "string" ? added : undefined });
		},
		/** Records a valid note and redirects home with 303; an invalid one gets the form back with 400. */
		async action(ctx) {
			let form = await ctx.request.clone().formData();
			let submission = await validate(ctx.request, NoteSchema);
			if (isFailure(submission)) {
				let value = form.get("body");
				return renderHome(
					ctx,
					{ error: INVALID_NOTE, value: typeof value === "string" ? value : undefined },
					400,
				);
			}
			let body = submission.data.body.trim();
			ctx.notes.add(body);
			ctx.session.flash(ADDED_KEY, body);
			let location = new URL(routes.home.index.href(), ctx.request.url);
			return createRedirectResponse(location, {
				status: 303,
				headers: { "cache-control": "no-store" },
			});
		},
	},
});

/**
 * The home document for `ctx`'s notes.
 *
 * @param status 200 for a plain view, 400 when the action is sending the form back.
 */
function renderHome(
	ctx: AppContext,
	message: { added?: string; error?: string; value?: string },
	status = 200,
): Promise<Response> {
	return page(
		"Notes",
		<HomeView
			notes={ctx.notes.list()}
			added={message.added}
			error={message.error}
			value={message.value}
		/>,
		status,
	);
}
