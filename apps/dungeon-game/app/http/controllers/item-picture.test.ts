/**
 * The pictures of items, spells and gods, asked for through the full router: each one is a PNG a browser can
 * keep, and a name without a drawing answers 404.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { decode } from "@sdxc/png/decode";
import { isFailure } from "@sdxc/result";
import { expect, test } from "vitest";

import { createWebRouter } from "~/app/initializers/router";
import { ITEM_PICTURES } from "~/app/services/wiki/item-pictures";
import { LONGEST } from "~/app/services/wiki/paint";
import routes from "~/routes/web";

/** Asks for a picture by its name. */
function ask(item: string): Promise<Response> {
	let address = routes.itemPicture.href({ item });
	return createWebRouter().fetch(new URL(address, "https://example.com"));
}

test.each(ITEM_PICTURES)("%s", async (item) => {
	let response = await ask(item);
	expect(response.status).toBe(200);
	expect(response.headers.get("content-type")).toBe("image/png");
	expect(response.headers.get("cache-control")).toBe("public, max-age=86400");

	let image = await decode(await response.bytes()).image();
	if (isFailure(image)) throw image.error;
	let longest = Math.max(image.data.width, image.data.height);
	expect(longest).toBeLessThanOrEqual(LONGEST);
	expect(longest).toBeGreaterThan(LONGEST / 2);
});

test("a name without a drawing has no picture", async () => {
	expect((await ask("nothing")).status).toBe(404);
});
