/**
 * The health endpoint answers through the full router with a passing report.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { createWebRouter } from "~/app/initializers/router";

describe("health", () => {
	test("reports pass in the application/health+json format", async () => {
		let response = await createWebRouter().fetch("https://example.com/health");

		expect(response.status).toBe(200);
		expect(response.headers.get("content-type")).toBe("application/health+json");
		expect(await response.json()).toMatchObject({ status: "pass", serviceId: "dungeon-game" });
	});
});
