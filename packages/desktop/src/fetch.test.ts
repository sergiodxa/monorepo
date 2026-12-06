/**
 * Tests for the server view's `fetch()`: which requests go through URLSession and which stay
 * with the runtime's own, the config's opt-out, and that outside the app nothing changes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { http as mock, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, test } from "vitest";

import type { NativeStub } from "./test.js";

import { crossOrigin, installFetch } from "./fetch.js";
import { BODY_GLOBAL } from "./macos/http.js";
import { stubNative } from "./test.js";

/** The loopback origin the server view runs on in these tests. */
const ORIGIN = "http://127.0.0.1:50123";

/** The router's own origin, answered by the runtime's `fetch()`. */
const SERVER = setupServer(mock.get(`${ORIGIN}/self`, () => HttpResponse.text("from webkit")));

/** What each test installed, undone after it. */
const INSTALLED: { native?: NativeStub; restore?: () => void } = {};

beforeAll(() => {
	SERVER.listen({ onUnhandledRequest: "error" });
	Reflect.set(globalThis, "location", new URL(`${ORIGIN}/__desktop/server/`));
});

afterEach(() => {
	INSTALLED.restore?.();
	INSTALLED.native?.restore();
	SERVER.resetHandlers();
});

afterAll(() => {
	SERVER.close();
	Reflect.deleteProperty(globalThis, "location");
});

/** Installs a host whose config answers `nativeFetch`, and whose `http.fetch` ends at once. */
function install(nativeFetch: boolean): NativeStub {
	let native = stubNative({
		"http.config": { value: { nativeFetch } },
		"http.fetch": (args) => {
			setTimeout(() => {
				let receiver: unknown = Reflect.get(globalThis, BODY_GLOBAL);
				if (typeof receiver === "function")
					Reflect.apply(receiver, undefined, [args["id"], { end: true }]);
			}, 0);
			return {
				value: {
					status: 200,
					statusText: "OK",
					headers: [["x-from", "urlsession"]],
					url: String(args["url"]),
					redirected: false,
				},
			};
		},
	});
	INSTALLED.native = native;
	INSTALLED.restore = installFetch();
	return native;
}

describe("installFetch", () => {
	test("sends another origin through URLSession and the view's own origin through WebKit", async () => {
		let native = install(true);
		let remote = await fetch("https://api.example.com/items");
		let local = await fetch(`${ORIGIN}/self`);

		expect(remote.headers.get("x-from")).toBe("urlsession");
		expect(await local.text()).toBe("from webkit");
		expect(native.calls.map((message) => message.method)).toEqual(["config", "fetch"]);
	});

	test("asks the config once and keeps WebKit's fetch when it opts out", async () => {
		SERVER.use(mock.get("https://api.example.com/items", () => HttpResponse.text("cors-bound")));
		let native = install(false);
		let first = await fetch("https://api.example.com/items");
		await fetch("https://api.example.com/items");

		expect(await first.text()).toBe("cors-bound");
		expect(native.calls.map((message) => message.method)).toEqual(["config"]);
	});

	test("leaves fetch alone outside the app", () => {
		let before = globalThis.fetch;
		let restore = installFetch();

		expect(globalThis.fetch).toBe(before);
		restore();
	});

	test("installing twice keeps one replacement", () => {
		install(true);
		let replaced = globalThis.fetch;
		installFetch();

		expect(globalThis.fetch).toBe(replaced);
	});
});

describe("crossOrigin", () => {
	test("is true only for http(s) URLs on another origin", () => {
		expect(crossOrigin("https://api.example.com/")).toBe(true);
		expect(crossOrigin(new URL("http://127.0.0.1:9000/"))).toBe(true);
		expect(crossOrigin(new Request("https://api.example.com/"))).toBe(true);
		expect(crossOrigin("/notes")).toBe(false);
		expect(crossOrigin(`${ORIGIN}/notes`)).toBe(false);
		expect(crossOrigin("data:text/plain,hi")).toBe(false);
		expect(crossOrigin("blob:http://127.0.0.1:50123/abc")).toBe(false);
	});
});
