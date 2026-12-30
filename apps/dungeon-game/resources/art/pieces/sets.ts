/**
 * The 16-pixel icon of each piece of a set, for the menus and for what lies on the floor. A crown is drawn from the
 * one the character wears, so what lies on the floor is what goes on the head.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SetId, SetPart, SetMember } from "~/app/services/game/sets/kinds";

import { pieceIn } from "~/app/services/game/sets/kinds";

import type { FeetAttire } from "../attire/attire";
import type { CoatShape } from "../attire/coats";
import type { CrownShape } from "../attire/crowns";
import type { Drawing } from "../item";
import type { Grid, Palette } from "../sprite";

import { CROWNS, wholeOf } from "../attire/crowns";
import { DRAGON_BOOTS, DRAGON_COATS, DRAGON_HELMS } from "../attire/dragons";
import { GOD_COATS, GOD_SHOES } from "../attire/god-coats";
import { GOD_HEADS } from "../attire/god-heads";
import { QUEEN_BOOTS, QUEEN_COAT, QUEEN_CROWN } from "../attire/queen";
import { EDGE, outline } from "../icon-lines";

import { FANG_ICONS } from "./fangs";
import { GOD_JEWELS, KING_JEWELS, QUEEN_JEWEL } from "./jewels";

/** The pixels of an icon inside its outline. */
const INSIDE = 14;

/** Narrows a drawing by leaving out columns evenly at each half, so it stays as even as it was. */
function narrowed(grid: Grid): Grid {
	let wide = grid[0]!.length;
	let extra = Math.max(0, wide - INSIDE) / 2;
	let half = wide / 2;
	let out = new Set<number>();
	for (let index = 0; index < extra; index++) {
		let at = Math.round(((index + 1) * half) / (extra + 1));
		out.add(at).add(wide - 1 - at);
	}
	return grid.map((row) =>
		Array.from(row)
			.filter((_, x) => !out.has(x))
			.join(""),
	);
}

/** Puts a drawing in the middle of its square, with an outline. */
function centered(grid: Grid, colors: Palette): Drawing {
	let room = ".".repeat((16 - grid[0]!.length) / 2);
	let above = Math.floor((16 - grid.length) / 2);
	let rows = Array.from({ length: 16 }, (_, y) => {
		let row = grid[y - above];
		return row === undefined ? ".".repeat(16) : room + row + room;
	});
	return { grid: outline(rows), palette: { ...colors, o: EDGE } };
}

/** The icon of a crown or a helm. */
function crownIcon({ colors, front }: CrownShape): Drawing {
	return centered(narrowed(wholeOf(front)), colors);
}

/** The columns at each side of a coat that nothing but the tips of its shoulders reaches. */
const COAT_MARGIN = 2;

/** The icon of what is worn on the body, spread out with nobody in it. */
function coatIcon({ colors, front }: CoatShape): Drawing {
	let whole = wholeOf(front).map((row) => row.slice(COAT_MARGIN, row.length - COAT_MARGIN));
	return centered([...narrowed(whole), narrowed(whole).at(-2)!, narrowed(whole).at(-1)!], colors);
}

/** A pair of boots: the light, middle and dark of their tones, and the turn over their edge. */
const BOOTS: Grid = [
	"eeee....eeee..",
	"eeeE....eeeE..",
	"abbc....abbc..",
	"abbc....abbc..",
	"abbc....abbc..",
	"abbbc...abbbc.",
	"abbbbc..abbbbc",
	"bbbbbc..bbbbbc",
	"cccccc..cccccc",
];

/** The icon of a pair of boots. */
function bootsIcon({ edge, tones: [a, b, c] }: FeetAttire): Drawing {
	return centered(BOOTS, { a, b, c, e: edge ?? a, E: edge ?? b });
}

/** A pair of sandals: the straps over the sole, in the color of their edge. */
const SANDALS: Grid = [
	"..e.......e...",
	".eee.....eee..",
	".e.e.....e.e..",
	".eee.....eee..",
	"aeeae...aeeae.",
	"abebea..abebea",
	"abbebb..abbebb",
	"cccccc..cccccc",
];

/** The gods whose set has sandals, open and lighter than boots. */
const BAREFOOT: ReadonlySet<FeetAttire> = new Set(
	(["neith", "athena", "hermes", "shu", "pachamama", "illapa", "amaterasu"] as const).map(
		(god) => GOD_SHOES[god],
	),
);

/** The icon of what a god's set puts on the feet, with a wing at the heel for the one that has them. */
function shoesIcon(shoes: FeetAttire): Drawing {
	if (!BAREFOOT.has(shoes)) return bootsIcon(shoes);
	let {
		edge,
		tones: [a, b, c],
		wings,
	} = shoes;
	let grid = wings === undefined ? SANDALS : [...WINGS, ...SANDALS.slice(2)];
	return centered(grid, { a, b, c, e: edge ?? a, ...(wings === undefined ? {} : { w: wings }) });
}

/** What the winged sandals have over their straps. */
const WINGS: Grid = ["ww......ww....", "wwe.....wwe...", ".wwee....wwee."];

/** The icons of some pieces, by the id of the set and the place each goes in. */
function iconsOf<Shape>(
	shapes: Readonly<Record<string, Shape>>,
	part: SetPart,
	draw: (shape: Shape) => Drawing,
): [string, Drawing][] {
	return Object.entries(shapes).map(([set, shape]) => [pieceIn(set as SetId, part), draw(shape)]);
}

/** The icon of each piece of a set, by its id. */
export const SET_ICONS = Object.fromEntries([
	...iconsOf(CROWNS, "head", crownIcon),
	...iconsOf(KING_JEWELS, "jewel", (drawing) => drawing),
	...iconsOf(DRAGON_HELMS, "head", crownIcon),
	...iconsOf(DRAGON_COATS, "body", coatIcon),
	...iconsOf(DRAGON_BOOTS, "feet", bootsIcon),
	["tiamat-head", crownIcon(QUEEN_CROWN)],
	["tiamat-body", coatIcon(QUEEN_COAT)],
	["tiamat-feet", bootsIcon(QUEEN_BOOTS)],
	["tiamat-jewel", QUEEN_JEWEL],
	["tiamat-hand", FANG_ICONS["long-sword"]],
	...iconsOf(GOD_HEADS, "head", crownIcon),
	...iconsOf(GOD_COATS, "body", coatIcon),
	...iconsOf(GOD_SHOES, "feet", shoesIcon),
	...iconsOf(GOD_JEWELS, "jewel", (drawing) => drawing),
]) as Readonly<Record<SetMember, Drawing>>;
