/**
 * Runs the client frame resolver in a real browser against a mocked server, checking the
 * frame headers it sends, the bodies it encodes, and that a response the bridge reached
 * through redirects reads as redirected to its final page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type {} from "@vitest/browser-playwright";

import { http, HttpResponse } from "msw";
import { setupWorker } from "msw/browser";
import { afterAll, afterEach, beforeAll, describe, expect, test } from "vitest";

import { LOCATION_HEADER, resolveFrame } from "./client.js";

const WORKER = setupWorker();

beforeAll(async () => {
	await WORKER.start({ quiet: true, onUnhandledRequest: "bypass" });
});

afterEach(() => {
	WORKER.resetHandlers();
});

afterAll(() => {
	WORKER.stop();
});

/** Resolves `src` and answers the frame as a fetched Response. */
async function resolve(...args: Parameters<typeof resolveFrame>): Promise<Response> {
	let resolution = await resolveFrame(...args);
	if (!(resolution instanceof Response)) throw new TypeError("Expected a Response");
	return resolution;
}

describe("resolveFrame", () => {
	test("sends the frame headers and returns an unredirected response as it is", async () => {
		let seen: Record<string, string | null> = {};
		WORKER.use(
			http.get("/notes", ({ request }) => {
				seen = {
					accept: request.headers.get("Accept"),
					frame: request.headers.get("X-Remix-Frame"),
					target: request.headers.get("X-Remix-Target"),
				};
				return HttpResponse.html("<p>Notes</p>");
			}),
		);
		let response = await resolve("/notes", { target: "list" });

		expect(seen).toEqual({ accept: "text/html", frame: "true", target: "list" });
		expect(response.redirected).toBe(false);
		expect(await response.text()).toBe("<p>Notes</p>");
	});

	test("marks a response with the bridge's location header as redirected there", async () => {
		let body = "";
		WORKER.use(
			http.post("/notes", async ({ request }) => {
				body = await request.text();
				return HttpResponse.html("<p>Note added</p>", {
					headers: { [LOCATION_HEADER]: "/notes?added=1" },
				});
			}),
		);
		let formData = new FormData();
		formData.set("text", "Line one\nline two");
		let response = await resolve("/notes", { method: "post", formData });

		expect(body).toBe("text=Line+one%0D%0Aline+two");
		expect(response.redirected).toBe(true);
		expect(response.url).toBe(new URL("/notes?added=1", location.href).href);
	});

	test("rejects a server error", async () => {
		WORKER.use(http.get("/broken", () => new HttpResponse("nope", { status: 500 })));

		await expect(resolveFrame("/broken")).rejects.toThrow("Failed to resolve frame: 500");
	});
});
