/**
 * The pictures of the buildings through the full router: every type the map draws answers a whole SVG, and
 * any other address is not found.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import { createWebRouter } from "~/app/initializers/router";
import { BUILDING_TYPES } from "~/app/services/simulation/catalog";
import { PICTURED } from "~/resources/art/building-picture";

/** Asks for a picture. */
async function get(building: string): Promise<Response> {
	return await createWebRouter().fetch(`https://example.com/images/buildings/${building}.svg`);
}

test("answers every building the map draws", async () => {
	for (let id of PICTURED) {
		let response = await get(id);
		let svg = await response.text();

		expect(response.status, id).toBe(200);
		expect(response.headers.get("content-type")).toBe("image/svg+xml");
		expect(svg, id).toMatch(/^<svg .*<\/svg>$/);
		expect(svg, id).not.toMatch(/NaN|undefined|Infinity/);
		expect(svg.match(/<g /g)?.length ?? 0, id).toBe(svg.match(/<\/g>/g)?.length ?? 0);
	}
});

test("answers 404 for a building without a picture and for one that does not exist", async () => {
	expect(BUILDING_TYPES).toHaveProperty("landfill");
	expect((await get("landfill")).status).toBe(404);
	expect((await get("castle")).status).toBe(404);
});
