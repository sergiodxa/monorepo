/**
 * The places of the dungeon where nobody fights, in the stone of any stratum: what stands in a safe zone,
 * and the floor cities, a cavern as wide as the rules say with streets between its buildings.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Vector } from "~/app/services/game/types";
import type { SafeZone } from "~/app/services/game/world/places";
import type { CityBuilding } from "~/app/services/game/world/types";

import { ROOM, TILE as UNITS } from "~/app/services/game/floor";

import type { Placement } from "../layout";
import type { Grid, Palette } from "../sprite";
import type { TileSet } from "../tiles";
import type { Front, Stand, Style } from "../town/build";
import type { LitTile, TownLight } from "../town/lights";

import { INTERIOR_TILES } from "../interior/tiles";
import { layRoom } from "../layout";
import { grain, Sketch, TILE } from "../sketch";
import { layChimney, layDoor, layGable, laySlope, layWall, Stack } from "../town/build";
import { lightsOf, litOver } from "../town/lights";
import { TOWN_PALETTE } from "../town/palette";
import { SERVICE_TILES } from "../town/services";
import { TOWN_TILES } from "../town/tiles";

import type { Kit } from "./kit";
import type { Stratum } from "./stratum";

import { joinKits, mixPaint } from "./kit";

/** The keys of the town's palette for the stone of walls, from dark to light. */
const WALL_STONE = "YXWVU";

/** The keys of the town's palette for the stones of a street, from dark to light. */
const STREET_STONE = "onmlk";

/** The keys that give light, which stay as bright as they are above. */
const BRIGHT = /[gu!?xvR]/;

/** How much of the dark of a stratum falls on what people brought from the town. */
const GLOOM = 0.14;

/** The colors of the town below: its stone comes from the walls and the floor of the stratum. */
function paintTown({ light, palette }: Stratum): Palette {
	let painted: Record<string, string> = Object.fromEntries(
		Object.entries(TOWN_PALETTE).map(([key, paint]) => [
			key,
			BRIGHT.test(key) ? paint : mixPaint(paint, light.night.color, GLOOM),
		]),
	);
	let glow = palette["A"]!;
	for (let [index, key] of Array.from(WALL_STONE).entries()) {
		let step = palette["EDCBA"[index]!]!;
		painted[key] = mixPaint(step, TOWN_PALETTE[key]!, 0.3);
	}
	for (let [index, key] of Array.from(STREET_STONE).entries()) {
		painted[key] = mixPaint(palette["dcabf"[index]!]!, glow, 0.12 + index * 0.07);
	}
	return painted;
}

/** The sides a street can end on. */
const SIDES = {
	n: [0, -1],
	s: [0, 1],
	w: [-1, 0],
	e: [1, 0],
} as const;

/** The kerb on one side of a street: a row of long stones, lit from above. */
function drawKerb(side: keyof typeof SIDES): Grid {
	return new Sketch()
		.each((x, y) => {
			let isLying = side === "n" || side === "s";
			let along = isLying ? x : y;
			let into = { n: y, s: TILE - 1 - y, w: x, e: TILE - 1 - x }[side];
			if (into > 6) return null;
			if (into === 6 || into === 0 || along % 16 === 15) return "o";
			if (isLying ? y % 6 === 1 : along % 16 === 0) return "k";
			return grain(along >> 2, into >> 1, 231) < 0.25 ? "m" : "l";
		})
		.tile();
}

/** The pieces of the town, of its buildings' insides and of these places that are used below. */
const USED =
	/^(lit-)?(wall-(timber|stone|white|torch)|gable|lip|back|roof|brace|window|dormer|door|portal|stained|rose|chimney|banner|sign|awning|forge|cobbles|lamp|crate|barrel|bench|stall|notice-board|brazier|flame|anvil|sack|tent|bedroll|lift|shade-e|counter-guild|tray|scale|column-0|hearth|blades|ledger|mat-red|mat-green|lantern-lit)(-|$)/;

/** The town's tiles that the places below use, with the kerbs of their streets. */
const REFUGE_TILES: TileSet = {
	...Object.fromEntries(
		Object.entries({ ...INTERIOR_TILES, ...TOWN_TILES, ...SERVICE_TILES }).filter(([name]) =>
			USED.test(name),
		),
	),
	"street-n": drawKerb("n"),
	"street-s": drawKerb("s"),
	"street-w": drawKerb("w"),
	"street-e": drawKerb("e"),
};

/** Joins the tiles of a stratum with everything its safe zones and its city are built with. */
export function createRefuge(stratum: Stratum): Kit {
	return joinKits(stratum, { tiles: REFUGE_TILES, palette: paintTown(stratum) });
}

/** A place where nobody fights, as tiles. */
export interface RefugeLayout {
	/** What lies flat, in the order it is drawn. */
	ground: Placement[];
	/** The crystal in the walls, already in the ground. */
	veins: Placement[];
	stands: Stand[];
	/** The lights of its lamps, windows and forges, as in the town. */
	lights: TownLight[];
	/** The tiles to draw over the ones that are lit. */
	lit: LitTile[];
	/** The fires on its floor, by the foot of their logs. */
	fires: Vector[];
}

/** Adds to some ground and stands the lights they give. */
function light(ground: Placement[], veins: Placement[], stands: Stand[]): RefugeLayout {
	let tiles = stands.flatMap((stand) => stand.tiles);
	return { ground, veins, stands, lights: lightsOf(tiles), lit: litOver(tiles), fires: [] };
}

/** The column where a piece three tiles wide starts, for its middle to be over a spot. */
function startOf({ x }: Vector): number {
	return x / UNITS - 1.5;
}

/** The row under a spot. */
function rowOf({ y }: Vector): number {
	return Math.floor(y / UNITS);
}

/** Torches on the far wall, by the column each one is in, and lanterns on both side walls, by their row. */
function lightWalls(torches: ReadonlyArray<number>, lanterns: ReadonlyArray<number>, end: number) {
	return [
		...torches.map((column) => new Stack(2).put("wall-torch", column, 0.9).stand()),
		...lanterns.flatMap((row) =>
			[0, end].map((column) => new Stack(row).put("lantern-lit", column, row).stand()),
		),
	];
}

/** A stall with a lantern under its roof, by the spot it is used from. */
function layStall(name: "stall" | "stall-travel", spot: Vector): Stand {
	let stack = new Stack(rowOf(spot));
	return stack
		.piece(name, startOf(spot), stack.row - 2, 3, 3)
		.put("lantern-lit", spot.x / UNITS - 0.5, stack.row - 1.35)
		.stand();
}

/**
 * Lays out a safe zone as people settled in it: the counter of the bank and the forge against the far
 * wall, with their signs and tools on it, a stall in each of two corners and the tent by a fire in another.
 */
export function laySafeZone({ barrel, fire, spots }: SafeZone, hasFire = true): RefugeLayout {
	let { banker, carrier, merchant, repairer, shelter } = spots;
	let desk = new Stack(rowOf(banker) - 1);
	let middle = banker.x / UNITS;
	desk
		.piece("counter-guild", middle - 1, desk.row - 1, 1, 2)
		.piece("counter-guild", middle, desk.row - 1, 1, 2)
		.put("scale", middle - 0.95, desk.row - 1.15)
		.put("ledger", middle + 0.05, desk.row - 1.05);
	let hearth = Math.floor(repairer.x / UNITS) - 2;
	let tent = new Stack(rowOf(shelter));
	let flat = new Stack(0)
		.put("sign-bank", middle - 0.5, 0.75)
		.piece("blades", hearth + 2.6, 0.95, 2, 2)
		.piece("mat-red", startOf(carrier), rowOf(carrier) + 0.7, 3, 1)
		.piece("mat-green", startOf(merchant), rowOf(merchant) + 0.7, 3, 1)
		.stand();
	let layout = light(
		flat.tiles,
		[],
		[
			...lightWalls([1.4, 4.2, 18], [4.3, 8.6], ROOM.columns - 1),
			desk.stand(),
			new Stack(3).piece("hearth", hearth, 0, 3, 4).stand(),
			new Stack(4).piece("anvil", hearth + 2, 3, 2, 2).stand(),
			new Stack(3).piece("crate-full", ROOM.columns - 2, 2, 1, 2).stand(),
			new Stack(barrel.row).piece("barrel", barrel.column, barrel.row - 1, 1, 2).stand(),
			layStall("stall", merchant),
			layStall("stall-travel", carrier),
			tent.piece("tent", startOf(shelter), tent.row - 2, 3, 3).stand(),
		],
	);
	if (!hasFire) return layout;
	let blaze: TownLight = { kind: "brazier", turn: null, x: fire.x, y: fire.y - 8 };
	return { ...layout, lights: [...layout.lights, blaze], fires: [fire] };
}

/** How each building of a floor city looks. */
const STYLES: Readonly<Record<CityBuilding["id"], Style>> = {
	church: { wall: "white", roof: "blue", front: "gable", height: 2 },
	inn: { wall: "stone", upper: "timber", roof: "red", front: "slope", height: 2 },
	store: { wall: "timber", roof: "green", front: "slope", height: 2 },
	forge: { wall: "stone", roof: "slate", front: "slope", height: 2 },
	bank: { wall: "white", roof: "slate", front: "gable", height: 2 },
	guild: { wall: "stone", roof: "red", front: "gable", height: 2 },
};

/** Puts what tells a building of the city from the rest. The door is in the middle of its front. */
function decorate(stack: Stack, { column, columns, id }: CityBuilding, foot: number): void {
	let door = column + columns / 2 - 0.5;
	let windows = (style: string, ...places: number[]) => {
		for (let place of places) stack.put(`window-${style}`, column + place, foot - 0.8);
	};
	let lamp = (at: number) => stack.piece("lamp", at, foot - 2, 1, 3);
	switch (id) {
		case "church":
			stack.piece("portal", door - 1, foot - 2, 3, 3);
			for (let place of [1.2, columns - 2.2]) {
				stack.piece("stained", column + place, foot - 1.6, 1, 2);
			}
			stack.put("rose", door, foot - 3);
			return;
		case "guild":
			stack.piece("portal", door - 1, foot - 2, 3, 3);
			for (let place of [1.4, columns - 2.4]) {
				stack.piece("banner", column + place, foot - 2.05, 1, 2);
			}
			return;
		case "store":
			windows("plain", 0.6);
			stack
				.put("window-plain", column + 3.9, foot - 0.42)
				.put("window-plain", column + 4.7, foot - 0.42);
			stack.piece("awning", column + 3.8, foot - 1.08, 2, 1);
			stack.put("sign-shop", door - 1.05, foot - 1);
			return;
		case "forge":
			windows("plain", 0.5);
			stack.piece("forge", column + 3.7, foot - 1, 2, 2);
			stack.put("sign-smith", door - 1.05, foot - 1);
			return;
		case "inn":
			windows("shutters", 0.4, 4.4);
			stack.put("sign-inn", door - 1.05, foot - 1);
			lamp(door + 1.1);
			return;
		case "bank":
			windows("plain", 1, 4);
			for (let place of [0, columns - 1]) {
				stack.piece("column-0", column + place, foot - 2, 1, 3);
			}
			stack.put("sign-bank", door, foot - 2.7);
	}
}

/** Puts a building of the city together. */
function layCityBuilding(building: CityBuilding): Stand {
	let { column, columns, id, row, rows } = building;
	let style = STYLES[id];
	let foot = row + rows - 1;
	let stack = new Stack(foot);
	let front: Front = { column, columns, foot, height: style.height };
	let isGrand = id === "church" || id === "guild";
	if (isGrand) {
		layWall(stack, front, style, true);
		laySlope(stack, front, style.roof, 2);
		let nave = { ...front, column: column + 1, columns: columns - 2 };
		layWall(stack, nave, style, false);
		layGable(stack, nave, style, 1);
	} else if (style.front === "gable") {
		layChimney(stack, column + columns - 1.6, foot - style.height - 2.4);
		layWall(stack, front, style, false);
		layGable(stack, front, style, 1);
	} else {
		layWall(stack, front, style, true);
		laySlope(stack, front, style.roof, 3);
		layChimney(stack, column + columns - 1.7, foot - 4.6);
	}
	if (!isGrand) layDoor(stack, { door: column + columns / 2 - 0.5 }, foot, style.wall);
	decorate(stack, building, foot);
	for (let corner of [-0.45, columns - 0.55]) {
		stack.put("lantern-lit", column + corner, foot - 1.35);
	}
	return stack.stand();
}

/** A floor city as the rules describe it. */
export interface CityPlan {
	tiles: ReadonlyArray<string>;
	buildings: ReadonlyArray<CityBuilding>;
	/** The landings and the services its streets reach, by their feet. */
	stops: ReadonlyArray<Vector>;
	/** Where the lift up to the surface is, by the middle of its foot. */
	lift: Vector;
}

/**
 * The place of a one-screen room that looks like a place of a larger one. Each quarter of the city has
 * the walls of its corner, and the floor of the two on the inside goes on without a border.
 */
function placeInRoom(at: number, size: number, small: number, walls: number): number {
	if (at < small / 2) return at;
	let end = at - (size - small);
	if (end >= small / 2) return end;
	let inside = small - walls - 4;
	let first = walls + ((walls + 1) % 2);
	return first + 1 + ((at - first - 1) % (inside - (inside % 2)));
}

/** The streets: a square in the middle, and a way from it to every stop. */
function findStreets({ stops, tiles }: CityPlan): (column: number, row: number) => boolean {
	let [columns, rows] = [tiles[0]!.length, tiles.length];
	let middle = { column: columns / 2, row: Math.round(rows * 0.58) };
	let paved = new Set<string>();
	let pave = (column: number, row: number) => {
		if (tiles[row]?.[column] === ".") paved.add(`${column},${row}`);
	};
	for (let row = 0; row < rows; row++) {
		for (let column = 0; column < columns; column++) {
			let [across, down] = [column + 0.5 - middle.column, row + 0.5 - middle.row];
			if ((across / 6.4) ** 4 + (down / 4.4) ** 4 < 1) pave(column, row);
		}
	}
	for (let stop of stops) {
		let [from, line] = [Math.floor(stop.x / UNITS - 0.5), Math.floor(stop.y / UNITS)];
		let step = Math.sign(middle.column - from) || 1;
		for (let column = from; column !== middle.column + step; column += step) {
			for (let row of [line, line + 1]) pave(column, row);
		}
		for (let row = Math.min(line, middle.row); row <= Math.max(line, middle.row); row++) {
			for (let column of [middle.column - 1, middle.column]) pave(column, row);
		}
	}
	return (column, row) => paved.has(`${column},${row}`);
}

/** Lays out a floor city: the cavern, its streets, its buildings and the lift. */
export function layCity(plan: CityPlan, seed: number): RefugeLayout {
	let { buildings, lift, tiles } = plan;
	let [columns, rows] = [tiles[0]!.length, tiles.length];
	let wall = "#".repeat(ROOM.columns);
	let open = `#${".".repeat(ROOM.columns - 2)}#`;
	let small = [wall, wall, wall, ...Array.from({ length: ROOM.rows - 4 }, () => open), wall];
	let quarters = [0, 1, 2, 3].map((id) =>
		layRoom({ id, tiles: small }, { place: "floor", seed, floor: 0 }),
	);
	let ground: Placement[] = [];
	let veins: Placement[] = [];
	let isPaved = findStreets(plan);
	for (let row = 0; row < rows; row++) {
		for (let column = 0; column < columns; column++) {
			let x = placeInRoom(column, columns, ROOM.columns, 1) * UNITS;
			let y = placeInRoom(row, rows, ROOM.rows, 3) * UNITS;
			let quarter = quarters[(column < columns / 2 ? 0 : 1) + (row < rows / 2 ? 0 : 2)]!;
			let at = { x: column * UNITS, y: row * UNITS };
			let isHere = (one: Placement) => one.x === x && one.y === y;
			if (isPaved(column, row)) {
				ground.push({ tile: `cobbles-${Math.floor(grain(column, row, 232) * 3)}`, ...at });
				for (let [side, [across, down]] of Object.entries(SIDES)) {
					let isEdge =
						!isPaved(column + across, row + down) && tiles[row + down]?.[column + across] !== "x";
					if (isEdge) ground.push({ tile: `street-${side}`, ...at });
				}
			} else ground.push(...quarter.ground.filter(isHere).map(({ tile }) => ({ tile, ...at })));
			veins.push(...quarter.veins.filter(isHere).map(({ tile }) => ({ tile, ...at })));
		}
	}
	let foot = Math.floor((lift.y - 1) / UNITS);
	let corners = [-1, 1].flatMap((side) =>
		[0.4, 0.8].map((share) => ({
			column: columns / 2 - 0.5 + side * 6.2,
			row: Math.round(rows * share) - 1,
		})),
	);
	let stands = [
		...lightWalls([1.2, 5.6, 9, 19.5, 30, 33.4, 37.8], [5, 9, 13, 17, 21], columns - 1),
		...buildings.map(layCityBuilding),
		new Stack(foot).piece("lift", lift.x / UNITS - 1.5, foot - 3, 3, 4).stand(),
		...corners.map(({ column, row }) =>
			new Stack(row).piece("lamp", column, row - 2, 1, 3).stand(),
		),
	];
	return light(ground, veins, stands);
}

/** The size of a piece of a safe zone or a city in tiles of 32 pixels, for the rules to give it ground. */
export const REFUGE_SIZES = {
	stall: { columns: 3, rows: 3, base: 1 },
	forge: { columns: 4, rows: 2, base: 1 },
	tent: { columns: 3, rows: 3, base: 1 },
	lift: { columns: 3, rows: 4, base: 1 },
	lamp: { columns: 1, rows: 3, base: 1 },
} as const;
