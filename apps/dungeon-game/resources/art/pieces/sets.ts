/**
 * The 16-pixel icon of each piece of a set, for the menus and for what lies on the floor. A crown is drawn from the
 * one the character wears, so what lies on the floor is what goes on the head.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { SetId, SetPart, SetMember } from "~/app/services/game/sets/kinds";

import { pieceIn } from "~/app/services/game/sets/kinds";

import type { FeetAttire } from "../attire/attire";
import type { CoatShape } from "../attire/coats";
import type { CrownShape } from "../attire/crowns";
import type { Grid, Palette } from "../sprite";

import { CROWNS, wholeOf } from "../attire/crowns";
import { DRAGON_BOOTS, DRAGON_COATS, DRAGON_HELMS } from "../attire/dragons";
import { GOD_COATS, GOD_SHOES } from "../attire/god-coats";
import { GOD_HEADS } from "../attire/god-heads";
import { QUEEN_BOOTS, QUEEN_COAT, QUEEN_CROWN } from "../attire/queen";
import { bitmapOf } from "../bitmap";
import { EDGE, outline } from "../icon-lines";
import { platesOf } from "../plates";

import { FANG_ICONS } from "./fangs";
import { GOD_JEWELS, KING_JEWELS, QUEEN_JEWEL } from "./jewels";
import { BOOTS } from "./shoes/boots";
import { SANDALS } from "./shoes/sandals";
import { WINGED_SANDALS } from "./shoes/winged-sandals";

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

/** Puts a drawing of what is worn in the middle of its square, with an outline. */
function centered(grid: Grid, colors: Palette): Bitmap {
	let room = ".".repeat((16 - grid[0]!.length) / 2);
	let above = Math.floor((16 - grid.length) / 2);
	let rows = Array.from({ length: 16 }, (_, y) => {
		let row = grid[y - above];
		return row === undefined ? ".".repeat(16) : room + row + room;
	});
	return bitmapOf({ grid: outline(rows), palette: { ...colors, o: EDGE } });
}

/** The icon of a crown or a helm. */
function crownIcon({ colors, front }: CrownShape): Bitmap {
	return centered(narrowed(wholeOf(front)), colors);
}

/** The columns at each side of a coat that nothing but the tips of its shoulders reaches. */
const COAT_MARGIN = 2;

/** The icon of what is worn on the body, spread out with nobody in it. */
function coatIcon({ colors, front }: CoatShape): Bitmap {
	let whole = wholeOf(front).map((row) => row.slice(COAT_MARGIN, row.length - COAT_MARGIN));
	return centered([...narrowed(whole), narrowed(whole).at(-2)!, narrowed(whole).at(-1)!], colors);
}

/** The icon of a pair of boots. */
function bootsIcon({ edge, tones: [light, middle, dark] }: FeetAttire): Bitmap<any, any> {
	let turn = { turn: edge ?? light, "dark turn": edge ?? middle };
	return BOOTS.recolor({ light, middle, dark, ...turn });
}

/** The gods whose set has sandals, open and lighter than boots. */
const BAREFOOT: ReadonlySet<FeetAttire> = new Set(
	(["neith", "athena", "hermes", "shu", "pachamama", "illapa", "amaterasu"] as const).map(
		(god) => GOD_SHOES[god],
	),
);

/** The icon of what a god's set puts on the feet, with a wing at the heel for the one that has them. */
function shoesIcon(shoes: FeetAttire): Bitmap<any, any> {
	if (!BAREFOOT.has(shoes)) return bootsIcon(shoes);
	let {
		edge,
		tones: [light, middle, dark],
		wings,
	} = shoes;
	let colors = { light, middle, dark, strap: edge ?? light };
	return wings === undefined
		? SANDALS.recolor(colors)
		: WINGED_SANDALS.recolor({ ...colors, wing: wings });
}

/** The icons of some pieces, by the id of the set and the place each goes in. */
function iconsOf<Shape>(
	shapes: Readonly<Record<string, Shape>>,
	part: SetPart,
	draw: (shape: Shape) => Bitmap<any, any>,
): [string, Bitmap<any, any>][] {
	return Object.entries(shapes).map(([set, shape]) => [pieceIn(set as SetId, part), draw(shape)]);
}

/** The icon of each piece of a set, by its id. */
export const SET_ICONS = platesOf(
	Object.fromEntries([
		...iconsOf(CROWNS, "head", crownIcon),
		...iconsOf(KING_JEWELS, "jewel", (jewel) => jewel),
		...iconsOf(DRAGON_HELMS, "head", crownIcon),
		...iconsOf(DRAGON_COATS, "body", coatIcon),
		...iconsOf(DRAGON_BOOTS, "feet", bootsIcon),
		["tiamat-head", crownIcon(QUEEN_CROWN)],
		["tiamat-body", coatIcon(QUEEN_COAT)],
		["tiamat-feet", bootsIcon(QUEEN_BOOTS)],
		["tiamat-jewel", QUEEN_JEWEL],
		["tiamat-hand", FANG_ICONS["long-sword"].bitmap],
		...iconsOf(GOD_HEADS, "head", crownIcon),
		...iconsOf(GOD_COATS, "body", coatIcon),
		...iconsOf(GOD_SHOES, "feet", shoesIcon),
		...iconsOf(GOD_JEWELS, "jewel", (jewel) => jewel),
	]) as Record<SetMember, Bitmap<any, any>>,
);
