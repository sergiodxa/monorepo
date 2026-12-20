/**
 * The game's page renders through the full router: the document with the site's title, the
 * island's shell and the client entry that hydrates it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { createWebRouter } from "~/app/initializers/router";
import { CLIENT_ENTRY_HREF } from "~/app/test/assets-manifest";
import { SITE_NAME } from "~/config/constants";

describe("game", () => {
	test("renders the map's shell and links the client entry", async () => {
		let response = await createWebRouter().fetch("https://example.com/");
		let body = await response.text();

		expect(response.status).toBe(200);
		expect(response.headers.get("content-type")).toContain("text/html");
		expect(body).toContain(`<title>${SITE_NAME}</title>`);
		expect(body).toContain('aria-label="City map"');
		expect(body).toContain(`src="${CLIENT_ENTRY_HREF}"`);
	});
});
