/**
 * The town as pictures: its ground in one, and one for each thing that stands, put together from the
 * tilesheet the first time the character goes out and kept for the whole playthrough.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { TownLook } from "~/app/services/game/neighborhood/town";
import type { Vector } from "~/app/services/game/types";

import { TILE } from "~/app/services/game/floor";
import { TOWN_GROUND } from "~/app/services/game/town";

import type { Picture } from "../sprite";

import { boardTile, isBoard, MOST_PAPERS } from "../interior/board";
import { KEEPER } from "../keeper";
import { Tilesheet } from "../room";
import { DETAIL, place } from "../sprite";

import type { Stand } from "./layout";
import type { LitTile, TownLight } from "./lights";

import { layTown } from "./layout";
import { lightsOf, litOver } from "./lights";
import { TOWN_PALETTE } from "./palette";
import { DUMMY_FRAMES } from "./services";
import { TOWN_TILES } from "./tiles";

/** Something that stands in the town, ready to draw. */
export interface StandPicture extends Pick<Stand, "foot" | "from" | "to"> {
	picture: Picture;
	/** What is drawn over it while its lamps and windows are lit. */
	lit: ReadonlyArray<LitTile>;
	/** Every drawing of the dummy of the yard, for `dummyFrame` to choose from. */
	moments?: ReadonlyArray<Picture>;
	/** The board of notices with each number of papers. */
	pinned?: ReadonlyArray<Picture>;
}

/** The town, ready to draw. */
export interface TownPicture {
	sheet: Tilesheet;
	/** The whole ground, with the mountain and the wall. */
	ground: Picture;
	stands: ReadonlyArray<StandPicture>;
	water: ReadonlyArray<Vector>;
	chimneys: ReadonlyArray<Vector>;
	flames: ReadonlyArray<Vector>;
	lights: ReadonlyArray<TownLight>;
}

/** Puts tiles together in a picture that covers a box of the map, under a carpet when there is one. */
export function gather(
	sheet: Tilesheet,
	tiles: Stand["tiles"],
	from: Vector,
	to: Vector,
	carpet: Picture | null = null,
): Picture {
	let width = Math.ceil((to.x - from.x) * DETAIL);
	let height = Math.ceil((to.y - from.y) * DETAIL);
	return KEEPER.picture(width, height, (context) => {
		context.imageSmoothingEnabled = false;
		context.scale(DETAIL, DETAIL);
		context.translate(-from.x, -from.y);
		for (let tile of tiles) sheet.draw(context, tile);
		if (carpet !== null) place(context, carpet, from.x, from.y);
	});
}

/** A board with each number of papers it can have. */
export function pinnedOn(
	sheet: Tilesheet,
	{ from, tiles, to }: Pick<Stand, "from" | "tiles" | "to">,
): Picture[] {
	return Array.from({ length: MOST_PAPERS + 1 }, (_, papers) => {
		let up = tiles.map(({ tile, ...at }) => ({ ...at, tile: boardTile(tile, papers) }));
		return gather(sheet, up, from, to);
	});
}

/** Paints the tilesheet of the town. */
export async function createTownSheet(): Promise<Tilesheet> {
	return await Tilesheet.create(TOWN_TILES, TOWN_PALETTE);
}

/** Puts the whole town together as it looks today. Things made of the same tiles share one picture. */
export function assembleTown(sheet: Tilesheet, seed: number, look: TownLook): TownPicture {
	let { chimneys, flames, ground, stands, water } = layTown(seed, look.home, look);
	let corner = { x: 0, y: 0 };
	let end = { x: TOWN_GROUND[0]!.length * TILE, y: TOWN_GROUND.length * TILE };
	let known = new Map<string, Picture>();
	return {
		sheet,
		water,
		chimneys,
		flames,
		lights: lightsOf([...ground, ...stands.flatMap(({ tiles }) => tiles)]),
		ground: gather(sheet, ground, corner, end),
		stands: stands.map(({ foot, from, tiles, to }) => {
			let key = tiles.map(({ tile, x, y }) => `${tile}@${x - from.x},${y - from.y}`).join(" ");
			let picture = known.get(key) ?? gather(sheet, tiles, from, to);
			known.set(key, picture);
			let stand = { foot, from, to, picture, lit: litOver(tiles) };
			if (isBoard(tiles[0]?.tile ?? "")) {
				return { ...stand, pinned: pinnedOn(sheet, { from, tiles, to }) };
			}
			if (!tiles[0]?.tile.startsWith("dummy-0")) return stand;
			let moments = Array.from({ length: DUMMY_FRAMES }, (_, moment) => {
				let moved = tiles.map(({ tile, ...at }) => ({
					...at,
					tile: tile.replace("dummy-0", `dummy-${moment}`),
				}));
				return gather(sheet, moved, from, to);
			});
			return { ...stand, moments };
		}),
	};
}
