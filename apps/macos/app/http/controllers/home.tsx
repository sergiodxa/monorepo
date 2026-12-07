/**
 * The home page and the form action. GET renders the notes `ctx.notes` holds, in the
 * order the settings pick, and the confirmation the session flashed. POST records one,
 * updates the dock, widget and Spotlight, taps the trackpad and chimes, and redirects back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as sound from "@sdxc/desktop/macos/sound";
import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createRedirectResponse } from "remix/response/redirect";
import { createController } from "remix/router";

import type { AppContext } from "~/app/initializers/router";

import { COPIED_KEY } from "~/app/http/controllers/copy";
import { NoteSchema } from "~/app/http/validators/note";
import { celebrateSaved, notifySaved, ordered, syncDesktop } from "~/app/services/desktop";
import { takeNotice } from "~/app/services/notice";
import { exportOpener, lastExport } from "~/app/services/transfer";
import { NOTE_MAX_LENGTH } from "~/config/notes";
import HomeView from "~/resources/views/home";
import routes from "~/routes/web";

import { page } from "./page";

/** The session key the action flashes the added note under, for the next GET to confirm. */
const ADDED_KEY = "added";

export default createController(routes.home, {
	actions: {
		/** Lists the notes, with the note the last POST added or copied named once above them. */
		index(ctx) {
			let added = ctx.session.get(ADDED_KEY);
			let copied = ctx.session.get(COPIED_KEY);
			return renderHome(ctx, {
				added: typeof added === "string" ? added : undefined,
				copied: typeof copied === "string" ? copied : undefined,
			});
		},
		/** Records a valid note and redirects home with 303; an invalid one beeps and gets the form back with 400. */
		async action(ctx) {
			let form = await ctx.request.clone().formData();
			let submission = await validate(ctx.request, NoteSchema);
			if (isFailure(submission)) {
				await sound.beep();
				let value = form.get("body");
				return renderHome(
					ctx,
					{
						error: ctx.intl.t("home.invalid", { max: NOTE_MAX_LENGTH }),
						value: typeof value === "string" ? value : undefined,
					},
					400,
				);
			}
			let body = submission.data.body.trim();
			await ctx.notes.add(body);
			ctx.session.flash(ADDED_KEY, body);
			let notes = await ctx.notes.list();
			let [saved = { id: 0, body }] = notes;
			await Promise.all([
				syncDesktop(notes, ctx.intl),
				notifySaved(saved, ctx.intl),
				celebrateSaved(),
			]);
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
async function renderHome(
	ctx: AppContext,
	message: { added?: string; copied?: string; error?: string; value?: string },
	status = 200,
): Promise<Response> {
	return page(
		ctx.intl,
		ctx.intl.t("titles.home"),
		<HomeView
			notes={await ordered((await ctx.notes.list()).map((note, index) => ({ ...note, index })))}
			revision={ctx.notes.revision()}
			notice={takeNotice(ctx.session)}
			exported={lastExport(ctx.session) !== undefined}
			openWith={await exportOpener(ctx.session)}
			added={message.added}
			copied={message.copied}
			error={message.error}
			value={message.value}
		/>,
		status,
	);
}
