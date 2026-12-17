/**
 * Tests of when the picture check is on: only with both secrets, and then with them as its
 * credentials.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";

/** The worker's secrets, changed by each test. */
let env: { ARACHNID_SHIELD_USERNAME?: string; ARACHNID_SHIELD_PASSWORD?: string } = {};
vi.doMock("cloudflare:workers", () => ({ env }));

let { openMediaSafety } = await import("~/app/initializers/media-safety");

let server = setupServer();
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterAll(() => server.close());
beforeEach(() => {
	delete env.ARACHNID_SHIELD_USERNAME;
	delete env.ARACHNID_SHIELD_PASSWORD;
});

test("is off until both secrets are set", () => {
	expect(openMediaSafety()).toBeNull();
	env.ARACHNID_SHIELD_USERNAME = "jane";
	expect(openMediaSafety()).toBeNull();
	env.ARACHNID_SHIELD_PASSWORD = "s3cret";
	expect(openMediaSafety()?.name).toBe("arachnid-shield");
});

test("stays off while a secret says so", () => {
	Object.assign(env, { ARACHNID_SHIELD_USERNAME: "off", ARACHNID_SHIELD_PASSWORD: "off" });
	expect(openMediaSafety()).toBeNull();
});

test("signs in with the secrets", async () => {
	Object.assign(env, { ARACHNID_SHIELD_USERNAME: "jane", ARACHNID_SHIELD_PASSWORD: "s3cret" });
	let authorization: string | null = null;
	server.use(
		http.post("https://shield.projectarachnid.com/v1/media/", ({ request }) => {
			authorization = request.headers.get("authorization");
			return HttpResponse.json({ sha256_hex: "AB", classification: "no-known-match" });
		}),
	);

	await openMediaSafety()?.scan(new Blob(["photo"], { type: "image/png" }));

	expect(authorization).toBe(`Basic ${btoa("jane:s3cret")}`);
});
