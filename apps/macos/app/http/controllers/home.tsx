/**
 * The home page and the form action. GET renders the notes the store holds.
 * POST records one and redirects back, so a refresh does not submit it again.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import { validate } from "@sdxc/validate";
import { createRedirectResponse } from "remix/response/redirect";
import { createController } from "remix/router";

import type { NoteStore } from "~/app/models/notes";

import { NoteSchema } from "~/app/http/validators/note";
import HomeView from "~/resources/views/home";
import routes from "~/routes/web";

import { page } from "./page";

/** The sentence a blank submission gets back, shown above the form. */
const BLANK_NOTE = "Write a note before adding it.";

/**
 * The home controller bound to `store`. The same store serves the list and the
 * action, so the note recorded here is the one the next GET renders.
 */
export function home(store: NoteStore) {
	return createController(routes.home, {
		actions: {
			index() {
				return renderHome(store);
			},
			async action(ctx) {
				let submission = await validate(ctx.request, NoteSchema);
				if (isFailure(submission)) return renderHome(store, BLANK_NOTE, 400);
				let body = submission.data.body.trim();
				if (body.length === 0) return renderHome(store, BLANK_NOTE, 400);
				store.add(body);
				let location = new URL(routes.home.index.href(), ctx.request.url);
				return createRedirectResponse(location, {
					status: 303,
					headers: { "cache-control": "no-store" },
				});
			},
		},
	});
}

/**
 * The home document, with `error` above the form when the last submit was refused.
 *
 * @param status 200 for a plain view, 400 when the action is sending the form back.
 */
function renderHome(store: NoteStore, error?: string, status = 200): Promise<Response> {
	return page("Notes", <HomeView notes={store.list()} error={error} />, status);
}
