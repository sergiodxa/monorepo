/**
 * Tests `GET /schemas/kit-lock/v1.json` through the real router: it answers the document
 * `@sdxc/kit` ships, as a long-lived public JSON Schema.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import LOCK_SCHEMA from "@sdxc/kit/lock.schema.json" with { type: "json" };
import { describe, expect, test } from "vitest";

import { fetchApp } from "~/app/test/router";

describe("GET /schemas/kit-lock/v1.json", () => {
	test("serves the package's schema unchanged", async () => {
		let response = await fetchApp("/schemas/kit-lock/v1.json");

		expect(response.status).toBe(200);
		expect(await response.json()).toEqual(LOCK_SCHEMA);
	});

	test("answers as a JSON Schema any origin may cache and read", async () => {
		let response = await fetchApp("/schemas/kit-lock/v1.json");

		expect(response.headers.get("content-type")).toBe("application/schema+json");
		expect(response.headers.get("access-control-allow-origin")).toBe("*");
		expect(response.headers.get("cache-control")).toMatch(/public/);
		expect(response.headers.get("cache-control")).toMatch(/max-age=86400/);
	});
});
