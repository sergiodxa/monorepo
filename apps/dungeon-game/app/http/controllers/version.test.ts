/**
 * The version endpoint answers through the full router with the build in a shape the game reads, and
 * tells every cache to leave it alone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { createWebRouter } from "~/app/initializers/router";

test("answers the build without letting anyone keep it", async () => {
	let response = await createWebRouter().fetch("https://example.com/version");

	expect(response.status).toBe(200);
	expect(response.headers.get("cache-control")).toBe("no-store");
	expect(await response.json()).toEqual({ build: null });
});
