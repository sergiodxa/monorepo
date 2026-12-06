/**
 * Installs a fetch router as the server of a desktop window. The hidden WebKit view
 * runs the bundled script that calls this, and the Swift host looks the handler up
 * on `globalThis` for every request the visible window makes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DesktopHandler, Fetcher } from "./bridge.js";
import type { KeyValueStorage } from "./storage.js";

import { createBridge } from "./bridge.js";
import { createCookieJar } from "./cookie-jar.js";
import { installResponse } from "./response.js";

/** The `globalThis` property the Swift host calls. Both sides spell it this way. */
export const HANDLER_GLOBAL = "__sdxcDesktop";

/** How the window's server keeps state between requests. */
export interface ServeOptions {
	/**
	 * Where cookies with an expiry are kept, so a signed-in session survives a quit.
	 * Pass the hidden view's `localStorage`; without one, every cookie ends with the process.
	 */
	storage?: KeyValueStorage;
}

/**
 * Makes `app` answer the window's requests and returns the handler it installed,
 * which a test calls directly with what Swift would send. It also replaces this
 * realm's `Response` with one whose headers keep `Set-Cookie`, so cookies reach the jar.
 *
 * @example serve(createRouter(), { storage: localStorage });
 */
export function serve(app: Fetcher, options: ServeOptions = {}): DesktopHandler {
	installResponse();
	let handler = createBridge(app, createCookieJar(options.storage));
	Reflect.set(globalThis, HANDLER_GLOBAL, handler);
	return handler;
}
