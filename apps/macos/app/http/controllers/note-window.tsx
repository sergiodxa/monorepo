/**
 * The Open in window button beside a note. It opens the note's page in a new app window
 * titled with the note, and the page that posted stays where it was.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { windows } from "@sdxc/desktop/native";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import { numberParam } from "~/app/http/validators/params";
import { flashNotice } from "~/app/services/notice";
import routes from "~/routes/web";

import { redirectTo } from "./page";

/** The longest window title, so a long note does not stretch the title bar. */
const TITLE_LENGTH = 40;

/** Opens the note at `:index` in its own window, then comes back home. */
export default createAction(routes.noteWindow, async (ctx) => {
	let index = numberParam(ctx.params, "index");
	let note = index === undefined ? undefined : (await ctx.notes.list())[index];
	if (index !== undefined && note !== undefined) {
		let title =
			note.body.length > TITLE_LENGTH ? `${note.body.slice(0, TITLE_LENGTH)}…` : note.body;
		let opened = await windows.open(routes.note.href({ index: String(index) }), {
			title,
			width: 440,
			height: 320,
		});
		if (isFailure(opened)) {
			flashNotice(ctx.session, {
				kind: "warning",
				title: "The window did not open",
				body: opened.error.message,
			});
		}
	}
	return redirectTo(ctx.request, routes.home.index.href());
});
