/**
 * The Read Aloud and Stop buttons on a note's page: the posted `intent` starts reading the
 * note with the Mac's voice or stops it, and the page comes back while it speaks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import { numberParam } from "~/app/http/validators/params";
import { readAloud, stopReading } from "~/app/services/note-actions";
import routes from "~/routes/web";

import { redirectTo } from "./page";

/** Reads the note at `:index` aloud for `intent=read`, and stops for any other intent. */
export default createAction(routes.noteSpeech, async (ctx) => {
	let index = numberParam(ctx.params, "index");
	let note = index === undefined ? undefined : (await ctx.notes.list())[index];
	if (index === undefined || note === undefined) {
		return redirectTo(ctx.request, routes.home.index.href());
	}
	let form = await ctx.request.formData();
	if (form.get("intent") === "read") await readAloud(note.body);
	else await stopReading();
	return redirectTo(ctx.request, routes.note.href({ index: String(index) }));
});
