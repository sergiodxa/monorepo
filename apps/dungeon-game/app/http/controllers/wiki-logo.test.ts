/**
 * The wiki's logo, asked for through the full router: a PNG a browser can keep, with nothing cut at its edges.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { decode } from "@sdxc/png/decode";
import { unwrap } from "@sdxc/result";
import { expect, test } from "vitest";

import { createWebRouter } from "~/app/initializers/router";
import routes from "~/routes/web";

test("the logo is a PNG a browser can keep", async () => {
	let address = new URL(routes.wikiLogo.href(), "https://example.com");
	let response = await createWebRouter().fetch(address);

	expect(response.status).toBe(200);
	expect(response.headers.get("content-type")).toBe("image/png");
	expect(response.headers.get("cache-control")).toBe("public, max-age=86400");
	let { height, width } = unwrap(await decode(await response.bytes()).image());
	expect({ width, height }).toEqual({ width: 336, height: 112 });
});
