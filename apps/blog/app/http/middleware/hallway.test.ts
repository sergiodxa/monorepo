/**
 * The hallway middleware: page views learn which shelf-furnished rooms to link, and every
 * other request passes through without reading a snapshot.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import hallway, { readHallway } from "~/app/http/middleware/hallway";

describe("hallway", () => {
	test("passes a request that is not a page view straight through", async () => {
		let response = new Response("feed");
		let ctx = { request: new Request("https://sergiodxa.com/rss.xml") } as never;
		let result = await hallway()(ctx, () => Promise.resolve(response));
		expect(result).toBe(response);
	});

	test("lists no shelf rooms outside a request", () => {
		expect(readHallway()).toEqual([]);
	});
});
