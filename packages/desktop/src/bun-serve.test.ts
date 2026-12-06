/**
 * Tests for `serve()` in the Bun runtime, with `Bun.serve` and its sockets faked: requests
 * reach the router on the host's Unix socket, a route's `upgradeWebSocket()` becomes Bun's
 * upgrade with the same `DesktopSocket`, and the host hears the server is ready.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { BunServeOptions, BunServer, BunSocket, UpgradeData } from "./bun-serve.js";
import type { DesktopSocket } from "./socket.js";

import { bunHost, bunServeOptions, serveWithBun } from "./bun-serve.js";
import { CHANNEL_GLOBAL } from "./macos/call.js";
import { SOCKET_HEADER, upgradeWebSocket } from "./socket.js";

/** A Bun server whose `upgrade` records what the runtime asked for and answers `accept`. */
function fakeServer(accept = true) {
	let upgrades: { data: UpgradeData; headers?: HeadersInit }[] = [];
	let server: BunServer = {
		upgrade(_request, options) {
			upgrades.push(options);
			return accept;
		},
	};
	return { server, upgrades };
}

/** A Bun socket carrying `data` that records what the server sent and how it closed. */
function fakeSocket(data: UpgradeData) {
	let sent: unknown[] = [];
	let closed: [number | undefined, string | undefined][] = [];
	let socket: BunSocket = {
		data,
		send(message) {
			sent.push(message);
			return 1;
		},
		close(code, reason) {
			closed.push([code, reason]);
		},
	};
	return { socket, sent, closed };
}

/** An upgrade request a page's `new WebSocket("/echo")` sends. */
function upgradeRequest(): Request {
	return new Request("http://127.0.0.1:50000/echo", {
		headers: { upgrade: "websocket", connection: "Upgrade", "sec-websocket-key": "x" },
	});
}

afterEach(() => {
	Reflect.deleteProperty(globalThis, CHANNEL_GLOBAL);
});

describe("bunServeOptions", () => {
	test("answers a request through the router on the given socket", async () => {
		let options = bunServeOptions(
			{ fetch: async (request) => new Response(new URL(request.url).pathname) },
			"/tmp/http.sock",
		);
		let response = await options.fetch(
			new Request("http://127.0.0.1:50000/notes"),
			fakeServer().server,
		);

		expect(options.unix).toBe("/tmp/http.sock");
		expect(await response?.text()).toBe("/notes");
	});

	test("drops a socket header a page sent on an ordinary request", async () => {
		let seen: string | null = "unset";
		let options = bunServeOptions(
			{
				fetch: async (request) => {
					seen = request.headers.get(SOCKET_HEADER);
					return new Response("ok");
				},
			},
			"/tmp/http.sock",
		);
		await options.fetch(
			new Request("http://127.0.0.1:50000/", { headers: { [SOCKET_HEADER]: "7" } }),
			fakeServer().server,
		);

		expect(seen).toBeNull();
	});

	test("answers 500 when the router throws", async () => {
		let options = bunServeOptions(
			{ fetch: () => Promise.reject(new Error("boom")) },
			"/tmp/http.sock",
		);
		let response = await options.fetch(new Request("http://127.0.0.1:50000/"), fakeServer().server);

		expect(response?.status).toBe(500);
	});

	test("upgrades a socket the route accepted and relays its frames both ways", async () => {
		let accepted: DesktopSocket | null = null;
		let received: unknown[] = [];
		let options: BunServeOptions = bunServeOptions(
			{
				fetch: async (request) => {
					let upgrade = upgradeWebSocket(request, { protocol: "chat" });
					if (isFailure(upgrade)) return new Response(null, { status: 426 });
					accepted = upgrade.data.socket;
					upgrade.data.socket.addEventListener("message", (event) => {
						received.push(event.data);
						upgrade.data.socket.send(
							`echo ${typeof event.data === "string" ? event.data : "binary"}`,
						);
					});
					return upgrade.data.response;
				},
			},
			"/tmp/http.sock",
		);
		let { server, upgrades } = fakeServer();
		let response = await options.fetch(upgradeRequest(), server);
		let upgrade = upgrades[0];
		if (upgrade === undefined) throw new Error("no upgrade");
		let bun = fakeSocket(upgrade.data);
		options.websocket.open(bun.socket);
		options.websocket.message(bun.socket, "hi");
		options.websocket.message(bun.socket, new Uint8Array([1, 2]));
		options.websocket.close(bun.socket, 1000, "bye");

		expect(response).toBeUndefined();
		expect(upgrade.headers).toEqual({ "sec-websocket-protocol": "chat" });
		expect(received[0]).toBe("hi");
		expect(new Uint8Array(received[1] as ArrayBuffer)).toEqual(new Uint8Array([1, 2]));
		expect(bun.sent[0]).toBe("echo hi");
		expect((accepted as DesktopSocket | null)?.readyState).toBe(3);
	});

	test("refuses an upgrade no route accepted, with the route's status", async () => {
		let options = bunServeOptions(
			{ fetch: async () => new Response(null, { status: 404 }) },
			"/tmp/http.sock",
		);
		let { server, upgrades } = fakeServer();
		let response = await options.fetch(upgradeRequest(), server);

		expect(response?.status).toBe(404);
		expect(upgrades).toEqual([]);
	});

	test("closes the route's socket when Bun cannot finish the handshake", async () => {
		let closed = false;
		let options = bunServeOptions(
			{
				fetch: async (request) => {
					let upgrade = upgradeWebSocket(request);
					if (isFailure(upgrade)) return new Response(null, { status: 426 });
					upgrade.data.socket.addEventListener("close", () => {
						closed = true;
					});
					return upgrade.data.response;
				},
			},
			"/tmp/http.sock",
		);
		let response = await options.fetch(upgradeRequest(), fakeServer(false).server);

		expect(response?.status).toBe(400);
		expect(closed).toBe(true);
	});
});

describe("serveWithBun", () => {
	test("serves on the host's socket, then tells the host it listens", () => {
		let served: BunServeOptions[] = [];
		let ready = 0;
		Reflect.set(globalThis, CHANNEL_GLOBAL, {
			postMessage: () => Promise.resolve({ ok: true }),
			ready: () => {
				ready += 1;
			},
		});
		serveWithBun(
			{ fetch: async () => new Response("ok") },
			{ serve: (options) => served.push(options), socket: "/tmp/http.sock" },
		);

		expect(served.map((options) => options.unix)).toEqual(["/tmp/http.sock"]);
		expect(ready).toBe(1);
	});
});

describe("bunHost", () => {
	test("is null outside the Bun runtime the host starts", () => {
		expect(bunHost()).toBeNull();
	});
});
