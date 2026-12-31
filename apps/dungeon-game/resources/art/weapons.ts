/**
 * Every weapon as the character holds it, in each metal. A shape is one bitmap, or one sprite for a bow, and the
 * palettes it is drawn with tell the metals apart, except for the long sword, which has a shape for each.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";
import type { Sprite } from "@sdxc/pixel-art/sprite";

import type { Grid } from "./sprite";
import type { Metal } from "./weapons/palettes";
import type { Pull } from "./weapons/pulls";

import { SWORDS } from "./gear";
import { ARROW } from "./weapons/arrow";
import { BOOK } from "./weapons/book";
import { BOW } from "./weapons/bow";
import { CHAKRAM } from "./weapons/chakram";
import { DAGGER } from "./weapons/dagger";
import { HAMMER } from "./weapons/hammer";
import { HEAVY_STONE } from "./weapons/heavy-stone";
import { HEAVY_SWORD } from "./weapons/heavy-sword";
import { HORN } from "./weapons/horn";
import { MASK } from "./weapons/mask";
import { ORB } from "./weapons/orb";
import { QUICK_STONE } from "./weapons/quick-stone";
import { RUNESTONE } from "./weapons/runestone";
import { SCEPTER } from "./weapons/scepter";
import { SHORT_SWORD } from "./weapons/short-sword";
import { SKULL } from "./weapons/skull";
import { SLING } from "./weapons/sling";
import { SPEAR } from "./weapons/spear";
import { STAFF } from "./weapons/staff";
import { TRIDENT } from "./weapons/trident";

export type { Metal } from "./weapons/palettes";
export type { Pull } from "./weapons/pulls";

export { FOCUS_COLORS, METAL_COLORS, METALS, objectColors } from "./weapons/palettes";
export { PULLS, STRING_AT } from "./weapons/pulls";

/** Every kind of weapon. */
export const WEAPON_KINDS = [
	"dagger",
	"short-sword",
	"long-sword",
	"heavy-sword",
	"hammer",
	"spear",
	"bow",
	"cestus",
	"staff",
	"scepter",
	"trident",
	"sling",
	"chakram",
] as const;

/** One of the kinds of weapon. */
export type WeaponKind = (typeof WEAPON_KINDS)[number];

/** The weapons drawn on their own. The cestus is worn, so it is part of the character's hands. */
export type HeldWeapon = Exclude<WeaponKind, "cestus" | "bow">;

/** A bitmap or a sprite that wears each metal by its name, and is drawn in the first one. */
interface Forged<Drawn> {
	recolor(palette: "default" | "steel" | "orichalcum"): Drawn;
}

/** A drawing in every metal. */
function inMetals<Drawn extends Forged<Drawn>>(drawn: Drawn): Readonly<Record<Metal, Drawn>> {
	return { iron: drawn, steel: drawn.recolor("steel"), orichalcum: drawn.recolor("orichalcum") };
}

/** Every weapon held by a handle, in each metal. */
export const WEAPONS: Readonly<Record<HeldWeapon, Readonly<Record<Metal, Bitmap<any, any>>>>> = {
	dagger: inMetals(DAGGER),
	"short-sword": inMetals(SHORT_SWORD),
	"long-sword": SWORDS,
	"heavy-sword": inMetals(HEAVY_SWORD),
	hammer: inMetals(HAMMER),
	staff: inMetals(STAFF),
	scepter: inMetals(SCEPTER),
	spear: inMetals(SPEAR),
	trident: inMetals(TRIDENT),
	sling: inMetals(SLING),
	chakram: inMetals(CHAKRAM),
};

/** An object for spells, which goes in the hand beside a scepter. */
export type FocusKind = "book" | "orb" | "skull" | "horn" | "runestone" | "mask";

/** Every object for spells in each metal, with the crystal's light of that metal in it. */
export const FOCUSES: Readonly<Record<FocusKind, Readonly<Record<Metal, Bitmap<any, any>>>>> = {
	book: inMetals(BOOK),
	orb: inMetals(ORB),
	skull: inMetals(SKULL),
	horn: inMetals(HORN),
	runestone: inMetals(RUNESTONE),
	mask: inMetals(MASK),
};

/** A closed hand, drawn over the handle it holds. It takes the colors of whoever it belongs to, so it is only rows. */
export const FIST: Grid = [".oo.", "ofFo", "ofFo", ".oo."];

/** The bow of each metal, with a frame for each moment of drawing it. */
export const BOWS: Readonly<Record<Metal, Sprite<Pull, any, any, any>>> = inMetals(BOW);

/** The arrow of each metal, flying to the right. */
export const ARROWS: Readonly<Record<Metal, Bitmap<any, any>>> = inMetals(ARROW);

/** How heavy a stone of a sling is. */
export type Heft = "quick" | "heavy";

/** Both stones of a sling, in each metal. */
const [QUICK_STONES, HEAVY_STONES] = [inMetals(QUICK_STONE), inMetals(HEAVY_STONE)];

/** The stones of a sling in each metal: the ones for quick throws, and the ones worth a full whirl. */
export const STONES: Readonly<Record<Metal, Readonly<Record<Heft, Bitmap<any, any>>>>> = {
	iron: { quick: QUICK_STONES.iron, heavy: HEAVY_STONES.iron },
	steel: { quick: QUICK_STONES.steel, heavy: HEAVY_STONES.steel },
	orichalcum: { quick: QUICK_STONES.orichalcum, heavy: HEAVY_STONES.orichalcum },
};
