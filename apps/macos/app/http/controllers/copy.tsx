/**
 * The Copy button beside each note. It copies that note to the macOS clipboard and
 * redirects home with a confirmation, so the button works as a plain form post.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRedirectResponse } from "remix/response/redirect";
import { createAction } from "remix/router";

import { copyNote } from "~/app/services/desktop";
import routes from "~/routes/web";

/** The session key the confirmation is flashed under. */
export const COPIED_KEY = "copied";

/**
 * Copies the note at the posted `index` of the list as the home page shows it. An index
 * outside the list, or a copy outside the app, redirects home without a confirmation.
 */
export default createAction(routes.copy, async (ctx) => {
	let form = await ctx.request.formData();
	let index = Number(form.get("index"));
	let note = Number.isInteger(index) ? (await ctx.notes.list())[index] : undefined;
	if (note !== undefined && (await copyNote(note.body))) ctx.session.flash(COPIED_KEY, note.body);
	return createRedirectResponse(new URL(routes.home.index.href(), ctx.request.url), {
		status: 303,
		headers: { "cache-control": "no-store" },
	});
});
