/**
 * What each slot of the gear shows on the character, a worn mythic piece and bare hands included.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, it } from "vitest";

import { plainArmor, plainWeapon } from "~/app/services/game/gear";
import { readyProgress } from "~/app/test/game";

import { metalOf, outfitOf } from "./outfit";

const BARE = {
	...readyProgress().gear,
	head: null,
	body: null,
	feet: null,
	right: null,
	left: null,
};

describe(outfitOf, () => {
	it("leaves every slot without a piece bare", () => {
		expect(outfitOf(BARE)).toEqual({ head: null, body: null, feet: null, hands: null });
	});

	it("wears each piece in its own material", () => {
		let gear = {
			...BARE,
			head: plainArmor("head", "leather", "head"),
			body: plainArmor("body", "orichalcum", "body"),
			feet: plainArmor("feet", "iron", "feet"),
		};
		expect(outfitOf(gear)).toMatchObject({ head: "leather", body: "orichalcum", feet: "iron" });
	});

	it("keeps showing a mythic piece that is fully worn", () => {
		let head = { ...plainArmor("head", "iron", "head"), rarity: "mythic", condition: 0 } as const;
		expect(outfitOf({ ...BARE, head }).head).toBe("iron");
	});

	it("covers the hands with a cestus and with no other weapon", () => {
		let cestus = plainWeapon("cestus", "leather", "cestus");
		expect(outfitOf({ ...BARE, right: cestus }).hands).toBe("leather");
		expect(outfitOf({ ...BARE, right: plainWeapon("sword", "iron", "dagger") }).hands).toBeNull();
	});
});

describe(metalOf, () => {
	it("draws wood and leather as the plainest metal", () => {
		expect([metalOf({ material: "wood" }), metalOf({ material: "leather" })]).toEqual([
			"iron",
			"iron",
		]);
	});
});
