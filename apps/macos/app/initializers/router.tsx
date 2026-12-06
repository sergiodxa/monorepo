/**
 * The fetch router the hidden WebKit view runs. Every route loads its controller
 * through `lazy()`: the server bundle is split into chunks the view imports from
 * the server origin when a request first reaches them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { KeyValueStorage } from "@sdxc/desktop";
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
	/** Where notes and the session secret live. Defaults to a fresh in-memory storage. */
	storage?: KeyValueStorage;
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
 * A router over `storage`. The window passes the hidden view's `localStorage`, so
 * notes and sessions survive a quit; a test passes nothing and starts empty.
 */
export function createWebRouter({ storage = createMemoryStorage() }: WebRouterOptions = {}) {
	let router = createRouter({
		middleware: [createSessionMiddleware(storage), notes(createNoteStore(storage))],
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
		routes.system,
		lazy(() => import("~/app/http/controllers/system")),
	);
	return router;
}
