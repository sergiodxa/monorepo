/**
 * What the echo socket says: a welcome as soon as it is accepted, then every text message
 * the page sends back in capitals, so a round trip shows both directions working.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DesktopSocket } from "@sdxc/desktop";

/** Sends `socket` the `welcome` line and answers each text message in capitals, until it closes. */
export function echo(socket: DesktopSocket, welcome: string): void {
	socket.send(welcome);
	socket.addEventListener("message", (event) => {
		if (typeof event.data === "string") socket.send(event.data.toUpperCase());
	});
}
