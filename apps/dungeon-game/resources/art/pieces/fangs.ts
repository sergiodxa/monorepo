/**
 * The weapon of Tiamat in every kind it can be forged into: ivory at its edge, the violet of her black head inside,
 * gold where the hand ends and plum in the grip. The long sword has a curved blade of its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Drawing } from "../item";
import type { Grid, Palette } from "../sprite";
import type { HeldWeapon, Pull, WeaponKind } from "../weapons";

import { EDGE, slant } from "../icon-lines";
import { weaponIcon } from "../loot-icons";
import { BOWS, bowWith, WEAPON_KINDS, WEAPONS } from "../weapons";

/** Its colors, by the keys the drawings of every weapon share. */
const COLORS: Palette = {
	b: "#fff8e8",
	a: "#c8b0e8",
	A: "#7c50b0",
	g: "#ffd870",
	G: "#a86c30",
	r: "#e070ff",
	k: "#8c4c84",
	K: "#4c2454",
	x: "#fff0ff",
	y: "#c070f8",
	z: "#6c2cb0",
	w: "#e8dcff",
	s: "#f8c898",
	S: "#d08858",
	n: "#c8b0e8",
	M: "#7c50b0",
};

/** The long sword in the hand: a fang that bends to one side and back. */
const LONG_SWORD: Grid = [
	"...o...",
	"..obo..",
	"..obo..",
	".obaAo.",
	".obaAo.",
	"..obaAo",
	"..obaAo",
	"..obaAo",
	".obaAo.",
	".obaAo.",
	"gooaoog",
	"oggrGGo",
	".ookoo.",
	"..oKo..",
	"..oko..",
	"...g...",
];

/** The key of the blade of its icon at some distance from its bent middle. */
function bladeAt(along: number, aside: number): string | null {
	let off = aside - Math.sin(((along - 11) / 17) * Math.PI) * 1.6;
	if (Math.abs(off) > Math.min(2.2, (29 - along) * 0.4)) return null;
	if (off < -0.7) return "b";
	return off < 0.8 ? "a" : "A";
}

/** The key of its guard at some distance from the middle: a gem between two arms of gold. */
function guardAt(wide: number): string | null {
	if (wide <= 1) return "r";
	return wide <= 5 ? "g" : null;
}

/** The icon of the long sword, from the lower left corner to the upper right one. */
const SWORD_ICON = slant((along, aside) => {
	if (along >= 12 && along <= 28) return bladeAt(along, aside);
	let wide = Math.abs(aside);
	if (along >= 10 && along < 12) return guardAt(wide);
	if (along < 2 || along > 28 || wide > 1) return null;
	if (along < 4) return "g";
	return along % 4 < 2 ? "k" : "K";
});

/** A drawing in its colors, over those it had. */
function recolored({ grid, palette }: Drawing): Drawing {
	return { grid, palette: { ...palette, ...COLORS } };
}

/** Its icon in each kind. */
export const FANG_ICONS = Object.fromEntries(
	WEAPON_KINDS.map((kind) => [
		kind,
		kind === "long-sword"
			? { grid: SWORD_ICON, palette: { ...COLORS, o: EDGE } }
			: recolored(weaponIcon(kind, "orichalcum")),
	]),
) as Readonly<Record<WeaponKind, Drawing>>;

/** How it looks in a hand in each kind but the bow and the cestuses. */
export const HELD_FANGS = Object.fromEntries(
	Object.entries(WEAPONS).map(([kind, { orichalcum }]) => [
		kind,
		recolored(kind === "long-sword" ? { ...orichalcum, grid: LONG_SWORD } : orichalcum),
	]),
) as Readonly<Record<HeldWeapon, Drawing>>;

/** How it looks as a bow, at each moment of drawing it. */
export const FANG_BOW: Readonly<Record<Pull, Drawing>> = bowWith(
	recolored(BOWS.orichalcum.rest).palette,
);
