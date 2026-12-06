/**
 * WebSockets end to end without the app: the page script the host injects runs against a
 * relay that stands in for Swift, and the server side runs through `serve()`, so a route
 * that calls `upgradeWebSocket` talks to a page's `new WebSocket("/path")`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { readFile } from "node:fs/promises";

import { isFailure, isSuccess } from "@sdxc/result";
import { createRouter } from "remix/router";
import { afterEach, expect, test, vi } from "vitest";

import type { DesktopHandler } from "./bridge.js";
import type { NativeStub } from "./test.js";

import { HANDLER_GLOBAL, serve } from "./serve.js";
import { DesktopSocket, upgradeWebSocket } from "./socket.js";
import { stubNative } from "./test.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => {
	STUB.native?.restore();
	Reflect.deleteProperty(globalThis, HANDLER_GLOBAL);
});

/** A page's global scope as the page script reads it. */
interface PageScope {
	WebSocket: typeof WebSocket;
	location: { href: string };
	webkit: { messageHandlers: { desktop: { postMessage(message: unknown): Promise<unknown> } } };
	addEventListener(type: string, listener: () => void): void;
	__sdxcDesktopSocket?: (id: number, event: Record<string, unknown>) => boolean;
	pagehide?: () => void;
}

/** A stand-in for the browser's own socket, recording what it was opened on. */
class OutsideSocket {
	static opened: string[] = [];
	constructor(url: string) {
		OutsideSocket.opened.push(url);
	}
}

/** The page script, read from the Swift source the host compiles it from. */
async function pageScript(): Promise<(scope: PageScope) => void> {
	let swift = await readFile(new URL("../templates/host/AppSocket.swift", import.meta.url), "utf8");
	let match = /static let source = #"""\n([\s\S]*?)\n\t*"""#/.exec(swift);
	if (!match?.[1]) throw new Error("AppSocket.swift has no page script.");
	// oxlint-disable-next-line typescript/no-implied-eval -- the script is a Swift string literal, evaluated as the page would
	let install: unknown = new Function(`return ${match[1]}`)();
	if (typeof install !== "function") throw new Error("The page script is not a function.");
	return (scope) => Reflect.apply(install, undefined, [scope]);
}

/**
 * A page wired to `handle` the way Swift relays it: page calls reach `handle.socket`, and
 * the server's `socket` calls reach the page. `gone` makes the page drop every frame.
 */
async function page(handle: DesktopHandler) {
	let state = { gone: false };
	let scope: PageScope = {
		WebSocket: OutsideSocket as unknown as typeof WebSocket,
		location: { href: "app://local/notes" },
		webkit: {
			messageHandlers: {
				desktop: {
					async postMessage(message) {
						let { method, args } = message as { method: string; args: Record<string, unknown> };
						let id = Number(args.socket);
						if (method === "connect") {
							void handle.socket(id, {
								type: "open",
								url: String(args.url),
								protocols: args.protocols as string[],
							});
						} else if (method === "send") {
							void handle.socket(id, { type: "message", ...args });
						} else {
							void handle.socket(id, {
								type: "close",
								code: Number(args.code),
								reason: String(args.reason),
							});
						}
						return { ok: true };
					},
				},
			},
		},
		addEventListener(type, listener) {
			if (type === "pagehide") scope.pagehide = listener;
		},
	};
	(await pageScript())(scope);
	/** Hands a server event to the page script, as Swift's `toPage` does. */
	function toPage(args: Record<string, unknown>, event: Record<string, unknown>) {
		if (state.gone) return false;
		return scope.__sdxcDesktopSocket?.(Number(args.id), event) === true;
	}
	let native = stubNative({
		"socket.accept": (args) => {
			toPage(args, { type: "open", protocol: args.protocol });
			return { value: null };
		},
		"socket.reject": (args) => {
			toPage(args, { type: "close", code: 1006, reason: "", wasClean: false });
			return { value: null };
		},
		"socket.deliver": (args) => {
			let { id: _id, ...frame } = args;
			return toPage(args, { type: "message", ...frame })
				? { value: null }
				: { error: { code: "closed" } };
		},
		"socket.end": (args) => {
			toPage(args, { type: "close", code: args.code, reason: args.reason, wasClean: true });
			return { value: null };
		},
	});
	STUB.native = native;
	return { scope, state, native };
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
	router.get("/login", () => {
		let response = new Response("ok");
		response.headers.append("set-cookie", "session=abc; Path=/");
		return response;
	});
	return { router, seen };
}

/** Resolves with the next `type` event `socket` dispatches. */
function next<Type extends keyof WebSocketEventMap>(
	socket: WebSocket,
	type: Type,
): Promise<WebSocketEventMap[Type]> {
	return new Promise((resolve) => socket.addEventListener(type, resolve, { once: true }));
}

test("a relative URL opens a socket on the route that matches it, which echoes text", async () => {
	let { router, seen } = echoRouter();
	let handle = serve(router);
	await handle("GET", "app://local/login", {}, null);
	let { scope } = await page(handle);

	let socket = new scope.WebSocket("/live", ["chat"]);
	await next(socket, "open");
	let reply = next(socket, "message");
	socket.send("hello");

	expect((await reply).data).toBe("hello");
	expect(socket.protocol).toBe("chat");
	expect(socket.url).toBe("app://local/live");
	expect(seen.url).toBe("https://local/live");
	expect(seen.headers.get("upgrade")).toBe("websocket");
	expect(seen.headers.get("sec-websocket-protocol")).toBe("chat");
	expect(seen.headers.get("cookie")).toBe("session=abc");
});

test("binary frames round trip as an ArrayBuffer, or a Blob by default", async () => {
	let { router } = echoRouter();
	let { scope } = await page(serve(router));
	let socket = new scope.WebSocket("app://local/live");
	await next(socket, "open");

	socket.binaryType = "arraybuffer";
	let buffer = next(socket, "message");
	socket.send(new Uint8Array([1, 2, 255]));
	expect(new Uint8Array((await buffer).data as ArrayBuffer)).toEqual(new Uint8Array([1, 2, 255]));

	socket.binaryType = "blob";
	let blob = next(socket, "message");
	socket.send(new Blob([new Uint8Array([7, 8])]));
	let data = (await blob).data as Blob;
	expect(new Uint8Array(await data.arrayBuffer())).toEqual(new Uint8Array([7, 8]));
});

test("a route that answers without upgrading refuses the socket", async () => {
	let { router } = echoRouter();
	let { scope } = await page(serve(router));
	let socket = new scope.WebSocket("/closed");
	let error = vi.fn();
	socket.onerror = error;

	let closed = await next(socket, "close");

	expect(closed.code).toBe(1006);
	expect(closed.wasClean).toBe(false);
	expect(error).toHaveBeenCalledOnce();
	expect(socket.readyState).toBe(3);
});

test("a ws:// or wss:// URL on another origin opens the browser's own socket", async () => {
	let { router } = echoRouter();
	let { scope } = await page(serve(router));
	OutsideSocket.opened = [];

	let outside = new scope.WebSocket("wss://example.com/feed");

	expect(OutsideSocket.opened).toEqual(["wss://example.com/feed"]);
	expect(outside instanceof scope.WebSocket).toBe(true);
	expect(new scope.WebSocket("/live") instanceof scope.WebSocket).toBe(true);
});

test("closing from the page reaches the route's close listener", async () => {
	let { router, seen } = echoRouter();
	let { scope } = await page(serve(router));
	let socket = new scope.WebSocket("/live");
	await next(socket, "open");

	socket.close(4000, "done");
	let closed = await next(socket, "close");

	expect(closed).toMatchObject({ code: 4000, reason: "done", wasClean: true });
	await vi.waitFor(() => expect(seen.closed[0]).toMatchObject({ code: 4000, reason: "done" }));
});

test("leaving the page closes its sockets with going away", async () => {
	let { router, seen } = echoRouter();
	let { scope } = await page(serve(router));
	let socket = new scope.WebSocket("/live");
	await next(socket, "open");

	scope.pagehide?.();

	await vi.waitFor(() => expect(seen.closed[0]).toMatchObject({ code: 1001 }));
});

test("the server sends before the page opens, then closes with a code", async () => {
	let router = createRouter();
	router.get("/greet", ({ request }) => {
		let upgrade = upgradeWebSocket(request);
		if (isFailure(upgrade)) return new Response(null, { status: 426 });
		let { socket, response } = upgrade.data;
		socket.send("welcome");
		socket.addEventListener("message", () => socket.close(4001, "bye"));
		return response;
	});
	let { scope } = await page(serve(router));
	let socket = new scope.WebSocket("/greet");
	let welcome = next(socket, "message");
	await next(socket, "open");

	expect((await welcome).data).toBe("welcome");
	let closed = next(socket, "close");
	socket.send("ok");
	expect(await closed).toMatchObject({ code: 4001, reason: "bye", wasClean: true });
});

test("a frame the page can no longer take closes the server's socket", async () => {
	let server: { socket?: DesktopSocket } = {};
	let router = createRouter();
	router.get("/feed", ({ request }) => {
		let upgrade = upgradeWebSocket(request);
		if (isFailure(upgrade)) return new Response(null, { status: 426 });
		server.socket = upgrade.data.socket;
		return upgrade.data.response;
	});
	let { scope, state } = await page(serve(router));
	let socket = new scope.WebSocket("/feed");
	await next(socket, "open");
	let ended = new Promise<CloseEvent>((resolve) =>
		server.socket?.addEventListener("close", resolve),
	);

	state.gone = true;
	server.socket?.send("anyone?");

	expect(await ended).toMatchObject({ code: 1006, wasClean: false });
	expect(server.socket?.readyState).toBe(DesktopSocket.CLOSED);
});

test("upgradeWebSocket fails for a request no page socket opened", () => {
	let upgrade = upgradeWebSocket(
		new Request("https://local/live", { headers: { upgrade: "websocket" } }),
	);

	expect(isSuccess(upgrade)).toBe(false);
});

test("a page cannot name a socket on an ordinary request", async () => {
	let router = createRouter();
	router.get("/live", ({ request }) =>
		Response.json({ upgraded: isSuccess(upgradeWebSocket(request)) }),
	);
	let handle = serve(router);
	let result = await handle(
		"GET",
		"app://local/live",
		{ Upgrade: "websocket", "X-Desktop-Socket": "1" },
		null,
	);

	expect(JSON.parse(atob(result.body))).toEqual({ upgraded: false });
});
