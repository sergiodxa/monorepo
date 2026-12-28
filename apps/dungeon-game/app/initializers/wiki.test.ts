/**
 * The wiki through the full router: its pages in both languages, the policy that lets them be cached for every
 * reader, and the game's own policy as it was.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { CONTENT_SECURITY_POLICY, policyFor } from "~/config/security-policy";

import { createWebRouter } from "./router";

/** Asks the app for an address. */
async function get(path: string): Promise<{ body: string; response: Response }> {
	let response = await createWebRouter().fetch(`https://example.com${path}`);
	return { body: await response.text(), response };
}

describe("the wiki", () => {
	test.each([
		["/wiki", "en", "Dungeon Game Wiki"],
		["/wiki/es", "es", "Wiki de Dungeon Game"],
		["/wiki/enemies/hydra", "en", "Lerna"],
		["/wiki/es/enemies/hydra", "es", "Lerna"],
		["/wiki/places/ruins", "en", "The flooded ruins"],
	])("answers %s", async (path, language, title) => {
		let { body, response } = await get(path);

		expect(response.status).toBe(200);
		expect(body).toContain(`<html lang="${language}"`);
		expect(body).toMatch(new RegExp(`<h1[^>]*>${title}</h1>`));
		expect(body).toContain(`<link rel="canonical" href="https://example.com${path}"`);
	});

	test("answers 404 for a page nobody has written", async () => {
		let { body, response } = await get("/wiki/nobody-wrote-this");

		expect(response.status).toBe(404);
		expect(body).toContain("noindex");
	});

	test.each(["/wiki", "/wiki/es"])(
		"leads from the old address of the archer's page, under %s, to the new one",
		async (base) => {
			let { response } = await get(`${base}/magic/skeleton-guard`);

			expect(response.status).toBe(308);
			expect(response.headers.get("location")).toBe(`${base}/magic/skeleton-archer`);
		},
	);

	test.each(["/wiki", "/wiki/es"])(
		"leads from the page of the guardian of runes, under %s, to the valkyrie's",
		async (base) => {
			let { response } = await get(`${base}/magic/rune-guardian`);

			expect(response.status).toBe(308);
			expect(response.headers.get("location")).toBe(`${base}/magic/valkyrie`);
		},
	);

	test("allows its script without a nonce, so its pages can be shared", async () => {
		let { body, response } = await get("/wiki/enemies/skeleton");

		expect(response.headers.get("content-security-policy")).not.toContain("nonce-");
		expect(response.headers.get("content-security-policy")).toContain("sha256-");
		expect(body).not.toMatch(/<script[^>]*nonce=/);
	});

	test("leaves every other address its own policy", () => {
		for (let path of ["/", "/health", "/wikipedia"]) {
			expect(policyFor(path)).toBe(CONTENT_SECURITY_POLICY);
		}
	});
});
