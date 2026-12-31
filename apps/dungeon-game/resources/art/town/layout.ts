/**
 * Decides which tile of the town goes in each place, from the map alone: the edges where two grounds
 * meet, the mountain and the wall that close the town, and every building piece by piece for whatever
 * size it has.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import { createRandom } from "@sdxc/random";

import type { HomeStage } from "~/app/services/game/economy/state";
import type { InnStage } from "~/app/services/game/inn";
import type { TownLook } from "~/app/services/game/neighborhood/town";
import type { TownMap } from "~/app/services/game/town";
import type { Building, Prop, Vector } from "~/app/services/game/types";

import { TILE } from "~/app/services/game/floor";
import { isInField } from "~/app/services/game/ranch-map";
import { BUILDINGS, PROP_COLUMNS, TOWN_GROUND, townMap } from "~/app/services/game/town";

import type { Placement } from "../layout";

import type { Front, Stand, Style } from "./build";
import type { TileSide } from "./ground";
import type { LotId } from "./homes";
import type { RoofColor } from "./palette";

import { layChimney, layDoor, layGable, laySlope, layWall, Stack } from "./build";
import { layFeast } from "./feast";
import { CROPS } from "./gardens";
import { CORNERS, TOWN_VARIANTS } from "./ground";
import { layLot, layYard } from "./homes";
import { layInn } from "./inn";
import { layKeepsakes } from "./keepsakes";
import { layPlace } from "./places";
import { layRanchGate } from "./ranch";
import { ROCK_REPEAT } from "./rock";
import { WALL_VARIANTS } from "./wall";

export type { Stand } from "./build";

/** The town as tiles. */
export interface TownLayout {
	/** What lies flat, in the order it is drawn; the mountain and the wall go last. */
	ground: Placement[];
	stands: Stand[];
	/** The tiles of water away from the bank, where it glints. */
	water: Vector[];
	/** Where smoke comes out of a chimney. */
	chimneys: Vector[];
	/** Where the flame of a brazier burns: the upper left corner of its tile. */
	flames: Vector[];
}

/** The dungeon's entrance, whose base is part of the mountain. */
const ENTRANCE = BUILDINGS.find(({ id }) => id === "dungeon")!;

/** The last column and row of the map. */
const LAST = { column: TOWN_GROUND[0]!.length - 1, row: TOWN_GROUND.length - 1 } as const;

/** The rows of the map of the town, which change with the home of the character. */
type Ground = TownMap["ground"];

/** The ground at a place; there is grass under everything that stands. */
function groundAt(map: Ground, column: number, row: number): string {
	let ground = map[row]?.[column] ?? ",";
	return ":.~_-%".includes(ground) ? ground : ",";
}

/** Whether the mountain takes a place. It goes on past the sides of the map. */
function isRock(column: number, row: number, map: Ground = TOWN_GROUND): boolean {
	let across = Math.min(LAST.column, Math.max(0, column));
	let { column: left, columns, row: top, rows } = ENTRANCE;
	let isEntrance = across >= left && across < left + columns && row >= top && row < top + rows;
	return row < 0 || isEntrance || map[row]?.[across] === "^";
}

/** Whether there is water at a place and all around it. */
function isOpenWater(map: Ground, column: number, row: number): boolean {
	let steps = [-1, 0, 1];
	return steps.every((x) => steps.every((y) => groundAt(map, column + x, row + y) === "~"));
}

/** The place next to a tile on each side. */
const BESIDE: Readonly<Record<TileSide, readonly [number, number]>> = {
	n: [0, -1],
	e: [1, 0],
	s: [0, 1],
	w: [-1, 0],
};

/** The edges a surface leaves over a tile it surrounds, by where it is around it. */
function edgesAt(name: string, covers: (across: number, down: number) => boolean): string[] {
	let edges: string[] = [];
	let left = new Set((Object.keys(BESIDE) as TileSide[]).filter((side) => covers(...BESIDE[side])));
	let sides = new Set(left);
	for (let [down, across] of CORNERS) {
		if (sides.has(down) && sides.has(across)) {
			edges.push(`${name}-${down}${across}`);
			left.delete(down);
			left.delete(across);
		} else if (!sides.has(down) && !sides.has(across)) {
			if (covers(BESIDE[across][0], BESIDE[down][1])) edges.push(`${name}-dot-${down}${across}`);
		}
	}
	return [...[...left].map((side) => `${name}-${side}`), ...edges];
}

/** What grows at a place of a garden: each row has one kind of plant, with a few gaps. */
function cropAt(map: Ground, column: number, row: number, random: SeededRandom): string[] {
	let start = column;
	while (groundAt(map, start - 1, row) === "%") start--;
	return random.bool(0.1) ? [] : [`crop-${CROPS[(row + start * 5) % CROPS.length]}`];
}

/** The paving in front of the dungeon, whose cracks fill with crystals toward the entrance. */
function slabTiles(map: Ground, column: number, row: number, random: SeededRandom): string[] {
	let [across, down] = ROCK_REPEAT.slab;
	let tiles = [`slab-${column % across}-${row % down}`];
	if (groundAt(map, column - 1, row) === ",") tiles.push("slab-kerb-w");
	if (groundAt(map, column + 1, row) === ",") tiles.push("slab-kerb-e");
	let far = Math.hypot(column - ENTRANCE.door, row - ENTRANCE.row - ENTRANCE.rows);
	let isWay = Math.abs(column - ENTRANCE.door) < 2;
	if (!isWay && random.bool(Math.max(0, 0.5 - far * 0.06))) {
		tiles.push(`sprout-${random.int(0, 2)}`);
	}
	return tiles;
}

/** The tiles of the ground at a place, from the lowest to the one on top. */
function groundTiles(map: Ground, column: number, row: number, random: SeededRandom): string[] {
	let ground = groundAt(map, column, row);
	let variant = (name: "grass" | "dirt" | "cobbles") =>
		`${name}-${random.bool(0.5) ? 0 : random.int(0, TOWN_VARIANTS[name] - 1)}`;
	let isGrass = (x: number, y: number) => ",~".includes(groundAt(map, column + x, row + y));
	if (ground === "~") {
		return ["water", ...edgesAt("bank", (x, y) => groundAt(map, column + x, row + y) !== "~")];
	}
	if (ground === ".") return [variant("cobbles"), ...edgesAt("turf", isGrass)];
	if (ground === ":") {
		let paved = edgesAt("kerb", (x, y) => groundAt(map, column + x, row + y) === ".");
		return [variant("dirt"), ...paved, ...edgesAt("turf", isGrass)];
	}
	if (ground === "%")
		return ["soil", ...edgesAt("turf", isGrass), ...cropAt(map, column, row, random)];
	if (ground === "_") return slabTiles(map, column, row, random);
	if (ground === "-") {
		if (groundAt(map, column - 1, row) !== "-") return ["steps-w"];
		return [groundAt(map, column + 1, row) === "-" ? "steps-m" : "steps-e"];
	}
	let tiles = [variant("grass")];
	if (map[row]?.[column] === "f" || (tiles[0] === "grass-3" && random.bool(0.12))) {
		tiles.push(`flowers-${random.int(0, TOWN_VARIANTS.flowers - 1)}`);
	}
	return tiles;
}

/** The walls and the roof of the buildings that are the same at every stage of the home. */
const STYLES: Readonly<Record<Exclude<Building["id"], "dungeon" | "inn" | LotId>, Style>> = {
	home: { wall: "timber", roof: "red", front: "gable", height: 2 },
	guild: { wall: "stone", upper: "timber", roof: "blue", front: "slope", height: 3 },
	smith: { wall: "stone", roof: "slate", front: "slope", height: 2 },
	shop: { wall: "timber", roof: "green", front: "slope", height: 2 },
	church: { wall: "white", roof: "blue", front: "gable", height: 3 },
	"house-1": { wall: "timber", roof: "blue", front: "gable", height: 2 },
	"house-5": { wall: "timber", roof: "blue", front: "slope", height: 2 },
};

/** What tells a building from the rest, over its walls and its roof. */
function decorate(stack: Stack, building: Building, foot: number): void {
	let { column, columns, door, id } = building;
	let windows = (style: string, ...places: number[]) => {
		for (let place of places) stack.put(`window-${style}`, column + place, foot - 1 + 0.2);
	};
	switch (id) {
		case "home":
			windows("flowers", 1, 3);
			stack.put("window-plain", door, foot - 2.7);
			return;
		case "guild":
			stack.piece("portal", door - 1, foot - 2, 3, 3);
			for (let place of [1, 7]) stack.piece("banner", column + place, foot - 2.05, 1, 2);
			for (let place of [2, 6]) stack.put("window-plain", column + place, foot - 1.75);
			for (let place of [0.1, 7.9]) stack.put("window-plain", column + place, foot - 1.75);
			return;
		case "smith":
			windows("plain", 1);
			stack.piece("forge", column + 4, foot - 1, 2, 2);
			stack.put("sign-smith", door + 1, foot - 1);
			return;
		case "shop":
			windows("plain", 1);
			for (let place of [4, 5]) stack.put("window-plain", column + place, foot - 0.42);
			stack.piece("awning", column + 4, foot - 1.08, 2, 1);
			stack.put("sign-shop", door - 1, foot - 1);
			stack
				.piece("dormer", column + 1, foot - 3.7, 2, 2)
				.piece("dormer", column + 4, foot - 3.7, 2, 2);
			return;
		case "church":
			stack.piece("portal", door - 1, foot - 2, 3, 3);
			for (let place of [1.41, columns - 2.41]) {
				stack.piece("stained", column + place, foot - 1.6, 1, 2);
			}
			stack.put("rose", door, foot - 3.4);
			return;
		default:
			for (let x = 1; x < columns - 1; x++) {
				if (column + x === door) continue;
				windows((x + columns) % 2 === 0 ? "shutters" : "flowers", x);
			}
	}
}

/** The drawing of its own that a building has instead of a common one, or null. */
function lotOf({ id }: Building, stage: HomeStage): LotId | null {
	if (id === "bank" || id === "workshop") return id;
	return id === "home" && stage !== "room" ? stage : null;
}

/** Puts a building together from its size and its style. */
function layBuilding(
	building: Building,
	stage: HomeStage,
	inn: InnStage,
): { stand: Stand; chimneys: Vector[] } | null {
	let { column, columns, door, id, row, rows } = building;
	let lot = lotOf(building, stage);
	if (lot !== null) return layLot(lot, building);
	if (id === "inn") return layInn(inn, building);
	if (id === "dungeon" || id === "bank" || id === "workshop") return null;
	let style = STYLES[id];
	let foot = row + rows - 1;
	let stack = new Stack(foot);
	let front: Front = { column, columns, foot, height: style.height };
	let chimney: Vector | null = null;
	if (id === "church") {
		layWall(stack, { ...front, height: 2 }, style, true);
		laySlope(stack, { ...front, height: 2 }, style.roof, 3);
		let nave = { ...front, column: column + 1, columns: columns - 2 };
		layWall(stack, nave, style, false);
		layGable(stack, nave, style, 1);
	} else if (style.front === "gable") {
		chimney = layChimney(stack, column + columns - 1.6, foot - style.height - 2.4);
		layWall(stack, front, style, false);
		layGable(stack, front, style, 1);
	} else {
		layWall(stack, front, style, true);
		laySlope(stack, front, style.roof, id === "guild" ? 4 : 3);
		if (id === "smith") chimney = layChimney(stack, column + 4.5, foot - 4.6);
		else if (id === "shop") chimney = layChimney(stack, column + 3, foot - 4.6);
		else if (id !== "guild") chimney = layChimney(stack, column + columns - 1.7, foot - 4.6);
	}
	if (id === "guild") {
		let porch: Front = { column: door - 1, columns: 3, foot, height: 3 };
		for (let x = 0; x < 3; x++) stack.put("wall-timber-middle-m", porch.column + x, foot - 2);
		layGable(stack, porch, style, 2);
	}
	if (id !== "guild" && id !== "church") layDoor(stack, building, foot, style.wall);
	decorate(stack, building, foot);
	return {
		stand: withColor(stack.stand(), style.roof),
		chimneys: chimney === null ? [] : [chimney],
	};
}

/** Gives the windows of a roof the color of that roof. */
function withColor(stand: Stand, color: RoofColor): Stand {
	let tiles = stand.tiles.map((one) => ({
		...one,
		tile: one.tile.replace(/^dormer-/, `dormer-${color}-`),
	}));
	return { ...stand, tiles };
}

/** A shelf of rock with grass, by its row and its first and last columns. */
interface Ledge {
	row: number;
	from: number;
	to: number;
}

/** Whether something of the entrance's drawing takes a place of the mountain. */
function isByEntrance(column: number, row: number): boolean {
	let foot = ENTRANCE.row + ENTRANCE.rows - 1;
	return Math.abs(column - ENTRANCE.door) < 4 && row > foot - 6;
}

/** Spreads ledges over the mountain in two uneven lines, where there is rock all around them. */
function findLedges(random: SeededRandom): Ledge[] {
	let ledges: Ledge[] = [];
	for (let line of [1, 4]) {
		let from = -random.int(0, 2);
		let turn = random.int(0, 1);
		while (from <= LAST.column) {
			let row = line + turn;
			let to = from + random.int(4, 8);
			let holds = Array.from({ length: to - from + 1 }, (_, index) => from + index).every(
				(column) => isRock(column, row + 1) && !isByEntrance(column, row),
			);
			if (holds) ledges.push({ row, from, to });
			from = holds ? to + random.int(0, 2) : from + 1;
			turn = 1 - turn;
		}
	}
	return ledges;
}

/**
 * The mountain with its ledges, what grows on them, its crystals and the arch in the middle. Its chance is drawn
 * for the whole rock, so opening a clearing leaves the rest as it was.
 */
function layMountain(map: Ground, random: SeededRandom): Placement[] {
	let tiles: Placement[] = [];
	let put = (tile: string, column: number, row: number) =>
		tiles.push({ tile, x: column * TILE, y: row * TILE });
	let everyLedge = findLedges(random);
	let ledges = everyLedge.filter(({ from, row, to }) =>
		Array.from({ length: to - from + 1 }, (_, index) => from + index).every((column) =>
			isRock(column, row + 1, map),
		),
	);
	let [across, down] = ROCK_REPEAT.cliff;
	for (let row = 0; row <= LAST.row; row++) {
		for (let column = 0; column <= LAST.column; column++) {
			if (!isRock(column, row)) continue;
			let isWhole = isRock(column - 1, row) && isRock(column + 1, row);
			let isOnLedge = everyLedge.some(
				(one) => one.row === row && column >= one.from && column <= one.to,
			);
			let near = Math.max(0, 1 - Math.abs(column - ENTRANCE.door) / 22);
			let mayShine = isWhole && !isOnLedge && !isByEntrance(column, row);
			let vein = mayShine && random.bool(0.04 + near * 0.26) ? random.int(0, 2) : null;
			if (!isRock(column, row, map)) continue;
			let level = isRock(column, row + 1, map) ? "face" : "foot";
			let shelf = ledges.find(({ from, to }) => column >= from && column <= to);
			if (level === "face" && row <= (shelf?.row ?? 1)) level = "far";
			let side = "m";
			if (!isRock(column - 1, row, map)) side = "w";
			if (!isRock(column + 1, row, map)) side = "e";
			if (level === "foot" && groundAt(TOWN_GROUND, column, row + 1) === "_") {
				put(`slab-${(column + ROCK_REPEAT.slab[0]) % ROCK_REPEAT.slab[0]}-${row % 2}`, column, row);
			}
			put(`cliff-${level}-${side}-${(column + across) % across}-${row % down}`, column, row);
			if (vein !== null && side === "m") put(`vein-${vein}`, column + 0.1, row - 0.1);
		}
	}
	for (let ledge of everyLedge) {
		let { from, row, to } = ledge;
		let grow = ledges.includes(ledge) ? put : () => 0;
		for (let column = from; column <= to; column++) {
			let tile = `ledge-${(column + 8) % ROCK_REPEAT.ledge}-0`;
			if (column === from) tile = "ledge-w";
			if (column === to) tile = "ledge-e";
			grow(tile, column, row);
		}
		for (let column = from + 1; column < to; column++) {
			if (random.bool(0.35)) {
				for (let index = 0; index < 9; index++) {
					let [x, y] = [index % 3, Math.floor(index / 3)];
					grow(`pine-${x}-${y}`, column - 1 + x, row - 2.55 + y);
				}
				column++;
			} else if (random.bool(0.4)) grow("bush", column, row - 0.55);
		}
	}
	let foot = ENTRANCE.row + ENTRANCE.rows - 1;
	for (let index = 0; index < 25; index++) {
		let [x, y] = [index % 5, Math.floor(index / 5)];
		put(`entrance-${x}-${y}`, ENTRANCE.door - 2 + x, foot - 4 + y);
	}
	return tiles;
}

/** The first row of the wall along the bottom, and the middle of the street that goes through it. */
const SOUTH = TOWN_GROUND.findIndex((row) => /^#+G+#+$/.test(row));
const GATE = { column: 31.5, columns: 3 } as const;

/** How many tiles the wall stretches for before its drawing repeats, and how high it stands. */
const WALL = { repeat: 4, rows: 5, lift: 3 } as const;

/** The size of a tower and of the house over the gate, in tiles. */
const TOWER = { columns: 4, rows: 10 } as const;
const GATEHOUSE = { columns: 8, rows: 7 } as const;

/** The row the towers of each side wall stand on: the one in the mountain, and one clear of the houses. */
const SIDE_TOWERS = { left: [10, 20], right: [10, 25] } as const;

/** The tiles of the top of a side wall at a row, which goes up in front of the mountain. */
function sideTiles(isLeft: boolean, row: number): readonly (readonly [string, number])[] {
	let left = isLeft ? 0 : LAST.column - 1;
	return [0, 1].map((x) => [`wall-side-${x}-${row % WALL.repeat}`, left + x] as const);
}

/** The wall on the other three sides, with its shadow and the ivy on its outer face. */
function layWallAround(random: SeededRandom): Placement[] {
	let tiles: Placement[] = [];
	let put = (tile: string, column: number, row: number) =>
		tiles.push({ tile, x: Math.round(column * TILE), y: Math.round(row * TILE) });
	for (let isLeft of [true, false]) {
		for (let row = SIDE_TOWERS.left[0] - WALL.lift; row < SOUTH; row++) {
			for (let [tile, column] of sideTiles(isLeft, row)) put(tile, column, row);
			if (isRock(isLeft ? 0 : LAST.column, row)) continue;
			if (isLeft) put("wall-shade", 2, row);
			else put("wall-shade-e", LAST.column - 2, row);
		}
	}
	for (let column = 0; column <= LAST.column; column++) {
		if (column > 1 && column < LAST.column - 1) put("wall-behind", column, SOUTH - 1);
		for (let y = 0; y < WALL.rows; y++) {
			put(`wall-bottom-${column % WALL.repeat}-${y}`, column, SOUTH + y);
		}
	}
	let from = Math.floor(GATE.column - GATEHOUSE.columns / 2);
	for (let column = from; column < from + GATEHOUSE.columns + 1; column++) {
		put("passage-shade", column, SOUTH - 2.1);
	}
	for (let row of [3.6, 3, 2.5, 2]) {
		for (let x = 0; x < GATE.columns; x++) {
			put("passage-shade", GATE.column - GATE.columns / 2 + x, SOUTH - row);
			if (row < 3) put("passage-shade", GATE.column - GATE.columns / 2 + x, SOUTH - row + 0.6);
		}
	}
	for (let column = 3; column < LAST.column - 3; column += random.int(2, 6)) {
		if (Math.abs(column + 1 - GATE.column) < 5) continue;
		let climber = `wall-climber-${random.int(0, WALL_VARIANTS.climber - 1)}`;
		for (let y of [0, 1]) {
			for (let x of [0, 1]) put(`${climber}-${x}-${y}`, column + x, SOUTH + WALL.rows - 2 + y);
		}
	}
	for (let column = 5; column < LAST.column - 4; column += random.int(7, 13)) {
		if (Math.abs(column - GATE.column) < 7 || column % WALL.repeat === 2) continue;
		let ivy = `wall-ivy-${random.int(0, WALL_VARIANTS.ivy - 1)}`;
		for (let y = 0; y < 3; y++) put(`${ivy}-0-${y}`, column, SOUTH + 1.6 + y);
	}
	return tiles;
}

/** A tower on a side wall, whose top goes on in front of its foot. */
function laySideTower(isLeft: boolean, row: number): Stand {
	let middle = isLeft ? 1 : LAST.column;
	let stack = new Stack(row);
	stack.piece("tower", middle - TOWER.columns / 2, row - TOWER.rows + 1, TOWER.columns, TOWER.rows);
	for (let y = row - WALL.lift + 1; y <= row; y++) {
		for (let [tile, column] of sideTiles(isLeft, y)) stack.put(tile, column, y);
	}
	return stack.stand();
}

/** What stands over the wall: its towers, the house over the gate and the torches. */
function layRampart(): Stand[] {
	let foot = SOUTH + WALL.rows - 1;
	let towerAt = (middle: number) =>
		new Stack(foot).piece(
			"tower",
			middle - TOWER.columns / 2,
			foot - TOWER.rows + 1,
			TOWER.columns,
			TOWER.rows,
		);
	let torchAt = (column: number, row: number) => new Stack(foot).put("wall-torch", column, row);
	let gatehouse = new Stack(foot).piece(
		"gatehouse",
		GATE.column - GATEHOUSE.columns / 2,
		foot - GATEHOUSE.rows + 1,
		GATEHOUSE.columns,
		GATEHOUSE.rows,
	);
	for (let side of [-2.45, 1.45]) gatehouse.put("wall-torch", GATE.column + side, foot - 1.8);
	let far = LAST.column + 1;
	return [
		...[8, 20, 40, 52].map((column) => torchAt(column, foot - 1.4)),
		gatehouse,
		...[1, GATE.column - 3.9, GATE.column + 3.9, far - 1].map(towerAt),
	]
		.map((stack) => stack.stand())
		.concat(
			SIDE_TOWERS.left.map((row) => laySideTower(true, row)),
			SIDE_TOWERS.right.map((row) => laySideTower(false, row)),
		);
}

/** How many tiles wide and high the drawing of each prop is; it stands on the middle of its base. */
const PROP_SIZES: Readonly<Record<Prop["kind"], readonly [columns: number, rows: number]>> = {
	"apple-tree": [3, 3],
	hay: [1, 1],
	trough: [2, 1],
	clothesline: [3, 2],
	well: [2, 3],
	lamp: [1, 3],
	bench: [2, 1],
	crate: [1, 2],
	barrel: [1, 2],
	stall: [3, 3],
	sign: [1, 2],
	"notice-board": [2, 2],
	scarecrow: [2, 3],
	brazier: [1, 3],
	column: [1, 3],
	statue: [2, 3],
	"feast-pole": [1, 3],
	"feast-table": [3, 2],
};

/** Something in the streets. Of the columns in line in front of the dungeon, only the first one is whole. */
function layProp({ column, kind, row }: Prop, props: ReadonlyArray<Prop>): Stand {
	let [columns, rows] = PROP_SIZES[kind];
	let left = column + (PROP_COLUMNS[kind] - columns) / 2;
	let isBroken = props.some((one) => one.kind === kind && one.column === column && one.row < row);
	let name = kind === "column" ? `column-${isBroken ? 1 : 0}` : kind;
	return new Stack(row).piece(name, left, row - rows + 1, columns, rows).stand();
}

/** A tree, by the tile its trunk takes. */
function layTree(column: number, row: number, random: SeededRandom): Stand {
	let kind = random.bool(0.3) ? "pine" : `oak-${random.int(0, 1)}`;
	return new Stack(row).piece(kind, column - 1, row - 2, 3, 3).stand();
}

/** A stretch of fence, which joins the ones around it. */
function layFence(map: Ground, column: number, row: number): Stand {
	let goesOn = (x: number, y: number) => map[row + y]?.[column + x] === "=";
	let mask = [goesOn(-1, 0), goesOn(1, 0), goesOn(0, -1), goesOn(0, 1)].reduce(
		(sum, isOn, index) => sum + (isOn ? 2 ** index : 0),
		0,
	);
	return new Stack(row).put(`fence-${mask}`, column, row).stand();
}

/** Whether a place looks the same with this map as with the first one. */
function isUntouched(map: Ground, column: number, row: number): boolean {
	if (map === TOWN_GROUND) return true;
	let around = (rows: Ground) =>
		[-1, 0, 1].map((y) => rows[row + y]?.slice(Math.max(0, column - 1), column + 2)).join();
	return around(map) === around(TOWN_GROUND);
}

/** The town before anything in it has changed. */
const PLAIN_LOOK: Omit<TownLook, "home"> = {
	inn: "closed",
	feast: null,
	whole: [],
	places: [],
	isRanch: false,
};

/**
 * Lays out the whole town with one of the homes, always the same one for a playthrough. What is away
 * from the home keeps its grass and its trees when the character moves to a better one.
 */
export function layTown(
	seed: number,
	stage: HomeStage = "room",
	{ feast, inn, isRanch, places, whole }: Omit<TownLook, "home"> = PLAIN_LOOK,
): TownLayout {
	let { buildings, ground: map, lot, props } = townMap(stage, feast !== null, isRanch);
	let random = createRandom(seed).derive("town");
	let garden = random.derive(`plot-${stage}`);
	let field = random.derive("ranch");
	let braziers = props.filter(({ kind }) => kind === "brazier");
	let layout: TownLayout = {
		ground: [],
		stands: [...props.map((prop) => layProp(prop, props)), ...layYard(lot), ...layRampart()],
		water: [],
		chimneys: [],
		flames: braziers.map(({ column, row }) => ({ x: column * TILE, y: (row - 1.42) * TILE })),
	};
	for (let row = 0; row <= LAST.row; row++) {
		for (let column = 0; column <= LAST.column; column++) {
			let at = { x: column * TILE, y: row * TILE };
			let tiles = groundTiles(TOWN_GROUND, column, row, random);
			if (!isUntouched(map, column, row)) {
				let isField = isRanch && isInField(at);
				tiles = groundTiles(map, column, row, isField ? field : garden);
			}
			for (let tile of tiles) layout.ground.push({ tile, ...at });
			if (isOpenWater(map, column, row)) layout.water.push(at);
			if (map[row]![column] === "=") layout.stands.push(layFence(map, column, row));
			if (TOWN_GROUND[row]![column] !== "T") continue;
			let tree = layTree(column, row, random);
			if (map[row]![column] === "T") layout.stands.push(tree);
		}
	}
	layout.ground.push(...layMountain(map, random), ...layWallAround(random.derive("wall")));
	for (let building of buildings) {
		let built = layBuilding(building, stage, inn);
		if (built === null) continue;
		layout.stands.push(built.stand);
		layout.chimneys.push(...built.chimneys);
		for (let row = building.row; row < building.row + building.rows; row++) {
			let x = (building.column + building.columns) * TILE;
			layout.ground.push({ tile: "shade-e", x, y: row * TILE });
		}
	}
	if (feast !== null) layout.stands.push(...layFeast(feast));
	for (let place of places) layout.stands.push(layPlace(place));
	if (isRanch) layout.stands.push(layRanchGate());
	layout.stands.push(...layKeepsakes(whole, props));
	layout.stands.sort((a, b) => a.foot - b.foot);
	return layout;
}
