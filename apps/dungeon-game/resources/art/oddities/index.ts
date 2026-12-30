/**
 * The small wrong details as tiles that every stratum has on its sheet, and how a room is laid with one: what is flat
 * joins the ground, which is one picture, and what stands takes the place of its pillars, so a frame costs the same.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Vector } from "~/app/services/game/types";
import type { Oddity, OddityId } from "~/app/services/game/world/oddities";
import type { RoomWorld } from "~/app/services/game/world/types";

import { TILE } from "~/app/services/game/floor";
import { canBeOdd, shapeOf } from "~/app/services/game/world/oddities";

import type { Layout, Placement } from "../layout";
import type { Sketch } from "../sketch";
import type { Palette } from "../sprite";
import type { Kit } from "../strata/kit";
import type { Stand } from "../town/build";

import { joinKits } from "../strata/kit";
import { Stack } from "../town/build";

import {
	drawFlower,
	drawFootprints,
	drawLeaves,
	drawMushrooms,
	drawPuddle,
	drawShadow,
	FLOOR_COLORS,
} from "./floor";
import { drawSnowman, drawTable, STANDING_COLORS } from "./standing";
import { drawChalkDoor, drawHeights, drawWashing, drawWindow, WALL_COLORS } from "./wall";

/** How each detail is drawn, by what it is drawn on. */
const DRAWN = {
	wall: {
		"chalk-door": drawChalkDoor,
		window: drawWindow,
		washing: drawWashing,
		heights: drawHeights,
	},
	floor: {
		footprints: drawFootprints,
		shadow: drawShadow,
		flower: drawFlower,
		puddle: drawPuddle,
		leaves: drawLeaves,
		mushrooms: drawMushrooms,
	},
	pillar: { table: drawTable, snowman: drawSnowman },
} as const;

/** Cuts some drawings in tiles, with their colors. */
function cutAll(drawings: Readonly<Record<string, () => Sketch>>, palette: Palette): Kit {
	let cut = Object.entries(drawings).map(([id, draw]) => draw().cut(`oddity-${id}`));
	return { tiles: Object.assign({}, ...cut), palette };
}

/** Every detail in tiles, drawn the first time a sheet asks and shared by all of them. */
let drawn: Kit | null = null;

/** Draws every detail. */
export function drawOddities(): Kit {
	drawn ??= joinKits(
		cutAll(DRAWN.wall, WALL_COLORS),
		cutAll(DRAWN.floor, FLOOR_COLORS),
		cutAll(DRAWN.pillar, STANDING_COLORS),
	);
	return drawn;
}

/** The size of each drawing in tiles, which for the chalk door goes on over the floor in front of it. */
function extentOf(id: OddityId): { columns: number; rows: number } {
	let { columns, rows } = shapeOf(id);
	return { columns, rows: id === "chalk-door" ? rows + 1 : rows };
}

/** The tiles of a detail where they go, without the empty ones of its drawing. */
export function layOddity({ id, x, y }: Oddity): Placement[] {
	let { tiles } = drawOddities();
	let { columns, rows } = extentOf(id);
	return Array.from({ length: columns * rows }, (_, index) => {
		let [column, row] = [index % columns, Math.floor(index / columns)];
		return { tile: `oddity-${id}-${column}-${row}`, x: x + column * TILE, y: y + row * TILE };
	}).filter(({ tile }) => tile in tiles);
}

/** Whether a tile is under a detail, or part of the pillars one takes the place of. */
export function isUnderOddity({ x, y }: Vector, { id, ...from }: Oddity): boolean {
	let { columns, rows } = shapeOf(id);
	let isAcross = x > from.x - TILE && x < from.x + columns * TILE;
	return isAcross && y > from.y - TILE && y < from.y + rows * TILE;
}

/** A plain piece of wall in the place of a niche, whose arch would show behind a detail. */
function smooth({ tile, ...at }: Placement): Placement {
	return { tile: tile.replace(/^(niche|post)-/, "face-0-"), ...at };
}

/** A room with its detail: what is left of its walls and pillars, what lies over its floor and what stands. */
interface Dressed {
	base: Layout;
	flat: Placement[];
	stands: Stand[];
}

/** What the detail of a room makes of it, or the room as it was when it has none. */
export function dressOddity(base: Layout, world: Pick<RoomWorld, "kind" | "oddity">): Dressed {
	let { oddity } = world;
	if (oddity === undefined || !canBeOdd(world, oddity.id)) return { base, flat: [], stands: [] };
	let tiles = layOddity(oddity);
	let { form, rows } = shapeOf(oddity.id);
	let isFree = (at: Vector) => !isUnderOddity(at, oddity);
	if (form === "floor") return { base, flat: tiles, stands: [] };
	if (form === "pillar" || form === "furniture") {
		let stack = new Stack(oddity.y / TILE + rows - 1);
		for (let { tile, x, y } of tiles) stack.put(tile, x / TILE, y / TILE);
		let pillars = base.pillars.filter(isFree);
		return { base: { ...base, pillars }, flat: [], stands: [stack.stand()] };
	}
	let ground = base.ground
		.filter((at) => isFree(at) || !at.tile.startsWith("vein"))
		.map((at) => (isFree(at) ? at : smooth(at)));
	return { base: { ...base, ground, veins: base.veins.filter(isFree) }, flat: tiles, stands: [] };
}
