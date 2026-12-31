/**
 * Keeps an open page current with the source. The server restarts when a file it loaded
 * changes, so the page holds a socket to it and reloads once the next server answers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { RELOAD_PATH } from "./names.js";

/** How long to wait between tries while the server is down. */
const RETRY_MS = 100;

/**
 * Calls `reload` when the server restarts, and when it says the set of story files changed.
 *
 * @param reload - Brings the page up to date.
 */
export function onServerChange(reload: () => void): void {
	connect(false);

	function connect(isRestart: boolean) {
		let socket = new WebSocket(RELOAD_PATH);
		let opened = false;
		socket.addEventListener("open", () => {
			opened = true;
			if (isRestart) reload();
		});
		socket.addEventListener("message", () => reload());
		socket.addEventListener("close", () => {
			setTimeout(() => connect(isRestart || opened), RETRY_MS);
		});
	}
}
