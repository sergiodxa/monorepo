/**
 * The fetch router the hidden WebKit view runs. Routes are mapped here, in this
 * module, because the shell ships the app as one script: a dynamic import would
 * ask for a second file the view does not have.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRouter } from "remix/router";

import type { NoteStore } from "~/app/models/notes";

import { about } from "~/app/http/controllers/about";
import defaultHandler from "~/app/http/controllers/default-handler";
import { home } from "~/app/http/controllers/home";
import { createNoteStore } from "~/app/models/notes";
import routes from "~/routes/web";

/** WebKit asks for a favicon on its own. An empty response keeps the not-found page out of that slot. */
function favicon() {
	return new Response(null, { status: 204 });
}

/**
 * A router over `store`. Omitting the store builds a new empty one, which is
 * what the shell's single process does at startup.
 */
export function createWebRouter(store: NoteStore = createNoteStore()) {
	let router = createRouter({ defaultHandler });
	router.map(routes.home, home(store));
	router.map(routes.about, about);
	router.map(routes.favicon, favicon);
	return router;
}
