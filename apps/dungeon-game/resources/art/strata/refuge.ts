/**
 * The places of the dungeon where nobody fights, in the stone of any stratum: what stands in a safe zone,
 * and the floor cities, a cavern as wide as the rules say with streets between its buildings.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Fixture, Vector } from "~/app/services/game/types";
import type { SafeZone } from "~/app/services/game/world/places";
import type { CityBuilding } from "~/app/services/game/world/types";

import { ROOM, TILE as UNITS } from "~/app/services/game/floor";

import type { Placement } from "../layout";
import type { Grid, Palette } from "../sprite";
import type { TileSet } from "../tiles";
import type { Front, Stand, Style } from "../town/build";
import type { LitTile, TownLight } from "../town/lights";

import { HIRING_BOARD } from "../interior/board";
import { INTERIOR_TILES } from "../interior/tiles";
import { layRoom } from "../layout";
import { grain, Sketch, TILE } from "../sketch";
import { layDoor, layWall, Stack } from "../town/build";
import { lightsOf, litOver } from "../town/lights";
import { TOWN_PALETTE } from "../town/palette";
import { SERVICE_TILES } from "../town/services";
import { TOWN_TILES } from "../town/tiles";

import type { Kit } from "./kit";
import type { Stratum } from "./stratum";

import { joinKits, mixPaint } from "./kit";
import { TERRACE_TILES, TERRACES } from "./terrace";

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
	/^(lit-)?(wall-(timber|stone|white|torch)|gable|lip|back|roof|brace|window|dormer|door|portal|chimney|banner|sign|awning|forge|cobbles|lamp|crate|barrel|bench|stall|notice-board|brazier|flame|anvil|sack|pinned|hiring-board|tent|bedroll|shade-e|counter-guild|tray|scale|column-0|hearth|blades|ledger|mat-red|mat-green|lantern-lit)(-|$)/;

/** The size of the drawing on the ground of a square, in tiles. */
const MOSAIC = { columns: 10, rows: 8 } as const;

/** How far from the middle a star of eight points reaches at an angle, as a share of the drawing, with its two halves apart. */
function starAt(angle: number, tip: number, turned: number): { reach: number; isLit: boolean } {
	let quarter = Math.PI / 2;
	let away = (angle + turned + Math.PI * 2 + quarter / 2) % quarter;
	let off = away - quarter / 2;
	let [half, waist] = [quarter / 2, 0.2];
	let [near, far] = [Math.sin(Math.abs(off)), Math.sin(half - Math.abs(off))];
	return { reach: (tip * waist * Math.sin(half)) / (tip * near + waist * far), isLit: off < 0 };
}

/** The drawing on the ground around the statue of a city: rings of stone and bronze around a star of eight points. */
function drawMosaic(): Sketch {
	let [width, height] = [MOSAIC.columns * TILE, MOSAIC.rows * TILE];
	return new Sketch(height, width).each((x, y) => {
		let [across, down] = [(x + 0.5) / (width / 2) - 1, (y + 0.5) / (height / 2) - 1];
		let far = Math.hypot(across, down) * 1.02;
		let angle = Math.atan2(down, across);
		let isWorn = grain(x >> 1, y >> 1, 233) < 0.12;
		if (far > 1) return null;
		if (far > 0.975 || (far > 0.875 && far <= 0.89)) return "o";
		let turn = (angle / Math.PI + 1) / 2;
		if (far > 0.89 && (turn * 48) % 1 < 0.06) return "o";
		if (far > 0.89) return isWorn ? "m" : "l";
		if (far > 0.845) return isWorn ? "h" : "w";
		if (far > 0.83 || (far > 0.63 && far <= 0.645)) return "o";
		if (far > 0.645) {
			if ((turn * 32) % 1 < 0.05) return "o";
			let isDark = Math.floor(turn * 32) % 2 === 0;
			return isDark === isWorn ? "m" : "n";
		}
		let long = starAt(angle, 0.61, 0);
		if (far < long.reach) return long.isLit ? "k" : "m";
		let short = starAt(angle, 0.5, Math.PI / 4);
		if (far < short.reach) return short.isLit ? "h" : "w";
		return isWorn ? "o" : "n";
	});
}

/** The town's tiles that the places below use, with what is on the ground of their streets. */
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
	...drawMosaic().cut("mosaic"),
	...TERRACE_TILES,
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

/** The counter of the bank with what is on it, by the spot it is used from, and its sign when a wall is behind it. */
function layCounter({ x, y }: Vector): { counter: Stand; sign: Placement[] } {
	let desk = new Stack(rowOf({ x, y }) - 1);
	let middle = x / UNITS;
	desk
		.piece("counter-guild", middle - 1, desk.row - 1, 1, 2)
		.piece("counter-guild", middle, desk.row - 1, 1, 2)
		.put("scale", middle - 0.95, desk.row - 1.15)
		.put("ledger", middle + 0.05, desk.row - 1.05);
	let isByWall = desk.row === FAR_ROW;
	let sign = isByWall ? new Stack(0).put("sign-bank", middle - 0.5, 0.75).stand().tiles : [];
	return { counter: desk.stand(), sign };
}

/** The row of whatever is right under the far wall of a refuge. */
const FAR_ROW = 4;

/** The columns of the torches of a refuge, away from the hearth when it is by the stairs. */
const TORCHES = { byStairs: [1.4, 11.1, 18], byPassage: [1.4, 4.2, 18] } as const;

/**
 * Lays out a safe zone as people settled in it: the counter of the bank, the forge under the far wall with its tools,
 * the two stalls, the tent and the fire, each where the plan of its stratum has it.
 */
export function laySafeZone({ fire, props, spots }: SafeZone, hasFire = true): RefugeLayout {
	let { banker, carrier, merchant, repairer, shelter } = spots;
	let { counter, sign } = layCounter(banker);
	let hearth = Math.floor(repairer.x / UNITS) - 2;
	let tent = new Stack(rowOf(shelter));
	let torches = hearth < ROOM.columns / 2 ? TORCHES.byStairs : TORCHES.byPassage;
	let flat = new Stack(0)
		.piece("blades", hearth + 2.6, 0.95, 2, 2)
		.piece("mat-red", startOf(carrier), rowOf(carrier) + 0.7, 3, 1)
		.piece("mat-green", startOf(merchant), rowOf(merchant) + 0.7, 3, 1)
		.stand();
	let layout = light(
		[...flat.tiles, ...sign],
		[],
		[
			...lightWalls(torches, [4.3, 8.6], ROOM.columns - 1),
			counter,
			new Stack(3).piece("hearth", hearth, 0, 3, 4).stand(),
			new Stack(4).piece("anvil", hearth + 2, 3, 2, 2).stand(),
			...props.map(({ column, piece, row, rows }) =>
				new Stack(row).piece(piece, column, row - rows + 1, 1, rows).stand(),
			),
			layStall("stall", merchant),
			layStall("stall-travel", carrier),
			tent.piece("tent", startOf(shelter), tent.row - 2, 3, 3).stand(),
		],
	);
	if (!hasFire) return layout;
	let blaze: TownLight = { kind: "brazier", turn: null, x: fire.x, y: fire.y - 8 };
	return { ...layout, lights: [...layout.lights, blaze], fires: [fire] };
}

/** The columns of each screen of a hall with a torch over them, two of them beside its door, and the rows with a lantern. */
const HALL_LIGHTS = { torches: [2, 8, 11, 17], lanterns: [5.3, 11.3, 17.3] } as const;

/** Lights the walls of a hall, so a crowd is seen coming from the far end. */
export function layHall(columns: number): RefugeLayout {
	let torches = Array.from({ length: columns / ROOM.columns }, (_, screen) =>
		HALL_LIGHTS.torches.map((column) => column + screen * ROOM.columns),
	);
	return light([], [], lightWalls(torches.flat(), HALL_LIGHTS.lanterns, columns - 1));
}

/** The columns of a sanctuary with a torch over them, clear of its door, and the rows with a lantern. */
const SANCTUARY_LIGHTS = { torches: [4, 15], lanterns: [4.3, 9.3] } as const;

/** Lights the walls of a sanctuary, so its circle and whoever stands in it are seen from the door. */
export function laySanctuary(): RefugeLayout {
	let { lanterns, torches } = SANCTUARY_LIGHTS;
	return light([], [], lightWalls([...torches], [...lanterns], ROOM.columns - 1));
}

/** How each building of a floor city looks. */
const STYLES: Readonly<Record<CityBuilding["id"], Pick<Style, "height" | "upper" | "wall">>> = {
	inn: { wall: "stone", upper: "timber", height: 2 },
	store: { wall: "timber", height: 2 },
	forge: { wall: "stone", height: 2 },
	bank: { wall: "white", height: 2 },
	guild: { wall: "stone", height: 3 },
};

/** Puts what tells a building of the city from the rest. The door is in the middle of its front. */
function decorate(stack: Stack, { column, columns, id }: CityBuilding, foot: number): void {
	let door = column + columns / 2 - 0.5;
	let windows = (style: string, ...places: number[]) => {
		for (let place of places) stack.put(`window-${style}`, column + place, foot - 0.8);
	};
	switch (id) {
		case "guild":
			stack.piece("portal", door - 1, foot - 2, 3, 3);
			for (let place of [2.45, columns - 3.45]) {
				stack.piece("banner", column + place, foot - 1.9, 1, 2);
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
			return;
		case "bank":
			windows("plain", 4);
			for (let place of [0, columns - 1]) {
				stack.piece("column-0", column + place, foot - 2, 1, 3);
			}
			stack.put("sign-bank", door - 1.05, foot - 1);
	}
}

/** Puts a building of the city together. */
function layCityBuilding(building: CityBuilding): Stand {
	let { column, columns, id, row, rows } = building;
	let style = STYLES[id];
	let foot = row + rows - 1;
	let stack = new Stack(foot);
	let front: Front = { column, columns, foot, height: style.height };
	let terrace = TERRACES[id];
	layWall(stack, front, style, true);
	stack.piece(`terrace-${id}`, column, row, terrace.columns, terrace.rows);
	if (id !== "guild") layDoor(stack, { door: column + columns / 2 - 0.5 }, foot, style.wall);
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
	/** The middle of the drawing on the ground of its square. */
	square: Vector;
	/** The boards against the Guild, by the middle of their feet. */
	boards: ReadonlyArray<Pick<Fixture, "kind" | "x" | "y">>;
	/** The tile of each lamp in the streets. */
	lamps: ReadonlyArray<{ column: number; row: number }>;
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

/** The streets: a square in the middle, and a way from it to every stop that goes around the buildings. */
function findStreets({ square, stops, tiles }: CityPlan): (column: number, row: number) => boolean {
	let [columns, rows] = [tiles[0]!.length, tiles.length];
	let middle = { column: square.x / UNITS, row: square.y / UNITS };
	let paved = new Set<string>();
	let pave = (column: number, row: number) => {
		if (tiles[row]?.[column] === ".") paved.add(`${column},${row}`);
	};
	let isBuilt = (from: number, row: number) =>
		tiles[row]!.slice(Math.min(from, middle.column), Math.max(from, middle.column)).includes("x");
	for (let row = 0; row < rows; row++) {
		for (let column = 0; column < columns; column++) {
			let [across, down] = [column + 0.5 - middle.column, row + 0.5 - middle.row];
			if ((across / 6.6) ** 4 + (down / 4.5) ** 4 < 1) pave(column, row);
		}
	}
	for (let stop of stops) {
		let from = Math.floor(stop.x / UNITS - 0.5);
		let step = Math.sign(middle.column - from) || 1;
		let start = Math.floor(stop.y / UNITS);
		let line = start;
		while (isBuilt(from, line) || isBuilt(from, line + 1)) line++;
		for (let row = start; row < line; row++) {
			for (let column of [from, from + 1]) pave(column, row);
		}
		for (let column = from; column !== middle.column + step; column += step) {
			for (let row of [line, line + 1]) pave(column, row);
		}
		for (let row = Math.min(line, middle.row); row <= Math.max(line, middle.row); row++) {
			for (let column of [middle.column - 1, middle.column]) pave(column, row);
		}
	}
	return (column, row) => paved.has(`${column},${row}`);
}

/** Lays out a floor city: the cavern, its streets, its square and its buildings. */
export function layCity(plan: CityPlan, seed: number): RefugeLayout {
	let { boards, buildings, lamps, square, tiles } = plan;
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
	for (let row = 0; row < MOSAIC.rows; row++) {
		for (let column = 0; column < MOSAIC.columns; column++) {
			let tile = `mosaic-${column}-${row}`;
			if (REFUGE_TILES[tile] === undefined) continue;
			let x = square.x + (column - MOSAIC.columns / 2) * UNITS;
			ground.push({ tile, x, y: square.y + (row - MOSAIC.rows / 2) * UNITS });
		}
	}
	let stands = [
		...lightWalls([1.2, 5, 9, 22, 24, 29.8], [5, 9, 13, 17], columns - 1),
		...buildings.map(layCityBuilding),
		...boards.map(({ kind, x, y }) => {
			let row = y / UNITS - 1;
			let name = kind === "notice-board" ? `${HIRING_BOARD}-0` : "notice-board";
			return new Stack(row).piece(name, x / UNITS - 1, row - 0.75, 2, 2).stand();
		}),
		...lamps.map(({ column, row }) => new Stack(row).piece("lamp", column, row - 2, 1, 3).stand()),
	];
	return light(ground, veins, stands);
}

/** The size of a piece of a safe zone or a city in tiles of 32 pixels, for the rules to give it ground. */
export const REFUGE_SIZES = {
	stall: { columns: 3, rows: 3, base: 1 },
	forge: { columns: 4, rows: 2, base: 1 },
	tent: { columns: 3, rows: 3, base: 1 },
	lamp: { columns: 1, rows: 3, base: 1 },
} as const;
