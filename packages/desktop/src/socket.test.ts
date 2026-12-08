/**
 * WebSockets through the handler Swift calls: an upgrade request opens a socket on the
 * route that matches it, page frames and closes arrive as `socket` events, and the
 * route's frames and close leave as `socket` native calls, stubbed here in Swift's place.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRouter } from "@remix-run/fetch-router";
import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, expect, test, vi } from "vitest";

import type { NativeStub, NativeStubs } from "./test.js";

import { HANDLER_GLOBAL, serve } from "./serve.js";
import { DesktopSocket, upgradeWebSocket } from "./socket.js";
import { stubNative } from "./test.js";

/** The origin the loopback server gives every page. */
const ORIGIN = "http://127.0.0.1:52001";

/** The headers WebKit sends with a page's upgrade request. */
const UPGRADE_HEADERS = {
	upgrade: "websocket",
	connection: "Upgrade",
	"sec-websocket-version": "13",
	"sec-websocket-key": "dGhlIHNhbXBsZSBub25jZQ==",
	origin: ORIGIN,
	cookie: "session=abc",
};

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => {
	STUB.native?.restore();
	Reflect.deleteProperty(globalThis, HANDLER_GLOBAL);
});

/** Answers every `socket` call the way the host does while the page is connected. */
function stubSockets(overrides: NativeStubs = {}): NativeStub {
	let native = stubNative({
		"socket.accept": { value: null },
		"socket.reject": { value: null },
		"socket.deliver": { value: null },
		"socket.end": { value: null },
		...overrides,
	});
	STUB.native = native;
	return native;
}

/** The `socket` calls made, as `method` and arguments, in order. */
function socketCalls(native: NativeStub) {
	return native.calls
		.filter((message) => message.module === "socket")
		.map((message) => ({ method: message.method, ...message.args }));
}

/** A router whose `/live` route echoes every frame and records what it saw. */
function echoRouter() {
	let seen: { url: string; headers: Headers; closed: CloseEvent[] } = {
		url: "",
		headers: new Headers(),
		closed: [],
	};
	let router = createRouter();
	router.get("/live", ({ request }) => {
		seen.url = request.url;
		seen.headers = request.headers;
		let upgrade = upgradeWebSocket(request, { protocol: "chat" });
		if (isFailure(upgrade)) return new Response(null, { status: 426 });
		let { socket, response } = upgrade.data;
		socket.addEventListener("message", (event) => socket.send(event.data));
		socket.addEventListener("close", (event) => seen.closed.push(event));
		return response;
	});
	router.get("/closed", () => new Response("no", { status: 403 }));
	return { router, seen };
}

test("an upgrade opens a socket on the route that matches it, which echoes text", async () => {
	let native = stubSockets();
	let { router, seen } = echoRouter();
	let handle = serve(router);

	await handle.socket(1, {
		type: "open",
		url: `${ORIGIN}/live`,
		headers: { ...UPGRADE_HEADERS, "sec-websocket-protocol": "chat, json" },
	});
	await handle.socket(1, { type: "message", text: "hello" });

	expect(seen.url).toBe(`${ORIGIN}/live`);
	expect(seen.headers.get("upgrade")).toBe("websocket");
	expect(seen.headers.get("sec-websocket-protocol")).toBe("chat, json");
	expect(seen.headers.get("cookie")).toBe("session=abc");
	await vi.waitFor(() =>
		expect(socketCalls(native)).toEqual([
			{ method: "accept", id: 1, protocol: "chat" },
			{ method: "deliver", id: 1, text: "hello" },
		]),
	);
});

test("binary frames round trip as base64", async () => {
	let native = stubSockets();
	let { router } = echoRouter();
	let handle = serve(router);
	await handle.socket(2, { type: "open", url: `${ORIGIN}/live`, headers: UPGRADE_HEADERS });

	await handle.socket(2, { type: "message", binary: btoa("\x01\x02\xff") });

	await vi.waitFor(() =>
		expect(socketCalls(native).at(-1)).toEqual({
			method: "deliver",
			id: 2,
			binary: btoa("\x01\x02\xff"),
		}),
	);
});

test("a route that answers without upgrading refuses the socket with its status", async () => {
	let native = stubSockets();
	let { router } = echoRouter();
	let handle = serve(router);

	await handle.socket(3, { type: "open", url: `${ORIGIN}/closed`, headers: UPGRADE_HEADERS });

	expect(socketCalls(native)).toEqual([{ method: "reject", id: 3, status: 403 }]);
});

test("closing from the page reaches the route's close listener", async () => {
	stubSockets();
	let { router, seen } = echoRouter();
	let handle = serve(router);
	await handle.socket(4, { type: "open", url: `${ORIGIN}/live`, headers: UPGRADE_HEADERS });

	await handle.socket(4, { type: "close", code: 4000, reason: "done" });

	expect(seen.closed[0]).toMatchObject({ code: 4000, reason: "done", wasClean: true });
});

test("the server sends before the page opens, then closes with a code", async () => {
	let native = stubSockets();
	let router = createRouter();
	router.get("/greet", ({ request }) => {
		let upgrade = upgradeWebSocket(request);
		if (isFailure(upgrade)) return new Response(null, { status: 426 });
		let { socket, response } = upgrade.data;
		socket.send("welcome");
		socket.addEventListener("message", () => socket.close(4001, "bye"));
		return response;
	});
	let handle = serve(router);

	await handle.socket(5, { type: "open", url: `${ORIGIN}/greet`, headers: UPGRADE_HEADERS });
	await handle.socket(5, { type: "message", text: "ok" });

	await vi.waitFor(() =>
		expect(socketCalls(native)).toEqual([
			{ method: "accept", id: 5, protocol: "" },
			{ method: "deliver", id: 5, text: "welcome" },
			{ method: "end", id: 5, code: 4001, reason: "bye" },
		]),
	);
});

test("a frame the page can no longer take closes the server's socket", async () => {
	stubSockets({ "socket.deliver": { error: { code: "closed", message: "gone" } } });
	let server: { socket?: DesktopSocket } = {};
	let router = createRouter();
	router.get("/feed", ({ request }) => {
		let upgrade = upgradeWebSocket(request);
		if (isFailure(upgrade)) return new Response(null, { status: 426 });
		server.socket = upgrade.data.socket;
		return upgrade.data.response;
	});
	let handle = serve(router);
	await handle.socket(6, { type: "open", url: `${ORIGIN}/feed`, headers: UPGRADE_HEADERS });
	let ended = new Promise<CloseEvent>((resolve) =>
		server.socket?.addEventListener("close", resolve),
	);

	server.socket?.send("anyone?");

	expect(await ended).toMatchObject({ code: 1006, wasClean: false });
	expect(server.socket?.readyState).toBe(DesktopSocket.CLOSED);
});

test("upgradeWebSocket fails for a request no page socket opened", () => {
	let upgrade = upgradeWebSocket(
		new Request(`${ORIGIN}/live`, { headers: { upgrade: "websocket" } }),
	);

	expect(isSuccess(upgrade)).toBe(false);
});
