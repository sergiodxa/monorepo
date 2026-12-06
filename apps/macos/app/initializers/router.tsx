/**
 * The fetch router the hidden WebKit view runs. Every route loads its controller
 * through `lazy()`: the server bundle is split into chunks the view imports from
 * the server origin when a request first reaches them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { KeyValueStorage } from "@sdxc/desktop";
import type { Database } from "remix/data-table";
import type { RouterContext } from "remix/router";

import { createMemoryStorage } from "@sdxc/desktop";
import { lazy } from "@sdxc/lazy-route";
import { createRouter } from "remix/router";

import defaultHandler from "~/app/http/controllers/default-handler";
import notes from "~/app/http/middleware/notes";
import { createSessionMiddleware } from "~/app/initializers/session";
import { createNoteStore } from "~/app/models/notes";
import routes from "~/routes/web";

/** What the router keeps between requests. */
export interface WebRouterOptions {
	/** Where the session secret lives. Defaults to a fresh in-memory storage. */
	storage?: KeyValueStorage;
	/** The migrated SQLite database the notes live in. */
	database: Database;
}

/** The context a handler sees once the global middleware has run. */
export type AppContext = RouterContext<ReturnType<typeof createWebRouter>>;

declare module "remix/router" {
	/** Types route helpers such as `createController` with the context the global chain builds. */
	interface RouterTypes {
		context: AppContext;
	}
}

/**
 * A router over `database` and `storage`. The window passes the app's SQLite database and
 * the hidden view's `localStorage`, so notes and sessions survive a quit.
 */
export function createWebRouter({ storage = createMemoryStorage(), database }: WebRouterOptions) {
	let router = createRouter({
		middleware: [createSessionMiddleware(storage), notes(createNoteStore(database))],
		defaultHandler,
	});
	router.map(
		routes.home,
		lazy(() => import("~/app/http/controllers/home")),
	);
	router.map(
		routes.about,
		lazy(() => import("~/app/http/controllers/about")),
	);
	router.map(
		routes.favicon,
		lazy(() => import("~/app/http/controllers/favicon")),
	);
	router.map(
		routes.copy,
		lazy(() => import("~/app/http/controllers/copy")),
	);
	router.map(
		routes.settings,
		lazy(() => import("~/app/http/controllers/settings")),
	);
	router.map(
		routes.vault,
		lazy(() => import("~/app/http/controllers/vault")),
	);
	router.map(
		routes.vaultUnlock,
		lazy(() => import("~/app/http/controllers/vault-unlock")),
	);
	router.map(
		routes.vaultLock,
		lazy(() => import("~/app/http/controllers/vault-lock")),
	);
	router.map(
		routes.note,
		lazy(() => import("~/app/http/controllers/note")),
	);
	router.map(
		routes.noteWindow,
		lazy(() => import("~/app/http/controllers/note-window")),
	);
	router.map(
		routes.noteShare,
		lazy(() => import("~/app/http/controllers/note-share")),
	);
	router.map(
		routes.noteRemind,
		lazy(() => import("~/app/http/controllers/note-remind")),
	);
	router.map(
		routes.noteSpeech,
		lazy(() => import("~/app/http/controllers/note-speech")),
	);
	router.map(
		routes.windows,
		lazy(() => import("~/app/http/controllers/windows")),
	);
	router.map(
		routes.window,
		lazy(() => import("~/app/http/controllers/window")),
	);
	router.map(
		routes.export,
		lazy(() => import("~/app/http/controllers/export")),
	);
	router.map(
		routes.import,
		lazy(() => import("~/app/http/controllers/import")),
	);
	router.map(
		routes.clear,
		lazy(() => import("~/app/http/controllers/clear")),
	);
	router.map(
		routes.reveal,
		lazy(() => import("~/app/http/controllers/reveal")),
	);
	router.map(
		routes.quickLook,
		lazy(() => import("~/app/http/controllers/quick-look")),
	);
	router.map(
		routes.noteEvents,
		lazy(() => import("~/app/http/controllers/note-events")),
	);
	router.map(
		routes.echo,
		lazy(() => import("~/app/http/controllers/echo")),
	);
	router.map(
		routes.crashes,
		lazy(() => import("~/app/http/controllers/crashes")),
	);
	router.map(
		routes.system,
		lazy(() => import("~/app/http/controllers/system")),
	);
	return router;
}
