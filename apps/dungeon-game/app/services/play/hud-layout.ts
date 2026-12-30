/**
 * Where each part of the status goes on each kind of screen, in units, and which of it a finger can
 * touch. The drawing, the bubbles over the foes and the controls all read the same places from here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "~/app/services/game/engine";
import type { Belt, BeltItem, Room, Vector } from "~/app/services/game/types";

import { countOf, placesOf, slotsOf } from "~/app/services/game/belt";
import { isLair, spanOf } from "~/app/services/game/floor";
import { startingBelt } from "~/app/services/game/gear";

import { WORN } from "./worn-view";

/** The screens the status is laid out for: a computer or a tablet, and a phone each way it is held. */
export type HudShape = "sideways" | "upright" | "wide";

/** A rectangle over the game. */
export interface Area {
	left: number;
	top: number;
	right: number;
	bottom: number;
}

/** One place of the belt on the status. */
export interface BeltPlace {
	/** What is in it, or what it is for while it is empty; null for a free place of the potions. */
	item: BeltItem | null;
	/** Where it starts across, and how wide it is with both its edges, which it shares with the next one. */
	x: number;
	width: number;
	isFull: boolean;
	/** Whether the item button uses what is in it; every place of the chosen potion is. */
	isChosen: boolean;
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
	/** Where the life of a boss can go at the foot of the window: between the thumbs, and over the home bar. */
	foot: { left: number; right: number; bottom: number };
	/** Whether the coins go under the crystals, where there is no room for both in a line. */
	isStacked: boolean;
}

/** The window the status is laid over: how tall it is in units, what a unit takes, and the home bar at its foot, in CSS pixels. */
export interface Ground {
	depth: number;
	unit: number;
	home: number;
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

/**
 * The height of the belt, the steps from one place to the next, the widest first, the least a stone needs
 * and the gap before its place, which is apart from the ones the potions share.
 */
export const BELT = { height: 13, steps: [10, 8, 7, 6.5, 6], stone: 9, gap: 1 } as const;

/**
 * What the thumbs cover at the bottom of a screen held sideways, in CSS pixels, which whatever is written
 * there stays out of.
 */
export const THUMBS = { left: 150, right: 200 } as const;

/** The least window there is, for whoever only asks for what goes at the top. */
const GROUND: Ground = { depth: 130, unit: 3, home: 0 };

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

/** Places the belt one place at a time, as wide as the room lets it, with the stone apart at the end. */
function placeBelt(belt: Belt, count: number, from: number, room: number): BeltPlace[] {
	let slots = slotsOf(belt, count);
	let stoneWidth = (step: number) => Math.max(BELT.stone, step + 1);
	let step =
		BELT.steps.find((one) => slots.length * one + 1 + BELT.gap + stoneWidth(one) <= room) ??
		BELT.steps.at(-1)!;
	let firstFree = slots.indexOf(null);
	let isMissing = belt.selected !== "stone" && countOf(belt, belt.selected) <= 0;
	let potions = slots.map((item, index): BeltPlace => {
		let isChosen = isMissing ? index === firstFree : item !== null && item === belt.selected;
		return { item, x: from + index * step, width: step + 1, isFull: item !== null, isChosen };
	});
	let stone: BeltPlace = {
		item: "stone",
		x: from + slots.length * step + 1 + BELT.gap,
		width: stoneWidth(step),
		isFull: belt.stones > 0,
		isChosen: belt.selected === "stone",
	};
	return [...potions, stone];
}

/** Lays the status out over a screen some units wide, with a belt that has some places for potions. */
export function layHud(
	shape: HudShape,
	width: number,
	carried = startingBelt(),
	count = placesOf({ beltPotions: 0 }),
	{ depth, home, unit }: Ground = GROUND,
): HudLayout {
	let isUpright = shape === "upright";
	let thumbs = shape === "sideways" ? THUMBS : { left: 0, right: 0 };
	let belt = isUpright ? 36 : 114;
	let corner = { right: width - 4, top: MAP_TOP[shape] };
	let columns = shape === "sideways" && width < TIGHT ? 4 : 5;
	let beside = NUMBERS[shape] + (shape === "sideways" ? columns * CELL.width : 0);
	let places = placeBelt(carried, count, belt, width - beside - belt);
	let last = places.at(-1)!;
	let beltEnd = last.x + last.width + 2;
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
		foot: {
			left: Math.ceil(thumbs.left / unit),
			right: width - Math.ceil(thumbs.right / unit),
			bottom: Math.floor(depth - home / unit),
		},
		isStacked: isUpright,
	};
}

/**
 * Where the line of a mount starts and the furthest it can end: beside the bar of energy, before the belt, or
 * beside the gear where the belt is over it, so it moves right with each piece worn.
 */
export function mountLineOf(
	{ belt, energy, gear, isStacked, width }: HudLayout,
	worn: number,
): Vector & { end: number } {
	if (isStacked) return { x: gear.x + worn * WORN.step, y: gear.y + 1.5, end: width - 3 };
	return { x: BAR.x + BAR.width + 1.5, y: energy, end: belt - 1 };
}

/** Whether the character has been in a room, on this trip or on another. */
export function isWalked({ known, visited }: Room): boolean {
	return visited || known === true;
}

/** The rooms of a floor the player knows about: the ones walked and those behind their doors. */
export function knownRooms(rooms: ReadonlyArray<Room>): Room[] {
	return rooms.filter(
		(room) =>
			!isLair(room) &&
			(isWalked(room) ||
				Object.values(room.doors).some((id) => rooms[id] !== undefined && isWalked(rooms[id]))),
	);
}

/** Where a map with a limit starts along one way so it keeps a room in its middle. */
function startOf(here: number, least: number, count: number, most: number): number {
	if (count <= most) return least;
	return Math.min(least + count - most, Math.max(least, here - Math.floor(most / 2)));
}

/** The rooms the map of the status shows: where they start on the floor, and how many fit; the lair of Tiamat is apart from them all. */
export function mapWindow(
	{ room, rooms: all }: Pick<Game, "room" | "rooms">,
	{ map: { most } }: HudLayout,
): { at: Vector; columns: number; rows: number } {
	let rooms = all.filter((one) => !isLair(one));
	let least = {
		x: Math.min(...rooms.map(({ at }) => at.x)),
		y: Math.min(...rooms.map(({ at }) => at.y)),
	};
	let columns = Math.max(...rooms.map((one) => one.at.x + spanOf(one).across)) - least.x;
	let rows = Math.max(...rooms.map((one) => one.at.y + spanOf(one).down)) - least.y;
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
