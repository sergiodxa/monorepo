/**
 * A room of the dungeon with its world, ready to draw: its ground in one picture, one more for each
 * thing that stands, and by name the tiles that change with time or with what happens in the room.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Room, Vector } from "~/app/services/game/types";
import type { RoomWorld } from "~/app/services/game/world/types";

import { TILE } from "~/app/services/game/floor";

import type { Place, Placement } from "../layout";
import type { RoomPicture, Tilesheet } from "../room";
import type { Picture, Pixels } from "../sprite";
import type { StandPicture } from "../town/pictures";

import { isBoard } from "../interior/board";
import { KEEPER } from "../keeper";
import { DETAIL } from "../sprite";
import { idolsLeft, standIdol, withoutIdols } from "../statues/standing";
import { litOver } from "../town/lights";
import { gather, pinnedOn } from "../town/pictures";

import type { StratumPictures } from "./gallery";
import type { WorldLayout } from "./scene";

import { hasGrounds, layGrounds } from "./grounds/lay";
import { layWorld } from "./scene";

/** What the world of a room is drawn from, besides its ground and its pillars. */
export interface WorldPicture {
	stratum: StratumPictures;
	layout: WorldLayout;
	stands: ReadonlyArray<StandPicture>;
	/** The veins of crystal awake, each by its upper left corner. */
	crystals: ReadonlyArray<{ from: Vector; to: Vector; awake: Picture }>;
}

/** A room of the dungeon, ready to draw. */
export interface WorldRoomPicture extends RoomPicture {
	world: WorldPicture;
}

/** A room whose world is known. */
type RoomWithWorld = Pick<Room, "id" | "tiles"> & { world: RoomWorld };

/** What the picture of a room depends on: a pillar that breaks or a grave that opens make another. */
export function stateOf({ tiles, world }: RoomWithWorld): string {
	return [...tiles, ...world.fixtures.map(({ kind, used }) => `${kind}${used ?? ""}`)].join();
}

/**
 * Everything the first picture of a room depends on, so one put together before the character got to a
 * floor is known to be of the very room they find there. Who waits in it and its doors do not show in it.
 */
export function sketchOf(floor: number, { id, tiles, world }: RoomWithWorld): string {
	let { boss: _boss, guardian: _guardian, shut: _shut, ...look } = world;
	let fixtures = world.fixtures.map((fixture) => ({ ...fixture, used: fixture.used ?? false }));
	return JSON.stringify([floor, id, tiles, { ...look, fixtures }]);
}

/** The upper left corner of every pillar of a room. */
export function pillarsOf({ tiles }: Pick<Room, "tiles">): Vector[] {
	return tiles.flatMap((line, row) =>
		Array.from(line).flatMap((sign, column) =>
			sign === "o" ? [{ x: column * TILE, y: row * TILE }] : [],
		),
	);
}

/** The tiles of the usual floor of a room, with the marks time left on them. */
const FLOOR_TILES = /^(slab|crack|moss|chips)-/;

/**
 * Puts the ground of a room in one picture with the other grounds of its style: they go first, the usual floor fills
 * what they leave clear, and everything else lies over both.
 */
function gatherGround(
	sheet: Tilesheet,
	tiles: ReadonlyArray<Placement>,
	end: Vector,
	lay: (floor: ReadonlyArray<Placement>) => Pixels,
): Picture {
	let floor = tiles.filter(({ tile }) => FLOOR_TILES.test(tile));
	let over = tiles.filter(({ tile }) => !FLOOR_TILES.test(tile));
	return KEEPER.picture(end.x * DETAIL, end.y * DETAIL, (context) => {
		let { data, height, width } = lay(floor);
		context.putImageData(new ImageData(data, width, height), 0, 0);
		context.imageSmoothingEnabled = false;
		context.scale(DETAIL, DETAIL);
		context.globalCompositeOperation = "destination-over";
		for (let tile of [...floor].reverse()) sheet.draw(context, tile);
		context.globalCompositeOperation = "source-over";
		for (let tile of over) sheet.draw(context, tile);
	});
}

/**
 * Puts a room together. The pillars it had when it was first seen and has no longer are rubble.
 */
export function assembleWorldRoom(
	stratum: StratumPictures,
	room: RoomWithWorld,
	place: Place,
	pillars: ReadonlyArray<Vector>,
): WorldRoomPicture {
	let { sheet } = stratum;
	let layout = layWorld(room, place);
	let rubble: Placement[] = pillars
		.filter(({ x, y }) => room.tiles[y / TILE]![x / TILE] !== "o")
		.map((at) => ({ tile: "rubble", ...at }));
	let { grounds } = stratum;
	let idols = idolsLeft(room);
	let end = { x: room.tiles[0]!.length * TILE, y: room.tiles.length * TILE };
	return {
		sheet,
		ground:
			grounds !== null && hasGrounds(room.world)
				? gatherGround(sheet, [...layout.ground, ...rubble], end, (floor) =>
						layGrounds(grounds, { ...room, pillars }, floor, place),
					)
				: gather(sheet, [...layout.ground, ...rubble], { x: 0, y: 0 }, end, stratum.carpet),
		pillars: withoutIdols(layout.pillars, idols),
		veins: layout.veins.map(({ x, y }) => ({ x: x + TILE / 2, y: y + TILE / 2 })),
		world: {
			stratum,
			layout,
			crystals: layout.crystals.map(({ awake, from, to }) => ({
				from,
				to,
				awake: gather(sheet, awake, from, to),
			})),
			stands: [
				...layout.stands.map(({ foot, from, tiles, to }) => ({
					foot,
					from,
					to,
					picture: gather(sheet, tiles, from, to),
					lit: litOver(tiles),
					...(isBoard(tiles[0]?.tile ?? "")
						? { pinned: pinnedOn(sheet, { from, tiles, to }) }
						: {}),
				})),
				...idols.map((idol) => standIdol(idol, room.world.style)),
			],
		},
	};
}
