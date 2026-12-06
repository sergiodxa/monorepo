/**
 * What the echo socket says: a welcome as soon as it is accepted, then every text message
 * the page sends back in capitals, so a round trip shows both directions working.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DesktopSocket } from "@sdxc/desktop";

/** The first message every socket hears. */
export const ECHO_WELCOME = "Welcome to the echo socket";

/** Welcomes `socket` and answers each text message with it in capitals, until it closes. */
export function echo(socket: DesktopSocket): void {
	socket.send(ECHO_WELCOME);
	socket.addEventListener("message", (event) => {
		if (typeof event.data === "string") socket.send(event.data.toUpperCase());
	});
}
