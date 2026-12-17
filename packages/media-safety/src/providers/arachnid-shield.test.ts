/**
 * Tests of the Arachnid Shield provider against the API's documented answers: what is sent, how
 * each classification reads, and which failure each kind of trouble becomes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, unwrap } from "@sdxc/result";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, test } from "vitest";

import type { MediaSafetyErrorCode } from "../core/errors.js";

import { ArachnidShield } from "./arachnid-shield.js";

/** The API's two addresses. */
const MEDIA_URL = "https://shield.projectarachnid.com/v1/media/";
const ADDRESS_URL = "https://shield.projectarachnid.com/v1/url/";

/** A digest as the API writes it. */
const SHA256 = "2DB0DA447137B17D49988EEEFC5AD73A58EF9F28215078D1D2F4263423BC4508";

/** A file to scan; the answers decide what it is. */
const FILE = new File([new Uint8Array([1, 2, 3])], "photo.png", { type: "image/png" });

const SERVER = setupServer();
beforeAll(() => SERVER.listen({ onUnhandledRequest: "error" }));
afterEach(() => SERVER.resetHandlers());
afterAll(() => SERVER.close());

let shield = new ArachnidShield({ username: "jane", password: "s3cret:ñ" });

/** An answer of the API about a file. */
function scanned(fields: Record<string, string | null | object[]> = {}) {
	return {
		sha256_hex: SHA256,
		sha1_base32: "ABCDEFGHIJKLMNOPQRSTUVWXYZ723456",
		size_bytes: 3,
		classification: "no-known-match",
		match_type: null,
		near_match_details: [],
		...fields,
	};
}

/** Answers the next scan with a body. */
function answerWith(body: Parameters<typeof HttpResponse.json>[0], init?: ResponseInit) {
	SERVER.use(http.post(MEDIA_URL, () => HttpResponse.json(body, init)));
}

/** The reason the next scan fails with. */
async function failureCode(options?: {
	signal: AbortSignal;
}): Promise<MediaSafetyErrorCode | null> {
	let result = await shield.scan(FILE, options);
	return isFailure(result) ? result.error.code : null;
}

describe("ArachnidShield", () => {
	test("sends the bytes and their type, signed with the credentials", async () => {
		let seen: { type: string | null; authorization: string | null; bytes: number[] }[] = [];
		SERVER.use(
			http.post(MEDIA_URL, async ({ request }) => {
				seen.push({
					type: request.headers.get("Content-Type"),
					authorization: request.headers.get("Authorization"),
					bytes: [...new Uint8Array(await request.arrayBuffer())],
				});
				return HttpResponse.json(scanned());
			}),
		);

		let scan = unwrap(await shield.scan(FILE));

		expect(scan).toEqual({ match: null, sha256: SHA256.toLowerCase() });
		let credentials = Buffer.from("jane:s3cret:ñ", "utf8").toString("base64");
		expect(seen).toEqual([
			{ type: "image/png", authorization: `Basic ${credentials}`, bytes: [1, 2, 3] },
		]);
	});

	test("sends an address for the service to download", async () => {
		let body: object | null = null;
		SERVER.use(
			http.post(ADDRESS_URL, async ({ request }) => {
				body = (await request.json()) as object;
				return HttpResponse.json(scanned({ classification: "csam", match_type: "near" }));
			}),
		);

		let scan = unwrap(await shield.scan(new URL("https://example.com/a.jpg")));

		expect(body).toEqual({ url: "https://example.com/a.jpg" });
		expect(scan.match).toEqual({ category: "csam", providerCategory: "csam", kind: "near" });
	});

	test("reads every classification but no-known-match as a match, new ones too", async () => {
		for (let [classification, category] of [
			["csam", "csam"],
			["harmful-abusive-material", "harmful-abusive-material"],
			["a-new-category", "other"],
		]) {
			answerWith(scanned({ classification: classification!, match_type: "exact" }));
			expect(unwrap(await shield.scan(FILE)).match).toEqual({
				category,
				providerCategory: classification,
				kind: "exact",
			});
		}
		answerWith(scanned({ classification: null }));
		expect(unwrap(await shield.scan(FILE)).match).toBeNull();
	});

	test("names why a file was not checked", async () => {
		for (let [status, code] of [
			[401, "unauthenticated"],
			[403, "unauthenticated"],
			[400, "invalid_media"],
			[415, "invalid_media"],
			[429, "rate_limited"],
			[500, "unavailable"],
		] as const) {
			answerWith({ detail: "No." }, { status });
			expect(await failureCode()).toBe(code);
		}

		answerWith({ classification: "csam" });
		expect(await failureCode()).toBe("invalid_response");
		SERVER.use(http.post(MEDIA_URL, () => new HttpResponse("<html>", { status: 200 })));
		expect(await failureCode()).toBe("invalid_response");
		SERVER.use(http.post(MEDIA_URL, () => HttpResponse.error()));
		expect(await failureCode()).toBe("unavailable");
	});

	test("says when to try again", async () => {
		answerWith({ detail: "Slow down." }, { status: 429, headers: { "Retry-After": "30" } });
		let result = await shield.scan(FILE);
		if (!isFailure(result)) throw new Error("The scan was expected to fail");
		expect(result.error).toMatchObject({ retryable: true, retryAfter: 30, status: 429 });
		expect(result.error.message).toBe("Arachnid Shield answered 429: Slow down.");
	});

	test("gives up on a timeout, and when the caller does", async () => {
		SERVER.use(http.post(MEDIA_URL, () => new Promise<never>(() => {})));
		let hasty = new ArachnidShield({ username: "jane", password: "s3cret", timeout: 20 });
		let late = await hasty.scan(FILE);
		expect(isFailure(late) && late.error.code).toBe("unavailable");

		expect(await failureCode({ signal: AbortSignal.timeout(20) })).toBe("aborted");
	});
});
