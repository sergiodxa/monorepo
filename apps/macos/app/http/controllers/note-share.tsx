/**
 * Share on a note's page: the macOS share picker, offering the note's text to Messages,
 * Mail, Notes and every other share extension, pointing at the window it was asked from.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as shell from "@sdxc/desktop/macos/shell";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import { numberParam } from "~/app/http/validators/params";
import { errorText, flashNotice } from "~/app/services/notice";
import routes from "~/routes/web";

import { redirectTo } from "./page";

/** Shares the note at `:index` and comes back to its page, saying why when macOS refused. */
export default createAction(routes.noteShare, async (ctx) => {
	let index = numberParam(ctx.params, "index");
	let note = index === undefined ? undefined : (await ctx.notes.list())[index];
	if (index === undefined || note === undefined) {
		return redirectTo(ctx.request, routes.home.index.href());
	}
	let shared = await shell.share({ text: note.body });
	if (isFailure(shared)) {
		flashNotice(ctx.session, {
			kind: "warning",
			title: ctx.intl.t("notices.shareFailed"),
			body: errorText(ctx.intl.t, shared.error),
		});
	}
	return redirectTo(ctx.request, routes.note.href({ index: String(index) }));
});
