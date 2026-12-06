/**
 * Installs a fetch router as the server of a desktop app. The hidden WebKit view runs the
 * bundled script that calls this, and the Swift host looks the handler up on `globalThis`
 * for every request its loopback server receives from a page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DesktopHandler, Fetcher } from "./bridge.js";

import { createBridge } from "./bridge.js";
import { bunHost, serveWithBun } from "./bun-serve.js";
import { installFetch } from "./fetch.js";
import { installResponse } from "./response.js";

/** The `globalThis` property the Swift host calls. Both sides spell it this way. */
export const HANDLER_GLOBAL = "__sdxcDesktop";

/**
 * Makes `app` answer the pages' requests and returns the bridge handler, which a test calls
 * with what Swift would send. In WebKit it keeps `Set-Cookie` on `Response` and sends `fetch()`
 * to other origins through URLSession; in the Bun runtime the router listens on the host's socket.
 *
 * @example serve(createRouter());
 */
export function serve(app: Fetcher): DesktopHandler {
	let bun = bunHost();
	if (bun !== null) {
		serveWithBun(app, bun);
		return createBridge(app);
	}
	installResponse();
	installFetch();
	let handler = createBridge(app);
	Reflect.set(globalThis, HANDLER_GLOBAL, handler);
	return handler;
}
