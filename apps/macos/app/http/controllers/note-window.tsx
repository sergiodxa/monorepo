/**
 * The Open in window button beside a note. It opens the note's page in a new app window
 * titled with the note, and the page that posted stays where it was.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import { numberParam } from "~/app/http/validators/params";
import { openNoteWindow } from "~/app/services/desktop";
import { errorText, flashNotice } from "~/app/services/notice";
import routes from "~/routes/web";

import { redirectTo } from "./page";

/** Opens the note at `:index` in its own window, then comes back home. */
export default createAction(routes.noteWindow, async (ctx) => {
	let index = numberParam(ctx.params, "index");
	let note = index === undefined ? undefined : (await ctx.notes.list())[index];
	if (index !== undefined && note !== undefined) {
		let opened = await openNoteWindow(note, index);
		if (isFailure(opened)) {
			flashNotice(ctx.session, {
				kind: "warning",
				title: ctx.intl.t("notices.windowNotOpened"),
				body: errorText(ctx.intl.t, opened.error),
			});
		}
	}
	return redirectTo(ctx.request, routes.home.index.href());
});
