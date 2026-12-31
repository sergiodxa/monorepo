/**
 * Tests `GET /schemas/pixel-art/v1.json` through the real router: it answers the document
 * `@sdxc/pixel-art` ships, at the URL its `$id` names, as a long-lived public JSON Schema.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import PIXEL_ART_SCHEMA from "@sdxc/pixel-art/schemas/v1.json" with { type: "json" };
import { describe, expect, test } from "vitest";

import { fetchApp } from "~/app/test/router";

describe("GET /schemas/pixel-art/v1.json", () => {
	test("serves the package's schema at the URL its $id names", async () => {
		let { pathname } = new URL(PIXEL_ART_SCHEMA.$id);

		let response = await fetchApp(pathname);

		expect(response.status).toBe(200);
		expect(await response.json()).toEqual(PIXEL_ART_SCHEMA);
	});

	test("answers as a JSON Schema any origin may cache and read", async () => {
		let response = await fetchApp("/schemas/pixel-art/v1.json");

		expect(response.headers.get("content-type")).toBe("application/schema+json");
		expect(response.headers.get("access-control-allow-origin")).toBe("*");
		expect(response.headers.get("cache-control")).toMatch(/public/);
		expect(response.headers.get("cache-control")).toMatch(/max-age=86400/);
	});
});
