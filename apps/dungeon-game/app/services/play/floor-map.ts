/**
 * The map of a floor as the player knows it: the rooms walked, the ones behind their doors, the ways
 * between them and what was found in each, laid out in the space a screen has for it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "~/app/services/game/engine";
import type { Fixture, Room, Side } from "~/app/services/game/types";

import { doorShift, SCREEN, spanOf, STEPS } from "~/app/services/game/floor";
import { isBeaten } from "~/app/services/game/foes";
import { isGuardian } from "~/app/services/game/foes/guardian";
import { isAskedAbout } from "~/app/services/game/requests/placing";
import { isSanctuary } from "~/app/services/game/world/geometry";

import { isWalked, knownRooms } from "./hud-layout";
import { silhouetteOf } from "./silhouette";

/**
 * What the map marks in a room, the first ones over the others where only one fits. An
 * opened chest leaves it, and so does a guardian that fell.
 */
export const MARKS = [
	"guardian",
	"request",
	"bag",
	"sanctuary",
	"chest",
	"stairs-down",
	"campfire",
	"stairs-up",
	"passage",
] as const satisfies ReadonlyArray<Fixture["kind"] | "guardian" | "request" | "sanctuary">;

/** Something marked on the map. */
export type Mark = (typeof MARKS)[number];

/** The sizes a room can have on the map, with the space to the next one and the marks that fit in it. */
const CELLS = [
	{ width: 32, height: 20, gap: 6, marks: 2 },
	{ width: 26, height: 16, gap: 5, marks: 2 },
	{ width: 20, height: 13, gap: 4, marks: 1 },
	{ width: 14, height: 11, gap: 3, marks: 1 },
	{ width: 11, height: 9, gap: 2, marks: 1 },
] as const;

/** Whether the guardian of a floor waits in a room, which the whole floor felt appear. */
export function hasGuardian({ foes }: Pick<Room, "foes">): boolean {
	return foes.some((foe) => isGuardian(foe.species) && !isBeaten(foe));
}

/** What the player knows is in a room: only the guardian and what they were asked about in one they have not walked. */
function marksOf(game: Asked, room: Room): Mark[] {
	let found = room.fixtures.filter(({ isOpen }) => isOpen !== true).map(({ kind }) => kind);
	return MARKS.filter((mark) => {
		if (mark === "guardian") return hasGuardian(room);
		if (mark === "request") return isAskedAbout(game, room);
		if (mark === "sanctuary") return isWalked(room) && isSanctuary(room);
		return isWalked(room) && found.includes(mark);
	});
}

/** What tells where the requests under way are. */
type Asked = Pick<Game, "floor" | "place" | "progress">;

/** A rectangle of the map, from its upper left corner. */
interface Box {
	x: number;
	y: number;
	width: number;
	height: number;
}

/** A room on the map. */
export interface MapRoom extends Box {
	id: number;
	/** Where the character is, a room already walked, or one only seen through a door. */
	state: "here" | "seen" | "visited";
	marks: ReadonlyArray<Mark>;
	/** Its floor pixel by pixel, for a room already walked that is not a whole rectangle. */
	outline?: ReadonlyArray<string>;
}

/** The whole map, in pixels of the game. */
export interface FloorMap {
	width: number;
	height: number;
	rooms: ReadonlyArray<MapRoom>;
	ways: ReadonlyArray<Box>;
}

/** Lays out what the player knows of a floor, as large as fits in a space. */
export function mapFloor(
	game: Asked & Pick<Game, "room" | "rooms">,
	space: { width: number; height: number },
): FloorMap {
	let { room: here, rooms } = game;
	let known = knownRooms(rooms);
	let first = {
		x: Math.min(...known.map(({ at }) => at.x)),
		y: Math.min(...known.map(({ at }) => at.y)),
	};
	let columns = Math.max(...known.map((room) => room.at.x + spanOf(room).across)) - first.x;
	let rows = Math.max(...known.map((room) => room.at.y + spanOf(room).down)) - first.y;
	let sizeIn = ({ gap, height, width }: (typeof CELLS)[number]) => ({
		width: columns * (width + gap) - gap,
		height: rows * (height + gap) - gap,
	});
	let cell =
		CELLS.find((one) => {
			let { height, width } = sizeIn(one);
			return width <= space.width && height <= space.height;
		}) ?? CELLS[CELLS.length - 1]!;
	let boxOf = (room: Room): Box => {
		let { across, down } = spanOf(room);
		return {
			x: (room.at.x - first.x) * (cell.width + cell.gap),
			y: (room.at.y - first.y) * (cell.height + cell.gap),
			width: across * (cell.width + cell.gap) - cell.gap,
			height: down * (cell.height + cell.gap) - cell.gap,
		};
	};
	return {
		...sizeIn(cell),
		rooms: known.map((room): MapRoom => {
			let walked: MapRoom["state"] = room === here ? "here" : "visited";
			let box = boxOf(room);
			let outline = isWalked(room) ? silhouetteOf(room, box) : null;
			return {
				...box,
				id: room.id,
				state: isWalked(room) ? walked : "seen",
				marks: marksOf(game, room).slice(0, cell.marks),
				...(outline !== null && { outline }),
			};
		}),
		ways: known.filter(isWalked).flatMap((room) => {
			let box = boxOf(room);
			return (Object.keys(room.doors) as Side[]).map((side) => {
				let shift = doorShift(room, side);
				let isLying = side === "up" || side === "down";
				let along = isLying
					? { x: box.x + (shift / SCREEN.width) * (cell.width + cell.gap), width: cell.width }
					: { y: box.y + (shift / SCREEN.height) * (cell.height + cell.gap), height: cell.height };
				return wayFrom({ ...box, ...along }, side, cell.gap);
			});
		}),
	};
}

/** The way out of a room by one of its sides, as long as the space to the next one. */
function wayFrom({ height, width, x, y }: Box, side: Side, gap: number): Box {
	let step = STEPS[side];
	let wide = 4;
	if (step.x !== 0) {
		let left = step.x > 0 ? x + width : x - gap;
		return { x: left, y: y + Math.floor((height - wide) / 2), width: gap, height: wide };
	}
	let top = step.y > 0 ? y + height : y - gap;
	return { x: x + Math.floor((width - wide) / 2), y: top, width: wide, height: gap };
}
