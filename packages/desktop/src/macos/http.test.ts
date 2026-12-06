/**
 * Tests for the `http` wrappers: the request Swift receives for every body kind, the response
 * built from its head and pushed chunks, the acknowledgements that hold Swift back while the
 * reader is behind, and how aborts, refused redirects and network failures surface.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub, StubAnswer } from "../test.js";

import { base64ToBuffer, bytesToBase64 } from "../base64.js";
import { stubNative } from "../test.js";

import type { BodyEvent, ResponseHead } from "./http.js";

import * as http from "./http.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

/** A head answering 200 from `url`. */
const OK_HEAD: ResponseHead = {
	status: 200,
	statusText: "OK",
	headers: [["content-type", "text/plain"]],
	url: "https://api.example.com/items",
	redirected: false,
};

/** Sends `event` for request `id` the way the host pushes it. */
function push(id: number, event: BodyEvent): Promise<boolean> {
	let receiver: unknown = Reflect.get(globalThis, http.BODY_GLOBAL);
	if (typeof receiver !== "function") throw new Error("No body receiver is installed.");
	return Reflect.apply(receiver, undefined, [id, event]);
}

/** The base64 of `text`. */
function encode(text: string): string {
	return bytesToBase64(new TextEncoder().encode(text));
}

/** Installs a stub whose `http.fetch` answers `head`, then pushes `events` after the reply. */
function stubFetch(head: StubAnswer, events: BodyEvent[] = [], extra = {}): NativeStub {
	let native = stubNative({
		"http.fetch": (args) => {
			let id = Number(args["id"]);
			setTimeout(async () => {
				for (let event of events) await push(id, event);
			}, 0);
			return head;
		},
		"http.cancel": { value: undefined },
		...extra,
	});
	STUB.native = native;
	return native;
}

/** The text of the base64 body Swift received. */
function sentText(native: NativeStub): string {
	let body = native.calls.find((message) => message.method === "fetch")?.args["body"];
	return typeof body === "string" ? new TextDecoder().decode(base64ToBuffer(body)) : "";
}

/** The header pairs Swift received, as a record. */
function sentHeaders(native: NativeStub): Record<string, string> {
	let pairs = native.calls.find((message) => message.method === "fetch")?.args["headers"];
	let headers: Record<string, string> = {};
	if (!Array.isArray(pairs)) return headers;
	for (let pair of pairs) {
		if (Array.isArray(pair) && typeof pair[0] === "string" && typeof pair[1] === "string") {
			headers[pair[0]] = pair[1];
		}
	}
	return headers;
}

describe("http.fetch", () => {
	test("sends the request as given and streams the pushed body into a real Response", async () => {
		let native = stubFetch(
			{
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
			[{ chunk: encode("hello ") }, { chunk: encode("world") }, { end: true }],
		);
		let response = await http.fetch("https://api.example.com/items", {
			method: "post",
			headers: { Cookie: "session=abc", Origin: "https://app.example.com", "User-Agent": "Notes" },
			body: "payload",
			timeout: 5000,
		});

		expect(native.calls[0]?.args).toMatchObject({
			id: expect.any(Number),
			url: "https://api.example.com/items",
			method: "POST",
			redirect: "follow",
			credentials: "include",
			timeout: 5000,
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
		let native = stubFetch({ value: OK_HEAD }, [{ end: true }]);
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
			native.calls.length = 0;
			await http.fetch("https://api.example.com/items", { method: "PUT", body });
			expect(sentText(native)).toBe(text);
			expect(sentHeaders(native)["content-type"]).toBe(type ?? undefined);
		}

		native.calls.length = 0;
		await http.fetch("https://api.example.com/items", { method: "POST", body: form });
		let type = sentHeaders(native)["content-type"] ?? "";
		expect(type).toMatch(/^multipart\/form-data; ?boundary=/);
		expect(sentText(native)).toContain('name="title"');
		expect(sentText(native)).toContain("Groceries");
	});

	test("reads a Request's method, headers, body and redirect mode", async () => {
		let native = stubFetch({ value: OK_HEAD }, [{ end: true }]);
		await http.fetch(
			new Request("https://api.example.com/items", {
				method: "PATCH",
				headers: { "x-token": "t" },
				body: "changed",
				redirect: "manual",
			}),
		);

		expect(native.calls[0]?.args).toMatchObject({ method: "PATCH", redirect: "manual" });
		expect(sentHeaders(native)["x-token"]).toBe("t");
		expect(sentText(native)).toBe("changed");
	});

	test("holds the next push until the reader pulls once the buffer is full", async () => {
		stubFetch({ value: OK_HEAD });
		let response = await http.fetch("https://api.example.com/large");
		let id = 1;
		let receiver = STUB.native?.calls[0]?.args["id"];
		if (typeof receiver === "number") id = receiver;
		let big = bytesToBase64(new Uint8Array(700 * 1024));

		let first = await push(id, { chunk: big });
		let state = { acknowledged: false };
		let second = push(id, { chunk: big }).then((more) => {
			state.acknowledged = true;
			return more;
		});
		await new Promise((resolve) => setTimeout(resolve, 10));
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
		let native = stubFetch({ value: OK_HEAD });
		let response = await http.fetch("https://api.example.com/feed");
		let id = Number(native.calls[0]?.args["id"]);
		await response.body?.cancel();

		expect(native.calls.at(-1)).toMatchObject({ method: "cancel", args: { id } });
		expect(await push(id, { chunk: encode("late") })).toBe(false);
	});

	test("an abort before the head rejects with the reason and cancels the task", async () => {
		let native = stubNative({
			"http.fetch": () => new Promise<StubAnswer>(() => {}),
			"http.cancel": { value: undefined },
		});
		STUB.native = native;
		let controller = new AbortController();
		let pending = http.fetch("https://api.example.com/slow", { signal: controller.signal });
		await new Promise((resolve) => setTimeout(resolve, 0));
		controller.abort();

		await expect(pending).rejects.toMatchObject({ name: "AbortError" });
		expect(native.calls.map((message) => message.method)).toEqual(["fetch", "cancel"]);
	});

	test("an abort while the body streams errors the stream", async () => {
		let native = stubFetch({ value: OK_HEAD });
		let controller = new AbortController();
		let response = await http.fetch("https://api.example.com/feed", { signal: controller.signal });
		let reading = response.text();
		controller.abort(new Error("stop"));

		await expect(reading).rejects.toThrow("stop");
		expect(native.calls.at(-1)?.method).toBe("cancel");
	});

	test("an already aborted signal never reaches Swift", async () => {
		let native = stubFetch({ value: OK_HEAD });

		await expect(
			http.fetch("https://api.example.com/", { signal: AbortSignal.abort() }),
		).rejects.toMatchObject({ name: "AbortError" });
		expect(native.calls).toEqual([]);
	});

	test("a refused redirect, a timeout and a failed connection reject with TypeError", async () => {
		for (let code of ["redirect", "timeout", "failed", "tls"]) {
			stubFetch({ error: { code, message: `${code} happened` } });
			await expect(http.fetch("https://api.example.com/")).rejects.toThrow(TypeError);
			STUB.native?.restore();
		}
	});

	test("a body that breaks mid-stream errors with TypeError", async () => {
		stubFetch({ value: OK_HEAD }, [
			{ chunk: encode("par") },
			{ error: "The network connection was lost." },
		]);
		let response = await http.fetch("https://api.example.com/");

		await expect(response.text()).rejects.toThrow(TypeError);
	});

	test("manual redirects answer the 3xx with its Location", async () => {
		stubFetch(
			{
				value: { ...OK_HEAD, status: 302, statusText: "Found", headers: [["location", "/next"]] },
			},
			[{ end: true }],
		);
		let response = await http.fetch("https://api.example.com/", { redirect: "manual" });

		expect(response.status).toBe(302);
		expect(response.headers.get("location")).toBe("/next");
	});

	test("HEAD and 204 answers carry no body", async () => {
		stubFetch({ value: { ...OK_HEAD, status: 204, statusText: "No Content" } }, [{ end: true }]);
		let empty = await http.fetch("https://api.example.com/", { method: "DELETE" });
		STUB.native?.restore();
		stubFetch({ value: OK_HEAD }, [{ end: true }]);
		let head = await http.fetch("https://api.example.com/", { method: "HEAD" });

		expect(empty.body).toBeNull();
		expect(head.body).toBeNull();
	});
});

describe("http.request", () => {
	test("answers failures as values with the host's code", async () => {
		stubFetch({
			error: { code: "offline", message: "The Internet connection appears to be offline." },
		});
		let result = await http.request("https://api.example.com/");

		expect(isFailure(result) && result.error.code).toBe("offline");
	});

	test("refuses what is not a URL before calling Swift", async () => {
		let native = stubFetch({ value: OK_HEAD });
		let result = await http.request("not a url");

		expect(isFailure(result) && result.error.code).toBe("invalid");
		expect(native.calls).toEqual([]);
	});

	test("credentials omit skips the cookie jar", async () => {
		let native = stubFetch({ value: OK_HEAD }, [{ end: true }]);
		await http.request("https://api.example.com/", { credentials: "omit" });

		expect(native.calls[0]?.args["credentials"]).toBe("omit");
	});
});

describe("splitSetCookie", () => {
	test("splits on commas that start a cookie and keeps the comma in a date", () => {
		expect(http.splitSetCookie("a=1, b=2; Path=/")).toEqual(["a=1", "b=2; Path=/"]);
		expect(http.splitSetCookie("id=x; Expires=Thu, 01 Jan 2027 00:00:00 GMT")).toEqual([
			"id=x; Expires=Thu, 01 Jan 2027 00:00:00 GMT",
		]);
	});
});
