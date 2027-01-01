/**
 * Every piece of gear and every icon is drawn whole, and each material is told from the others on
 * the character from every side, whatever its paint.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { GearMaterials } from "~/app/services/game/types";

import { DEFAULT_LOOK, DYES } from "~/app/services/game/look";
import { writtenOf } from "~/app/test/pixel-art";

import type { Drawing } from "./item";

import { armorIcon, fistIcon, ICONS, SHIELDS, SWORDS } from "./gear";
import { NAMED_SHIELDS } from "./gear/shields/named";
import { heroFrames, heroPalette } from "./hero";
import { HELD_PIECES } from "./pieces/held";
import { PIECE_ICONS } from "./pieces/icons";

/** What armor is made of, from the lightest. */
type ArmorMaterial = GearMaterials["armor"];

const ARMORS: ArmorMaterial[] = ["leather", "iron", "steel"];

/** Checks that a drawing is a rectangle and knows every color it uses. */
function expectWhole({ grid, palette }: Drawing): void {
	expect(new Set(grid.map((row) => row.length)).size).toBe(1);
	let keys = [...new Set(grid.join("").replaceAll(".", ""))];
	expect(keys.filter((key) => palette[key] === undefined)).toEqual([]);
}

/** The colors of one frame, one for each pixel. */
function colorsOf(armor: ArmorMaterial, paint: (typeof DYES)[number] | null): string[][] {
	let look = { ...DEFAULT_LOOK, paint };
	let outfit = { head: null, body: armor, feet: armor };
	let palette = heroPalette(look, outfit);
	return Object.values(heroFrames(look, outfit).walk).map(([frame]) =>
		Array.from(frame!.join(""), (key) => palette[key] ?? ""),
	);
}

test.each(Object.entries(NAMED_SHIELDS))(
	"the shield %s is seen as itself in a hand and in the menus",
	(id, shield) => {
		expect([shield.held.width, shield.held.height]).toEqual([10, 10]);
		expect([shield.icon.width, shield.icon.height]).toEqual([16, 16]);
		expect(Object.entries(HELD_PIECES)).toContainEqual([id, shield.held]);
		expect(Object.entries(PIECE_ICONS)).toContainEqual([id, { bitmap: shield.icon }]);
	},
);

test.each(Object.entries({ ...SWORDS, ...SHIELDS }))("the %s piece is whole", (_, bitmap) => {
	expectWhole(writtenOf({ bitmap }));
});

test("every sword reaches as far as the rest", () => {
	expect(new Set(Object.values(SWORDS).map(({ height }) => height)).size).toBe(1);
});

test.each(Object.entries(ICONS))("the icon of %s is whole and square", (_, icon) => {
	expectWhole(writtenOf(icon));
	expect([icon.bitmap.height, icon.bitmap.width]).toEqual([16, 16]);
});

test("the icons that change with the character are whole", () => {
	for (let armor of ARMORS)
		for (let dye of [...DYES, null]) expectWhole(writtenOf(armorIcon(armor, dye)));
	expectWhole(writtenOf(fistIcon("dark")));
});

describe("armor on the character", () => {
	test.each([...DYES, null])("shows its material from every side with %s paint", (paint) => {
		let worn = ARMORS.map((armor) => colorsOf(armor, paint));
		for (let [one, other] of [
			[0, 1],
			[1, 2],
			[0, 2],
		] as const) {
			worn[one]!.forEach((pixels, side) => {
				let changed = pixels.filter((color, index) => color !== worn[other]![side]![index]);
				expect(changed.length).toBeGreaterThan(20);
			});
		}
	});
});
