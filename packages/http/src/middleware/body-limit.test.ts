/**
 * Tests for `bodyLimit()`.
 *
 * The contract is that no handler ever holds more than the limit and the client always learns
 * why with a `413`, however the body was declared and whatever the handler did with the failed
 * read, while every request within the limit goes through untouched.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Middleware } from "@remix-run/fetch-router";

import { createRouter } from "@remix-run/fetch-router";
import { formData } from "@remix-run/form-data-middleware";
import { MemoryStore } from "@sdxc/idempotency/memory";
import { idempotency } from "@sdxc/idempotency/middleware";
import { describe, expect, test, vi } from "vitest";

import { bodyLimit } from "./body-limit.js";

/** Where every request goes unless a case names another route. */
const URL = "https://example.com/echo";

/** A `POST` with a declared length, the way a client that knows its body sends it. */
function declared(body: string, url = URL, headers: Record<string, string> = {}): Request {
	return new Request(url, {
		method: "POST",
		headers: { "content-type": "text/plain", "content-length": String(body.length), ...headers },
		body,
	});
}

/** A `POST` streaming its chunks with no declared length, counting the ones it was asked for. */
function chunked(chunks: string[], url = URL, headers: Record<string, string> = {}) {
	let state = { pulled: 0, cancelled: false };
	let encoder = new TextEncoder();
	let body = new ReadableStream<Uint8Array>(
		{
			pull(controller) {
				let next = chunks[state.pulled++];
				if (next === undefined) controller.close();
				else controller.enqueue(encoder.encode(next));
			},
			cancel() {
				state.cancelled = true;
			},
		},
		{ highWaterMark: 0 },
	);
	let request = new Request(url, {
		method: "POST",
		headers: { "content-type": "text/plain", ...headers },
		body,
		duplex: "half",
	} as RequestInit);
	return { request, state };
}

/** A router whose `/echo` answers the body it read, behind the middleware given. */
function echo(...middleware: Middleware[]) {
	let router = createRouter({ middleware });
	router.post("/echo", async (context) => new Response(await context.request.text()));
	return router;
}

describe("a body over the limit", () => {
	test("is refused by its declared length before the handler runs or a byte is read", async () => {
		let handler = vi.fn(() => new Response("ran"));
		let router = createRouter({ middleware: [bodyLimit({ maxBytes: 8 })] });
		router.post("/echo", handler);
		let { request, state } = chunked(["a".repeat(9)], URL, { "content-length": "9" });

		let response = await router.fetch(request);

		expect(response.status).toBe(413);
		expect(await response.text()).toBe("Payload Too Large");
		expect(handler).not.toHaveBeenCalled();
		expect(state).toEqual({ pulled: 0, cancelled: false });
	});

	test("is refused while it streams, without reading the rest", async () => {
		let { request, state } = chunked(Array.from({ length: 100 }, () => "aaaa"));

		let response = await echo(bodyLimit({ maxBytes: 8 })).fetch(request);

		expect(response.status).toBe(413);
		expect(state.cancelled).toBe(true);
		expect(state.pulled).toBeLessThan(6);
	});

	test("is refused when it is longer than the length it declared", async () => {
		let { request } = chunked(["aaaa", "bbbb", "cccc"], URL, { "content-length": "4" });
		let response = await echo(bodyLimit({ maxBytes: 8 })).fetch(request);
		expect(response.status).toBe(413);
	});

	test("is refused even when the handler swallows the error and answers", async () => {
		let router = createRouter({ middleware: [bodyLimit({ maxBytes: 8 })] });
		router.post("/echo", async (context) => {
			let body = await context.request.text().catch(() => "nothing");
			return new Response(`read ${body}`, { status: 200 });
		});

		let response = await router.fetch(chunked(["aaaa", "bbbb", "cccc"]).request);

		expect(response.status).toBe(413);
	});

	test("is answered by the app's own refusal", async () => {
		let limit = bodyLimit({
			maxBytes: 8,
			refuse: (context) =>
				Response.json({ error: "too_large", path: context.url.pathname }, { status: 413 }),
		});

		for (let request of [declared("a".repeat(9)), chunked(["a".repeat(9)]).request]) {
			let response = await echo(limit).fetch(request);
			expect(response.status).toBe(413);
			expect(await response.json()).toEqual({ error: "too_large", path: "/echo" });
		}
	});
});

describe("a request within the limit", () => {
	test("passes at exactly the limit, declared or streamed", async () => {
		let router = echo(bodyLimit({ maxBytes: 8 }));

		for (let request of [declared("aaaabbbb"), chunked(["aaaa", "bbbb"]).request]) {
			let response = await router.fetch(request);
			expect(response.status).toBe(200);
			expect(await response.text()).toBe("aaaabbbb");
		}
	});

	test("counts bytes rather than characters", async () => {
		let router = echo(bodyLimit({ maxBytes: 4 }));
		expect((await router.fetch(chunked(["éé"]).request)).status).toBe(200);
		expect((await router.fetch(chunked(["ééé"]).request)).status).toBe(413);
	});

	test("keeps the request the handler sees when it has no body", async () => {
		let seen: Request | undefined;
		let router = createRouter({ middleware: [bodyLimit({ maxBytes: 0 })] });
		router.route("ANY", "/echo", (context) => {
			seen = context.request;
			return new Response("ok");
		});

		for (let method of ["GET", "POST"]) {
			let request = new Request(URL, { method });
			expect((await router.fetch(request)).status).toBe(200);
			expect(seen).toBe(request);
		}
	});

	test("answers as the handler does when the body is never read", async () => {
		let router = createRouter({ middleware: [bodyLimit({ maxBytes: 8 })] });
		router.post("/echo", () => new Response("ignored it", { status: 202 }));

		let { request, state } = chunked(["a".repeat(9)]);

		let response = await router.fetch(request);

		expect(response.status).toBe(202);
		expect(await response.text()).toBe("ignored it");
		expect(state).toEqual({ pulled: 0, cancelled: false });
		expect(request.body?.locked).toBe(false);
	});

	test("lets a handler's own error through", async () => {
		let router = createRouter({ middleware: [bodyLimit({ maxBytes: 8 })] });
		router.post("/echo", () => {
			throw new Error("broken");
		});
		await expect(router.fetch(declared("a"))).rejects.toThrow("broken");
	});
});

describe("limits that combine", () => {
	/** A router taking 8 bytes, 32 on `/upload`, and 4 on `/small` through a limit of its own. */
	function combined() {
		let router = createRouter({
			middleware: [
				bodyLimit({ maxBytes: (context) => (context.url.pathname === "/upload" ? 32 : 8) }),
			],
		});
		let read = async (context: { request: Request }) => new Response(await context.request.text());
		router.post("/echo", read);
		router.post("/upload", read);
		router.post("/small", {
			middleware: [bodyLimit({ maxBytes: 4 })],
			handler: read,
		});
		return router;
	}

	/** The status for a body of `size` bytes, checked to be the same declared and streamed. */
	async function statusOf(path: string, size: number): Promise<number> {
		let url = `https://example.com${path}`;
		let body = "a".repeat(size);
		let [first, second] = await Promise.all([
			combined().fetch(declared(body, url)),
			combined().fetch(chunked([body], url).request),
		]);
		expect(first.status).toBe(second.status);
		return first.status;
	}

	test("a route's own limit lowers the router's", async () => {
		expect(await statusOf("/small", 4)).toBe(200);
		expect(await statusOf("/small", 5)).toBe(413);
		expect(await statusOf("/echo", 5)).toBe(200);
	});

	test("the router's function raises the limit of one route", async () => {
		expect(await statusOf("/upload", 32)).toBe(200);
		expect(await statusOf("/upload", 33)).toBe(413);
		expect(await statusOf("/echo", 9)).toBe(413);
	});
});

describe("beside middleware that reads the body", () => {
	/** The headers of an HTML form post. */
	const FORM = { "content-type": "application/x-www-form-urlencoded" };

	/** A router whose `/echo` answers the `name` field `formData()` parsed. */
	function form(suppressErrors: boolean) {
		let router = createRouter({
			middleware: [bodyLimit({ maxBytes: 16 }), formData({ suppressErrors })],
		});
		router.post("/echo", (context) => Response.json(context.get(FormData).get("name")));
		return router;
	}

	test("ahead of formData(), which parses a form within the limit", async () => {
		let response = await form(false).fetch(chunked(["name=", "ada"], URL, FORM).request);
		expect(await response.json()).toBe("ada");
	});

	test("ahead of formData(), whose failure becomes the refusal", async () => {
		for (let suppressErrors of [false, true]) {
			let router = form(suppressErrors);
			let { request } = chunked(["name=", "a".repeat(20)], URL, FORM);
			expect((await router.fetch(request)).status).toBe(413);
		}
	});

	test("ahead of a multipart form", async () => {
		let multipart = { "content-type": "multipart/form-data; boundary=x" };
		let part = '--x\r\nContent-Disposition: form-data; name="name"\r\n\r\nada\r\n--x--\r\n';
		let build = (maxBytes: number) => {
			let router = createRouter({ middleware: [bodyLimit({ maxBytes }), formData()] });
			router.post("/echo", (context) => Response.json(context.get(FormData).get("name")));
			return router;
		};

		let accepted = await build(part.length).fetch(chunked([part], URL, multipart).request);
		let refused = await build(part.length - 1).fetch(chunked([part], URL, multipart).request);

		expect(await accepted.json()).toBe("ada");
		expect(refused.status).toBe(413);
	});

	test("after a step that read the body, which stays readable where it was put", async () => {
		let router = createRouter({ middleware: [formData()] });
		router.post("/echo", {
			middleware: [bodyLimit({ maxBytes: 16 })],
			handler: (context) => Response.json(context.get(FormData).get("name")),
		});

		let response = await router.fetch(chunked(["name=ada"], URL, FORM).request);

		expect(await response.json()).toBe("ada");
	});

	test("ahead of idempotency(), which replays within the limit and stores no refusal", async () => {
		let runs = 0;
		let router = createRouter({
			middleware: [
				bodyLimit({ maxBytes: 8 }),
				idempotency({ store: new MemoryStore(), scope: () => "caller", ttl: "1 hour" }),
			],
		});
		router.post("/echo", async (context) => {
			runs += 1;
			return new Response(await context.request.text());
		});
		let send = (body: string) =>
			router.fetch(chunked([body], URL, { "idempotency-key": '"key-1"' }).request);

		expect((await send("a".repeat(9))).status).toBe(413);
		expect(await (await send("aaaa")).text()).toBe("aaaa");
		expect(await (await send("aaaa")).text()).toBe("aaaa");
		expect(runs).toBe(1);
	});
});
