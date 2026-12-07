/**
 * Tests for the echo socket's side of the conversation: a welcome first, then each text
 * message back in capitals.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { DesktopSocket } from "@sdxc/desktop";
import { expect, test, vi } from "vitest";

import { echo } from "~/app/services/echo";

test("welcomes the page, then echoes text in capitals and ignores bytes", () => {
	let socket = new DesktopSocket("http://127.0.0.1:52001/socket/echo");
	let send = vi.spyOn(socket, "send");
	echo(socket, "Welcome");
	socket.dispatchEvent(new MessageEvent("message", { data: "hello" }));
	socket.dispatchEvent(new MessageEvent("message", { data: new ArrayBuffer(2) }));

	expect(send.mock.calls).toEqual([["Welcome"], ["HELLO"]]);
});
