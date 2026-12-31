/**
 * Puts the stories server on a port of this machine, with the socket each open page holds to learn
 * that the server changed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { RELOAD_PATH } from "../browser/names.js";

import { StoriesServer } from "./server.js";

/** The channel every open page listens on. */
const PAGES = "pages";

/** A stories server that is taking requests. */
export interface Listening {
	/** Where it answers, without a trailing slash. */
	origin: string;
	/** Reloads every open page. */
	reloadPages: () => void;
	stop(): Promise<void>;
}

/**
 * Serves the stories of the app in `root`.
 *
 * @param root - Absolute path of the app's folder.
 * @param port - The port to take; 0 picks a free one.
 * @throws When the port is taken, with the code `EADDRINUSE`.
 */
export function listen(root: string, port: number): Listening {
	let stories = new StoriesServer(root);
	let server = Bun.serve({
		hostname: "127.0.0.1",
		port,
		idleTimeout: 0,
		fetch(request, bun) {
			if (new URL(request.url).pathname === RELOAD_PATH && bun.upgrade(request)) return undefined;
			return stories.fetch(request);
		},
		websocket: {
			open(socket) {
				socket.subscribe(PAGES);
			},
			message() {},
		},
	});
	return {
		origin: `http://localhost:${server.port}`,
		reloadPages: () => void server.publish(PAGES, "changed"),
		stop: () => server.stop(true),
	};
}
