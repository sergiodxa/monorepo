/**
 * The pictures of the enemies, asked for through the full router: each one the wiki shows is a PNG a browser
 * can keep, and an address that names no picture answers 404.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { decode } from "@sdxc/png/decode";
import { isFailure } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { createWebRouter } from "~/app/initializers/router";
import { SPECIES } from "~/app/services/game/types";
import { LONGEST } from "~/app/services/wiki/paint";
import { posturesOf } from "~/app/services/wiki/portraits";
import routes from "~/routes/web";

/** Asks for a picture by its address. */
function ask(species: string, posture: string): Promise<Response> {
	let address = routes.enemyPicture.href({ species, posture });
	return createWebRouter().fetch(new URL(address, "https://example.com"));
}

describe("enemy pictures", () => {
	test.each(
		SPECIES.flatMap((species) => posturesOf(species).map((posture) => ({ species, posture }))),
	)("$species, $posture", async ({ posture, species }) => {
		let response = await ask(species, posture);
		expect(response.status).toBe(200);
		expect(response.headers.get("content-type")).toBe("image/png");
		expect(response.headers.get("cache-control")).toBe("public, max-age=86400");

		let image = await decode(await response.bytes()).image();
		if (isFailure(image)) throw image.error;
		let longest = Math.max(image.data.width, image.data.height);
		expect(longest).toBeLessThanOrEqual(LONGEST);
		expect(longest).toBeGreaterThan(LONGEST / 2);
	});

	test.each([
		["nobody", "rest"],
		["golem", "asleep"],
		["skeleton", "signal"],
	])("%s, %s has no picture", async (species, posture) => {
		expect((await ask(species, posture)).status).toBe(404);
	});
});
