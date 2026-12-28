/**
 * Where each part of the status goes on each kind of screen, in units, and which of it a finger can
 * touch. The drawing, the bubbles over the foes and the controls all read the same places from here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "~/app/services/game/engine";
import type { Belt, BeltItem, Room, Vector } from "~/app/services/game/types";

import { BELT_ITEMS, countOf } from "~/app/services/game/belt";
import { startingBelt } from "~/app/services/game/gear";

/** The screens the status is laid out for: a computer or a tablet, and a phone each way it is held. */
export type HudShape = "sideways" | "upright" | "wide";

/** A rectangle over the game. */
export interface Area {
	left: number;
	top: number;
	right: number;
	bottom: number;
}

/** The place of something on the belt. */
export interface BeltPlace {
	item: BeltItem;
	/** Where it starts across, and how wide it is. */
	x: number;
	width: number;
	/** Whether there is room for its number, which the chosen one always has. */
	hasCount: boolean;
}

/** The places of the status. */
export interface HudLayout {
	/** How many units it has across. */
	width: number;
	/** How tall it is on the left, where everything about the character is. */
	height: number;
	/** The heights of the hearts and of the bar of energy. */
	hearts: number;
	energy: number;
	/** The height of the mana and of the spells beside it. */
	mana: number;
	gear: Vector;
	/** Where the belt starts across, always against the top, and what it shows from there. */
	belt: number;
	places: ReadonlyArray<BeltPlace>;
	/** Where the last place of the belt ends, with the gap after it. */
	beltEnd: number;
	/** The right end of the part about the character. */
	panel: number;
	/** The corner of the map, and the rooms it shows at most, or null for a map with every one. */
	map: { right: number; top: number; most: { columns: number; rows: number } | null };
	/** Whether the numbers go to the left of the map, which leaves the side of the screen to the thumb. */
	isBeside: boolean;
	/** Whether the coins go under the crystals, where there is no room for both in a line. */
	isStacked: boolean;
}

/** What the status needs to know of the game to place its parts. */
type Whereabouts = Pick<Game, "place" | "room" | "rooms">;

/** What a finger can touch of the status, in CSS pixels. */
export interface Status {
	height: number;
	belt: Area;
	/** The map, or null where there is none. */
	map: Area | null;
}

/** The size of a room on the map with the gap after it. */
export const CELL = { width: 8, height: 6, gap: 1 } as const;

/**
 * Where the bars of stamina and mana go across, and how long they are. They keep their length as the
 * character grows, so what changes is how much a full bar holds.
 */
export const BAR = { x: 4, width: 56 } as const;

/** The size and the step of the places of the belt, and those of one with only its drawing. */
export const BELT = { step: 20, width: 18, height: 13, small: { step: 8, width: 9 } } as const;

/** Under this many units across, a phone held sideways has room for one room less on its map. */
const TIGHT = 236;

/** The least a finger needs, in CSS pixels. */
const FINGER = 48;

/** How tall the bar of mana is. On a phone the buttons go under it, where no thumb hides it. */
const MANA_BAR = 4;

/** How far from the top the map starts. */
const MAP_TOP: Readonly<Record<HudShape, number>> = { sideways: 4, upright: 33, wide: 24 };

/** The units the numbers of the other side need, beside the map on a phone held sideways. */
const NUMBERS: Readonly<Record<HudShape, number>> = { sideways: 28, upright: 24, wide: 72 };

/** The potion that heals and the stone always have their places; the rest, once the belt carries them. */
function shownOn(belt: Belt): BeltItem[] {
	return BELT_ITEMS.filter(
		(item) => item === "potion" || item === "stone" || countOf(belt, item) > 0,
	);
}

/**
 * Places what the belt shows, always in the same order. Where not all of it fits, what it carries none
 * of goes first, and then the number of everything but the chosen one.
 */
function placeBelt(belt: Belt, from: number, room: number): BeltPlace[] {
	let shown = shownOn(belt);
	let fits = () => shown.length * BELT.step <= room;
	if (!fits()) {
		shown = shown.filter(
			(item) => item === "potion" || item === belt.selected || countOf(belt, item) > 0,
		);
	}
	let isWhole = fits();
	let x = from;
	return shown.map((item) => {
		let hasCount = isWhole || item === belt.selected;
		let place = { item, x, width: hasCount ? BELT.width : BELT.small.width, hasCount };
		if (isWhole) x += BELT.step;
		else x += hasCount ? BELT.width - 1 : BELT.small.step;
		return place;
	});
}

/** Lays the status out over a screen some units wide, with the places of what the belt carries. */
export function layHud(shape: HudShape, width: number, carried = startingBelt()): HudLayout {
	let isUpright = shape === "upright";
	let belt = isUpright ? 36 : 114;
	let corner = { right: width - 4, top: MAP_TOP[shape] };
	let columns = shape === "sideways" && width < TIGHT ? 4 : 5;
	let beside = NUMBERS[shape] + (shape === "sideways" ? columns * CELL.width : 0);
	let places = placeBelt(carried, belt, width - beside - belt);
	let last = places.at(-1)!;
	let beltEnd = last.x + last.width + BELT.step - BELT.width;
	return {
		width,
		height: isUpright ? 30 : 17,
		hearts: isUpright ? 4 : 2,
		energy: isUpright ? 15 : 10,
		mana: isUpright ? 31.5 : 17.5,
		gear: isUpright ? { x: 4, y: 22 } : { x: 33, y: 2 },
		belt,
		places,
		beltEnd,
		panel: isUpright ? Math.max(84, beltEnd) : beltEnd,
		map: { ...corner, most: shape === "wide" ? null : { columns, rows: 4 } },
		isBeside: shape === "sideways",
		isStacked: isUpright,
	};
}

/** Whether the character has been in a room, on this trip or on another. */
export function isWalked({ known, visited }: Room): boolean {
	return visited || known === true;
}

/** The rooms of a floor the player knows about: the ones walked and those behind their doors. */
export function knownRooms(rooms: ReadonlyArray<Room>): Room[] {
	return rooms.filter(
		(room) =>
			isWalked(room) ||
			Object.values(room.doors).some((id) => rooms[id] !== undefined && isWalked(rooms[id])),
	);
}

/** Where a map with a limit starts along one way so it keeps a room in its middle. */
function startOf(here: number, least: number, count: number, most: number): number {
	if (count <= most) return least;
	return Math.min(least + count - most, Math.max(least, here - Math.floor(most / 2)));
}

/** The rooms the map of the status shows: where they start on the floor, and how many fit. */
export function mapWindow(
	{ room, rooms }: Pick<Game, "room" | "rooms">,
	{ map: { most } }: HudLayout,
): { at: Vector; columns: number; rows: number } {
	let across = rooms.map(({ at }) => at.x);
	let down = rooms.map(({ at }) => at.y);
	let least = { x: Math.min(...across), y: Math.min(...down) };
	let columns = Math.max(...across) - least.x + 1;
	let rows = Math.max(...down) - least.y + 1;
	if (most === null) return { at: least, columns, rows };
	return {
		at: {
			x: startOf(room.at.x, least.x, columns, most.columns),
			y: startOf(room.at.y, least.y, rows, most.rows),
		},
		columns: Math.min(columns, most.columns),
		rows: Math.min(rows, most.rows),
	};
}

/** Where the map is, or null anywhere but on a floor. */
export function mapArea(game: Whereabouts, layout: HudLayout): Area | null {
	if (game.place !== "floor") return null;
	let { columns, rows } = mapWindow(game, layout);
	let { right, top } = layout.map;
	return { left: right - columns * CELL.width, top, right, bottom: top + rows * CELL.height };
}

/** The parts of the status a warning over a foe stays out of. */
export function panelsOf(game: Whereabouts, layout: HudLayout): Area[] {
	let { most } = layout.map;
	let { height, isBeside, panel, width } = layout;
	let map = mapArea(game, layout);
	let left = { left: 0, top: 0, right: panel, bottom: height - 1 };
	if (most === null || map === null)
		return [left, { left: width - 34, top: 0, right: width, bottom: 44 }];
	return [
		left,
		{ left: map.left - (isBeside ? 30 : 2), top: 0, right: width, bottom: map.bottom + 2 },
	];
}

/** What a finger can touch of a status whose units take some CSS pixels. */
export function statusOf(game: Whereabouts, layout: HudLayout, unit: number): Status {
	let height = layout.height * unit;
	let map = mapArea(game, layout);
	let right = layout.width * unit;
	let end = (layout.beltEnd + 2) * unit;
	let isPhone = layout.map.most !== null;
	return {
		height: isPhone ? (layout.mana + MANA_BAR) * unit : height,
		belt: {
			left: (layout.belt - 2) * unit,
			top: 0,
			right: end,
			bottom: Math.max(FINGER, height),
		},
		map:
			map === null
				? null
				: {
						left: Math.max(end, Math.min((map.left - 2) * unit, right - FINGER * 1.5)),
						top: (map.top - 4) * unit,
						right,
						bottom: Math.max((map.bottom + 3) * unit, (map.top - 4) * unit + FINGER),
					},
	};
}
