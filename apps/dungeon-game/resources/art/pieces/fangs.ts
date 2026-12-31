/**
 * The weapon of Tiamat in every kind it can be forged into, each the drawing of its kind in colors of her own. The
 * long sword has a curved blade of its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";
import type { Sprite } from "@sdxc/pixel-art/sprite";

import type { Plate } from "../bitmap";
import type { Palette } from "../sprite";
import type { HeldWeapon, Pull, WeaponKind } from "../weapons";

import { bitmapOf } from "../bitmap";
import { weaponIcon } from "../loot-icons";
import { BOWS, WEAPON_KINDS, WEAPONS } from "../weapons";

import { FANG_COLORS } from "./fangs/colors";
import { FANG_LONG_SWORD } from "./fangs/long-sword";
import { FANG_LONG_SWORD_ICON } from "./fangs/long-sword-icon";

/** The icon of a kind of weapon in her colors. */
function iconIn(kind: WeaponKind): Plate {
	if (kind === "long-sword") return { bitmap: FANG_LONG_SWORD_ICON };
	let { grid, palette } = weaponIcon(kind, "orichalcum");
	return { bitmap: bitmapOf({ grid, palette: { ...palette, ...FANG_COLORS } }) };
}

/** Its icon in each kind. */
export const FANG_ICONS = Object.fromEntries(
	WEAPON_KINDS.map((kind) => [kind, iconIn(kind)]),
) as Readonly<Record<WeaponKind, Plate>>;

/** Her colors over those a drawing has, for the ones it knows. */
function over(colors: Palette): Palette {
	return Object.fromEntries(
		Object.entries(colors).map(([key, color]) => [key, FANG_COLORS[key] ?? color]),
	);
}

/** How it looks in a hand in each kind but the bow and the cestuses. */
export const HELD_FANGS = Object.fromEntries(
	Object.entries(WEAPONS).map(([kind, { orichalcum }]) => [
		kind,
		kind === "long-sword" ? FANG_LONG_SWORD : orichalcum.recolor(over(orichalcum.colors)),
	]),
) as Readonly<Record<HeldWeapon, Bitmap<any, any>>>;

/** How it looks as a bow, with a frame for each moment of drawing it. */
export const FANG_BOW: Sprite<Pull, any, any, any> = BOWS.orichalcum.recolor(
	over(BOWS.orichalcum.frame("rest").colors),
);
