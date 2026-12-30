/**
 * The chair of the barber: the character sits as they are, tries hair on, and what they keep is saved with
 * the playthrough. Getting up without keeping it leaves them as they came in.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test, vi } from "vitest";

import { DEFAULT_LOOK } from "~/app/services/game/look";

import type { Play } from "./play";

import { Dresser } from "./dresser";
import { Entrance } from "./entrance";
import { BARBER_PARTS } from "./look-parts";

vi.mock("~/resources/art/artwork", () => ({ createStand: vi.fn() }));

/** A page whose playthrough draws a look as its own name of hair. */
function openPage() {
	let playthrough = {
		look: DEFAULT_LOOK,
		pictures: "worn",
		wardrobe: null as unknown,
		save: vi.fn(),
		dress: async ({ hair }: typeof DEFAULT_LOOK) => hair,
		picturesOf: (wardrobe: unknown) => wardrobe,
	};
	let page = { playthrough, dresser: new Dresser(), update: async () => {} } as unknown as Play;
	return { entrance: new Entrance(page), playthrough };
}

test("only hair and beard are the work of a barber", () => {
	expect(BARBER_PARTS).toEqual(["hair", "hairColor", "beard"]);
});

test("the character sits as they are, and what they keep is worn and saved", async () => {
	let { entrance, playthrough } = openPage();
	entrance.sit();
	expect(entrance.draft).toMatchObject({ look: DEFAULT_LOOK, pictures: "worn", isSeated: true });

	await entrance.change({ ...DEFAULT_LOOK, hair: "locs" });
	expect(entrance.draft?.pictures).toBe("locs");
	expect(playthrough.look).toBe(DEFAULT_LOOK);
	await entrance.keepCut();
	expect(playthrough).toMatchObject({ look: { hair: "locs" }, wardrobe: "locs" });
	expect(playthrough.save).toHaveBeenCalledOnce();
	expect(entrance.draft).toBeNull();
});

test("getting up, or keeping what they had, changes and saves nothing", async () => {
	let { entrance, playthrough } = openPage();
	entrance.sit();
	await entrance.change({ ...DEFAULT_LOOK, beard: "goatee" });
	entrance.forget();
	entrance.sit();
	await entrance.keepCut();
	expect(playthrough.look).toBe(DEFAULT_LOOK);
	expect(playthrough.save).not.toHaveBeenCalled();
});
