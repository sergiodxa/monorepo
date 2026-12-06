/**
 * Tests for the server view's `fetch()`: which requests go through URLSession, the request
 * Swift receives for every body kind, the response built from its head and pushed chunks, the
 * acknowledgements that hold Swift back, and how aborts and failures surface.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { http as mock, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, test } from "vitest";

import type { BodyEvent, ResponseHead } from "./fetch.js";
import type { NativeStub, StubAnswer } from "./test.js";

import { base64ToBuffer, bytesToBase64 } from "./base64.js";
import { BODY_GLOBAL, crossOrigin, installFetch } from "./fetch.js";
import { stubNative } from "./test.js";

/** The loopback origin the server view runs on in these tests. */
const ORIGIN = "http://127.0.0.1:50123";

/** The router's own origin, answered by the runtime's `fetch()`. */
const SERVER = setupServer(mock.get(`${ORIGIN}/self`, () => HttpResponse.text("from webkit")));

/** What each test installed, undone after it. */
const INSTALLED: { native?: NativeStub; restore?: () => void } = {};

/** A head answering 200 from `url`. */
const OK_HEAD: ResponseHead = {
	status: 200,
	statusText: "OK",
	headers: [["content-type", "text/plain"]],
	url: "https://api.example.com/items",
	redirected: false,
};

beforeAll(() => {
	SERVER.listen({ onUnhandledRequest: "error" });
	Reflect.set(globalThis, "location", new URL(`${ORIGIN}/__desktop/server/`));
});

afterEach(() => {
	uninstall();
	SERVER.resetHandlers();
});

afterAll(() => {
	SERVER.close();
	Reflect.deleteProperty(globalThis, "location");
});

/** Puts the runtime's `fetch()` and the absent host back. */
function uninstall() {
	INSTALLED.restore?.();
	INSTALLED.native?.restore();
	INSTALLED.restore = undefined;
	INSTALLED.native = undefined;
}

/** Sends `event` for request `id` the way the host pushes it. */
function push(id: number, event: BodyEvent): Promise<boolean> {
	let receiver: unknown = Reflect.get(globalThis, BODY_GLOBAL);
	if (typeof receiver !== "function") throw new Error("No body receiver is installed.");
	return Reflect.apply(receiver, undefined, [id, event]);
}

/** The base64 of `text`. */
function encode(text: string): string {
	return bytesToBase64(new TextEncoder().encode(text));
}

/**
 * Installs the app's `fetch()` over a host whose config answers `nativeFetch`, whose
 * `http.fetch` answers `head` and then pushes `events`, and whose `http.cancel` succeeds.
 */
function install(
	options: {
		nativeFetch?: boolean;
		head?: StubAnswer | Promise<StubAnswer>;
		events?: BodyEvent[];
	} = {},
): NativeStub {
	uninstall();
	let { nativeFetch = true, head = { value: OK_HEAD }, events = [{ end: true }] } = options;
	let native = stubNative({
		"http.config": { value: { nativeFetch } },
		"http.fetch": (args) => {
			let id = Number(args["id"]);
			setTimeout(async () => {
				for (let event of events) await push(id, event);
			}, 0);
			return head;
		},
		"http.cancel": { value: undefined },
	});
	INSTALLED.native = native;
	INSTALLED.restore = installFetch();
	return native;
}

/** The arguments Swift's `http.fetch` received. */
function sent(native: NativeStub): Record<string, unknown> {
	return native.calls.find((message) => message.method === "fetch")?.args ?? {};
}

/** The text of the base64 body Swift received. */
function sentText(native: NativeStub): string {
	let body = sent(native)["body"];
	return typeof body === "string" ? new TextDecoder().decode(base64ToBuffer(body)) : "";
}

/** The header pairs Swift received, as a record. */
function sentHeaders(native: NativeStub): Record<string, string> {
	let pairs = sent(native)["headers"];
	let headers: Record<string, string> = {};
	if (!Array.isArray(pairs)) return headers;
	for (let pair of pairs) {
		if (Array.isArray(pair) && typeof pair[0] === "string" && typeof pair[1] === "string") {
			headers[pair[0]] = pair[1];
		}
	}
	return headers;
}

/** The methods the host received, in order. */
function methods(native: NativeStub): string[] {
	return native.calls.map((message) => message.method);
}

/** Lets pending timers and pushes run. */
function tick(ms = 0): Promise<void> {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

describe("installFetch", () => {
	test("sends another origin through URLSession and the view's own origin through WebKit", async () => {
		let native = install({ head: { value: { ...OK_HEAD, headers: [["x-from", "urlsession"]] } } });
		let remote = await fetch("https://api.example.com/items");
		let local = await fetch(`${ORIGIN}/self`);

		expect(remote.headers.get("x-from")).toBe("urlsession");
		expect(await local.text()).toBe("from webkit");
		expect(methods(native)).toEqual(["config", "fetch"]);
	});

	test("asks the config once and keeps WebKit's fetch when it opts out", async () => {
		SERVER.use(mock.get("https://api.example.com/items", () => HttpResponse.text("cors-bound")));
		let native = install({ nativeFetch: false });
		let first = await fetch("https://api.example.com/items");
		await fetch("https://api.example.com/items");

		expect(await first.text()).toBe("cors-bound");
		expect(methods(native)).toEqual(["config"]);
	});

	test("leaves fetch alone outside the app", () => {
		let before = globalThis.fetch;
		let restore = installFetch();

		expect(globalThis.fetch).toBe(before);
		restore();
	});

	test("installing twice keeps one replacement", () => {
		install();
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

describe("fetch through URLSession", () => {
	test("sends the request as given and streams the pushed body into a real Response", async () => {
		let native = install({
			head: {
				value: {
					...OK_HEAD,
					headers: [
						["content-type", "text/plain"],
						["set-cookie", "a=1; Expires=Wed, 21 Oct 2026 07:28:00 GMT; Path=/, b=2; HttpOnly"],
					],
					url: "https://api.example.com/landed",
					redirected: true,
				},
			},
			events: [{ chunk: encode("hello ") }, { chunk: encode("world") }, { end: true }],
		});
		let response = await fetch("https://api.example.com/items", {
			method: "post",
			headers: { Cookie: "session=abc", Origin: "https://app.example.com", "User-Agent": "Notes" },
			body: "payload",
		});

		expect(sent(native)).toMatchObject({
			id: expect.any(Number),
			url: "https://api.example.com/items",
			method: "POST",
			redirect: "follow",
			credentials: "include",
		});
		expect(sentHeaders(native)).toEqual({
			cookie: "session=abc",
			origin: "https://app.example.com",
			"user-agent": "Notes",
			"content-type": "text/plain;charset=UTF-8",
		});
		expect(sentText(native)).toBe("payload");
		expect(response).toBeInstanceOf(Response);
		expect(response.status).toBe(200);
		expect(response.url).toBe("https://api.example.com/landed");
		expect(response.redirected).toBe(true);
		expect(response.type).toBe("basic");
		expect(response.headers.getSetCookie()).toEqual([
			"a=1; Expires=Wed, 21 Oct 2026 07:28:00 GMT; Path=/",
			"b=2; HttpOnly",
		]);
		expect(await response.text()).toBe("hello world");
	});

	test("serializes every body kind with the content type a browser gives it", async () => {
		let form = new FormData();
		form.set("title", "Groceries");
		let stream = new ReadableStream<Uint8Array>({
			start(controller) {
				controller.enqueue(new TextEncoder().encode("streamed"));
				controller.close();
			},
		});
		let cases: [BodyInit, string, string | null][] = [
			[
				new URLSearchParams({ q: "milk" }),
				"q=milk",
				"application/x-www-form-urlencoded;charset=UTF-8",
			],
			[new Blob(["{}"], { type: "application/json" }), "{}", "application/json"],
			[new TextEncoder().encode("bytes").buffer, "bytes", null],
			[stream, "streamed", null],
		];
		for (let [body, text, type] of cases) {
			let native = install();
			await fetch("https://api.example.com/items", { method: "PUT", body });
			expect(sentText(native)).toBe(text);
			expect(sentHeaders(native)["content-type"]).toBe(type ?? undefined);
		}

		let native = install();
		await fetch("https://api.example.com/items", { method: "POST", body: form });
		expect(sentHeaders(native)["content-type"] ?? "").toMatch(/^multipart\/form-data; ?boundary=/);
		expect(sentText(native)).toContain('name="title"');
		expect(sentText(native)).toContain("Groceries");
	});

	test("reads a Request's method, headers, body and redirect mode", async () => {
		let native = install();
		await fetch(
			new Request("https://api.example.com/items", {
				method: "PATCH",
				headers: { "x-token": "t" },
				body: "changed",
				redirect: "manual",
			}),
		);

		expect(sent(native)).toMatchObject({ method: "PATCH", redirect: "manual" });
		expect(sentHeaders(native)["x-token"]).toBe("t");
		expect(sentText(native)).toBe("changed");
	});

	test("a GET or HEAD with a body rejects with TypeError before reaching Swift", async () => {
		let native = install();

		for (let method of ["GET", "HEAD"]) {
			await expect(fetch("https://api.example.com/items", { method, body: "x" })).rejects.toThrow(
				TypeError,
			);
		}
		expect(methods(native)).toEqual(["config"]);
	});

	test("credentials omit skips the cookie jar", async () => {
		let native = install();
		await fetch("https://api.example.com/", { credentials: "omit" });

		expect(sent(native)["credentials"]).toBe("omit");
	});

	test("holds the next push until the reader pulls once the buffer is full", async () => {
		let native = install({ events: [] });
		let response = await fetch("https://api.example.com/large");
		let id = Number(sent(native)["id"]);
		let big = bytesToBase64(new Uint8Array(700 * 1024));

		let first = await push(id, { chunk: big });
		let state = { acknowledged: false };
		let second = push(id, { chunk: big }).then((more) => {
			state.acknowledged = true;
			return more;
		});
		await tick(10);
		expect(first).toBe(true);
		expect(state.acknowledged).toBe(false);

		let reader = response.body?.getReader();
		await reader?.read();
		expect(await second).toBe(true);
		await push(id, { end: true });
		let rest = await reader?.read();
		expect(rest?.value?.byteLength).toBe(700 * 1024);
	});

	test("cancelling the body cancels the native task and refuses later pushes", async () => {
		let native = install({ events: [] });
		let response = await fetch("https://api.example.com/feed");
		let id = Number(sent(native)["id"]);
		await response.body?.cancel();

		expect(native.calls.at(-1)).toMatchObject({ method: "cancel", args: { id } });
		expect(await push(id, { chunk: encode("late") })).toBe(false);
	});

	test("an abort before the head rejects with the reason and cancels the task", async () => {
		let native = install({ head: new Promise<StubAnswer>(() => {}) });
		let controller = new AbortController();
		let pending = fetch("https://api.example.com/slow", { signal: controller.signal });
		await tick();
		controller.abort();

		await expect(pending).rejects.toMatchObject({ name: "AbortError" });
		expect(methods(native)).toEqual(["config", "fetch", "cancel"]);
	});

	test("an abort while the body streams errors the stream", async () => {
		let native = install({ events: [] });
		let controller = new AbortController();
		let response = await fetch("https://api.example.com/feed", { signal: controller.signal });
		let reading = response.text();
		controller.abort(new Error("stop"));

		await expect(reading).rejects.toThrow("stop");
		expect(native.calls.at(-1)?.method).toBe("cancel");
	});

	test("an abort after the body ended leaves the finished request alone", async () => {
		let native = install({ events: [{ chunk: encode("done") }, { end: true }] });
		let controller = new AbortController();
		let response = await fetch("https://api.example.com/feed", { signal: controller.signal });
		expect(await response.text()).toBe("done");
		controller.abort();
		await tick();

		expect(methods(native)).toEqual(["config", "fetch"]);
	});

	test("an already aborted signal never reaches Swift", async () => {
		let native = install();

		await expect(
			fetch("https://api.example.com/", { signal: AbortSignal.abort() }),
		).rejects.toMatchObject({ name: "AbortError" });
		expect(methods(native)).toEqual(["config"]);
	});

	test("a failure before the head rejects with TypeError whose cause carries the code", async () => {
		for (let code of ["redirect", "timeout", "offline", "tls", "failed"]) {
			install({ head: { error: { code, message: `${code} happened` } } });
			let error = await fetch("https://api.example.com/").catch((reason: unknown) => reason);
			expect(error).toBeInstanceOf(TypeError);
			expect(error).toMatchObject({ cause: { code } });
		}
	});

	test("a body that breaks mid-stream errors with TypeError whose cause carries the code", async () => {
		install({
			events: [
				{ chunk: encode("par") },
				{ error: "The network connection was lost.", code: "offline" },
			],
		});
		let response = await fetch("https://api.example.com/");
		let error = await response.text().catch((reason: unknown) => reason);

		expect(error).toBeInstanceOf(TypeError);
		expect(error).toMatchObject({ cause: { code: "offline" } });
	});

	test("manual redirects answer the 3xx with its Location", async () => {
		install({
			head: {
				value: { ...OK_HEAD, status: 302, statusText: "Found", headers: [["location", "/next"]] },
			},
		});
		let response = await fetch("https://api.example.com/", { redirect: "manual" });

		expect(response.status).toBe(302);
		expect(response.headers.get("location")).toBe("/next");
	});

	test("HEAD and 204 answers carry no body", async () => {
		install({ head: { value: { ...OK_HEAD, status: 204, statusText: "No Content" } } });
		let empty = await fetch("https://api.example.com/", { method: "DELETE" });
		install();
		let head = await fetch("https://api.example.com/", { method: "HEAD" });

		expect(empty.body).toBeNull();
		expect(head.body).toBeNull();
	});
});
