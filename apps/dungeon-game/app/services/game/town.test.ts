/**
 * The town walked with the game's buttons: a map with no corner out of reach, doors that open or
 * stay closed, people who talk and step aside, and the way from the bed to the dungeon and back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { readyProgress } from "../../test/game";

import type { BuildingId, Controls, GameEvent, Person, Vector } from "./types";

import { DAY, FIXED_STEP, PEOPLE, WOUNDS } from "./balance";
import { CHURCH_DOOR } from "./church";
import { HOME_STAGES } from "./economy/state";
import { Game, NO_CONTROLS } from "./engine";
import { isSolid, STEPS, TILE } from "./floor";
import { DEFAULT_LOOK } from "./look";
import { standingOn, wayTo } from "./movement";
import { readSave, SAVE_VERSION } from "./save";
import { darknessAt } from "./time";
import {
	BUILDINGS,
	createTown,
	dummySpot,
	isInTheOpen,
	POSTS,
	PROP_COLUMNS,
	PROPS,
	ROOF_ROWS,
	TOWN_GROUND,
	townMap,
	yardCorner,
} from "./town";

/** Runs the game for some seconds with the same buttons held, and answers what happened. */
function hold(game: Game, controls: Partial<Controls>, seconds: number): GameEvent["kind"][] {
	for (let time = 0; time < seconds; time += FIXED_STEP) game.step({ ...NO_CONTROLS, ...controls });
	return game.takeEvents().map((event) => event.kind);
}

/** Presses the button that talks and uses things, and lets it go. */
function press(game: Game): GameEvent["kind"][] {
	return [...hold(game, { dodge: true }, 0.01), ...hold(game, {}, 0.01)];
}

/** Walks to a point, around whatever stands between, and answers how long it took. */
function walkTo(game: Game, to: Vector, near = 6): number {
	let steps = 0;
	while (Math.hypot(to.x - game.hero.x, to.y - game.hero.y) > near) {
		if (steps++ > 60 * 60) throw new Error(`never reached ${to.x}, ${to.y}`);
		game.step({ ...NO_CONTROLS, move: wayTo(game.room, game.hero, to) });
	}
	hold(game, {}, 0.02);
	return steps * FIXED_STEP;
}

/** The point in front of a building's door. */
function doorstep(game: Game, building: BuildingId): Vector {
	let door = game.room.fixtures.find((one) => one.building === building)!;
	return { x: door.x, y: door.y + 11 };
}

/** The point in front of the way down to the dungeon. */
function entrance(game: Game): Vector {
	let way = game.room.fixtures.find((one) => one.kind === "dungeon")!;
	return { x: way.x, y: way.y + 11 };
}

/** A playthrough that has just gone out to the street. */
function goOut(progress = readyProgress()): Game {
	let game = new Game(3, progress);
	walkTo(game, { x: 160, y: 150 });
	press(game);
	expect(game.place).toBe("town");
	return game;
}

/** Leaves only one person in the streets, standing still at a point. */
function alone(game: Game, at: Vector): Person {
	let person = game.people[0]!;
	Object.assign(person, { ...at, post: at, goal: null, pause: 999 });
	game.people = [person];
	return person;
}

describe.each(HOME_STAGES)("the map with the %s", (stage) => {
	let { buildings, ground, lot, props } = townMap(stage);
	let room = createTown(stage);

	/** The solid ground of everything that stands, by the name of what takes it. */
	function bases(): { name: string; x: number; y: number }[] {
		let corner = yardCorner(lot);
		let boxes = [
			...buildings.map((one) => ({ ...one, name: one.id as string })),
			...props.map((prop) => ({
				...prop,
				name: prop.kind as string,
				columns: PROP_COLUMNS[prop.kind],
				rows: 1,
			})),
			...(lot.yard === null ? [] : [{ ...lot.yard, ...corner, name: "yard" }]),
		];
		return boxes.flatMap(({ column, columns, name, row, rows }) =>
			Array.from({ length: columns * rows }, (_, index) => ({
				name,
				x: column + (index % columns),
				y: row + Math.floor(index / columns),
			})),
		);
	}

	test("puts nothing on top of anything else", () => {
		let taken = new Map<string, string>();
		for (let { name, x, y } of bases()) {
			expect(taken.get(`${x},${y}`), `${name} at ${x},${y}`).toBeUndefined();
			taken.set(`${x},${y}`, name);
			if (name !== "dungeon") expect(",:._f%", `${name} at ${x},${y}`).toContain(ground[y]![x]);
		}
	});

	test("has no free ground out of reach, and leaves its size as it was", () => {
		let reached = new Set(["30,20"]);
		for (let place of reached) {
			let [x, y] = place.split(",").map(Number) as [number, number];
			for (let step of Object.values(STEPS)) {
				let isFree = room.tiles[y + step.y]?.[x + step.x] === ".";
				if (isFree) reached.add(`${x + step.x},${y + step.y}`);
			}
		}
		let free = room.tiles.flatMap((row, y) =>
			Array.from(row).flatMap((tile, x) => (tile === "." ? [`${x},${y}`] : [])),
		);
		expect(free.filter((place) => !reached.has(place))).toEqual([]);
		expect(ground.map((row) => row.length)).toEqual(TOWN_GROUND.map((row) => row.length));
	});

	test("brings a path to the foot of every door, and hides nothing behind a roof", () => {
		for (let { door, id, row, rows } of buildings) {
			for (let y of [row + rows, row + rows + 1]) {
				expect(ground[y]!.slice(door - 1, door + 2), `${id}, row ${y}`).toMatch(/^[:._]{3}$/);
			}
		}
		let isHidden = (x: number, y: number) =>
			buildings.some(
				({ column, columns, row }) =>
					x >= column && x < column + columns && y >= row - ROOF_ROWS && y < row,
			);
		for (let { column, kind, row } of props) expect(isHidden(column, row), kind).toBe(false);
		for (let { column, row } of Object.values(POSTS)) {
			expect(isInTheOpen(room, standingOn(column, row)), `${column},${row}`).toBe(true);
		}
	});

	test("leaves free ground beside the dummy of the yard", () => {
		let dummy = dummySpot(stage);
		expect(dummy === null).toBe(lot.yard === null);
		if (dummy === null) return;
		let [x, y] = [Math.floor(dummy.x / TILE), Math.floor(dummy.y / TILE) - 1];
		expect(room.tiles[y]![x]).toBe("x");
		let around = Object.values(STEPS).map((step) => room.tiles[y + step.y]![x + step.x]);
		expect(around).toContain(".");
	});
});

describe("the map", () => {
	let room = createTown();

	/** The free ground the character can get to from the main square, as `column,row`. */
	function reachable(): Set<string> {
		let reached = new Set(["30,20"]);
		for (let place of reached) {
			let [x, y] = place.split(",").map(Number) as [number, number];
			for (let step of Object.values(STEPS)) {
				if (room.tiles[y + step.y]?.[x + step.x] === ".")
					reached.add(`${x + step.x},${y + step.y}`);
			}
		}
		return reached;
	}

	test("fills the map from the mountain to the wall, with its gate closed", () => {
		expect(TOWN_GROUND).toHaveLength(44);
		expect(new Set(TOWN_GROUND.map((row) => row.length))).toEqual(new Set([62]));
		expect(TOWN_GROUND.join("")).toMatch(/^[,:._f%~^#GT=-]+$/);
		expect(TOWN_GROUND[0]).toMatch(/^\^+$/);
		for (let row of TOWN_GROUND.slice(39, 41)) expect(row).toMatch(/^#{30}GGG#{29}$/);
		for (let row of TOWN_GROUND.slice(41)) expect(row).toMatch(/^#+$/);
		for (let row of TOWN_GROUND) expect(row).toMatch(/^(##|\^\^).*(##|\^\^)$/);
		for (let place of reachable()) {
			let [x, y] = place.split(",").map(Number) as [number, number];
			expect(x > 1 && x < 60 && y > 0 && y < 39, `${place} is inside`).toBe(true);
		}
	});

	test("stops the character in front of the gatehouse, on every side of the street", () => {
		let game = goOut();
		game.people = [];
		for (let column of [26, 28, 29, 30, 31, 32, 33, 34, 35, 36]) {
			Object.assign(game.hero, standingOn(column, 36), { action: { kind: "free" }, stamina: 100 });
			hold(game, { move: { x: 0, y: 1 }, dodge: true }, 2);
			let isGate = column >= 28 && column <= 35;
			let row = Math.floor((game.hero.y - 3) / TILE);
			expect(row, `down column ${column}`).toBe(isGate ? 37 : 38);
		}
	});

	test("keeps what stands clear of the wall's towers, at the gate and along both sides", () => {
		let trees = TOWN_GROUND.flatMap((row, y) =>
			row.split("").flatMap((ground, x) => (ground === "T" ? [{ column: x, row: y }] : [])),
		);
		let isBehindTower = ({ column, row }: { column: number; row: number }) =>
			(row >= 34 && ((column >= 26 && column <= 29) || (column >= 34 && column <= 37))) ||
			(column === 2 && row >= 8 && row <= 21) ||
			(column === 59 && ((row >= 8 && row <= 11) || (row >= 16 && row <= 21)));

		expect([...trees, ...PROPS, ...Object.values(POSTS)].filter(isBehindTower)).toEqual([]);
	});

	test("opens the dungeon in the mountain, with nothing behind it and a clear view of its arch", () => {
		let { column, columns, door, row, rows } = BUILDINGS.find(({ id }) => id === "dungeon")!;
		for (let x = column - 1; x <= column + columns; x++) {
			for (let y = 0; y < row; y++) expect(TOWN_GROUND[y]![x], `${x},${y}`).toBe("^");
		}
		expect(TOWN_GROUND[row + rows - 1]![column - 1]).toBe("^");
		expect(TOWN_GROUND[row + rows - 1]![column + columns]).toBe("^");
		for (let y = row + rows; y < 22; y++) {
			for (let x = door - 2; x <= door + 2; x++) {
				expect("_-.", `${x},${y} is paved`).toContain(TOWN_GROUND[y]![x]);
				expect(room.tiles[y]![x], `${x},${y} is clear`).toBe(".");
			}
		}
	});

	test("puts nothing on top of anything else", () => {
		let taken = new Set<string>();
		let bases = [
			...BUILDINGS,
			...PROPS.map((prop) => ({ ...prop, id: null, columns: PROP_COLUMNS[prop.kind], rows: 1 })),
		];
		for (let { column, columns, id, row, rows } of bases) {
			let isDungeon = id === "dungeon";
			for (let y = row; y < row + rows; y++) {
				for (let x = column; x < column + columns; x++) {
					expect(taken.has(`${x},${y}`), `${x},${y} is free`).toBe(false);
					let ground = isDungeon ? "^" : ",:._f%";
					expect(ground, `${x},${y} is ground`).toContain(TOWN_GROUND[y]![x]);
					taken.add(`${x},${y}`);
				}
			}
		}
	});

	test("hides no door, prop or person behind a roof", () => {
		let isHidden = (x: number, y: number) =>
			BUILDINGS.some(
				({ column, columns, row }) =>
					x >= column && x < column + columns && y >= row - ROOF_ROWS && y < row,
			);
		for (let { door, id, row, rows } of BUILDINGS)
			expect(isHidden(door, row + rows), id).toBe(false);
		for (let { column, kind, row } of PROPS) expect(isHidden(column, row), kind).toBe(false);
		for (let { column, row } of Object.values(POSTS)) {
			expect(isInTheOpen(room, standingOn(column, row)), `${column},${row}`).toBe(true);
		}
	});

	test("draws well: paths two tiles wide, no door in a corner or under a tree", () => {
		let isPath = (x: number, y: number) => ":._-".includes(TOWN_GROUND[y]?.[x] ?? "#");
		for (let [y, row] of TOWN_GROUND.entries()) {
			for (let [x, ground] of row.split("").entries()) {
				if (!isPath(x, y)) continue;
				let isWide = [x - 1, x].some((left) =>
					[y - 1, y].some((top) =>
						[left, left + 1].every((a) => [top, top + 1].every((b) => isPath(a, b))),
					),
				);
				expect(isWide, `${ground} at ${x},${y}`).toBe(true);
			}
		}
		for (let { column, columns, door, id, row, rows } of BUILDINGS) {
			expect(columns, id).toBeGreaterThanOrEqual(4);
			expect(rows, id).toBeGreaterThanOrEqual(id === "dungeon" ? 2 : 3);
			expect(door, id).toBeGreaterThan(column);
			expect(door, id).toBeLessThan(column + columns - 1);
			for (let below = 0; below < 3; below++) {
				expect(TOWN_GROUND[row + rows + below]!.slice(door - 1, door + 2), id).not.toContain("T");
			}
		}
	});

	test("has no free ground out of reach", () => {
		let reached = reachable();
		let left = room.tiles.flatMap((row, y) =>
			row.split("").flatMap((tile, x) => (tile === "." ? [`${x},${y}`] : [])),
		);

		expect(left.filter((place) => !reached.has(place))).toEqual([]);
	});

	test("stops the character at its edges from every reachable tile", () => {
		let game = goOut();
		game.people = [];
		game.room.fixtures = [];
		let reached = reachable();
		for (let place of reached) {
			let [x, y] = place.split(",").map(Number) as [number, number];
			for (let move of Object.values(STEPS)) {
				if (reached.has(`${x + move.x},${y + move.y}`)) continue;
				Object.assign(game.hero, standingOn(x, y), { action: { kind: "free" }, stamina: 100 });
				hold(game, { move, dodge: true }, 0.4);
				let at = `${Math.floor(game.hero.x / TILE)},${Math.floor((game.hero.y - 3) / TILE)}`;
				if (!reached.has(at)) throw new Error(`the character left ${place} for ${at}`);
			}
		}
	});

	test("joins every path, and leads each one somewhere", () => {
		let blocked = new Set(
			[
				...BUILDINGS,
				...PROPS.map((prop) => ({ ...prop, columns: PROP_COLUMNS[prop.kind], rows: 1 })),
			].flatMap(({ column, columns, row, rows }) =>
				Array.from({ length: columns * rows }, (_, i) => {
					return `${column + (i % columns)},${row + Math.floor(i / columns)}`;
				}),
			),
		);
		let reached = reachable();
		let paths = TOWN_GROUND.flatMap((row, y) =>
			row.split("").flatMap((ground, x) => (":._-".includes(ground) ? [{ x, y }] : [])),
		).filter(({ x, y }) => !blocked.has(`${x},${y}`) && reached.has(`${x},${y}`));
		/** The groups of path tiles that touch each other. */
		let partsOf = (tiles: Vector[]) => {
			let left = new Map(tiles.map((tile) => [`${tile.x},${tile.y}`, tile]));
			let parts: Vector[][] = [];
			for (let tile of left.values()) {
				let part = [tile];
				left.delete(`${tile.x},${tile.y}`);
				for (let one of part) {
					for (let step of Object.values(STEPS)) {
						let next = left.get(`${one.x + step.x},${one.y + step.y}`);
						if (next === undefined) continue;
						left.delete(`${next.x},${next.y}`);
						part.push(next);
					}
				}
				parts.push(part);
			}
			return parts;
		};
		expect(partsOf(paths)).toHaveLength(1);

		let ends = [
			...BUILDINGS.map(({ door, row, rows }) => ({ x: door, y: row + rows })),
			{ x: 31, y: 37 },
		];
		let isNear = (one: Vector, other: Vector) =>
			Math.max(Math.abs(one.x - other.x), Math.abs(one.y - other.y)) <= 1;
		for (let cut of paths) {
			if (ends.some((end) => isNear(end, cut))) continue;
			for (let part of partsOf(paths.filter((tile) => !isNear(tile, cut)))) {
				let leads = ends.some((end) => part.some(({ x, y }) => x === end.x && y === end.y));
				let where = `the path past ${cut.x},${cut.y}`;
				expect(leads || part.length <= 4, `${where} leads somewhere`).toBe(true);
			}
		}
	});

	test("brings a path to the foot of every door", () => {
		for (let { door, id, row, rows } of BUILDINGS) {
			let under = id === "dungeon" ? [] : [row + rows - 1];
			for (let y of [...under, row + rows, row + rows + 1]) {
				expect(TOWN_GROUND[y]!.slice(door - 1, door + 2), `${id}, row ${y}`).toMatch(/^[:._]{3}$/);
			}
		}
	});

	test("keeps the trees clear of the side walls, the fences and the fronts of the houses", () => {
		let isBuilt = (x: number, y: number) =>
			TOWN_GROUND[y]![x] === "=" ||
			BUILDINGS.some(
				({ column, columns, row, rows }) =>
					x >= column && x < column + columns && y >= row && y < row + rows,
			);
		for (let [y, row] of TOWN_GROUND.entries()) {
			for (let [x, ground] of row.split("").entries()) {
				if (ground !== "T") continue;
				expect(x > 3 && x < 58, `the tree at ${x},${y}`).toBe(true);
				for (let above = 0; above < 3; above++) {
					for (let side of [-1, 0, 1]) {
						expect(isBuilt(x + side, y - above), `the tree at ${x},${y}`).toBe(false);
					}
				}
			}
		}
	});

	test("spaces the orchard, with nothing under its trees and nobody posted behind them", () => {
		let orchard = PROPS.filter(({ kind }) => kind === "apple-tree");
		let isUnder = (tree: { column: number; row: number }, x: number, y: number) =>
			Math.abs(x - tree.column) <= 1 && y > tree.row - 3 && y <= tree.row;
		let others = PROPS.flatMap((prop) =>
			Array.from({ length: PROP_COLUMNS[prop.kind] }, (_, i) => ({ prop, x: prop.column + i })),
		);

		expect(orchard.length).toBeGreaterThanOrEqual(5);
		for (let tree of orchard) {
			for (let { prop, x } of others) {
				if (prop === tree) continue;
				expect(isUnder(tree, x, prop.row), `${prop.kind} under ${tree.column}`).toBe(false);
			}
			for (let { column, row } of Object.values(POSTS)) {
				expect(isUnder(tree, column, row), `${column},${row}`).toBe(false);
			}
			for (let y = tree.row - 2; y <= tree.row; y++) {
				expect(TOWN_GROUND[y]!.slice(tree.column - 1, tree.column + 2)).toMatch(/^[,f]{3}$/);
			}
		}
	});

	test("plants every fenced garden, and keeps the trees off the lamps and the rest", () => {
		expect(TOWN_GROUND.join("").match(/%/g)!.length).toBeGreaterThan(40);
		for (let { column, kind, row } of PROPS) {
			for (let x = column - 1; x <= column + PROP_COLUMNS[kind]; x++) {
				for (let y = row; y < row + 3; y++) {
					expect(TOWN_GROUND[y]?.[x], `${kind} at ${column},${row}`).not.toBe("T");
				}
			}
		}
	});

	test("lets the character walk to every door, every post and the entrance", () => {
		let game = goOut();
		for (let { id } of BUILDINGS) {
			if (id === "dungeon") continue;
			walkTo(game, doorstep(game, id));
			expect(game.hero.y).toBeGreaterThan(doorstep(game, id).y - 11);
		}
		for (let { column, row } of Object.values(POSTS)) walkTo(game, standingOn(column, row));
		walkTo(game, entrance(game));
	});

	test("keeps the first trip short: the dungeon is seconds away from the home", () => {
		let game = goOut();

		expect(walkTo(game, entrance(game))).toBeLessThan(8);
	});
});

/** The hour after some seconds of play in a place, from one hour. */
function clockAfter(game: Game, from: number, seconds: number): number {
	game.progress.time = from;
	hold(game, {}, seconds);
	return game.progress.time;
}

describe("the time of day", () => {
	test("starts at 8 and passes an hour a minute at home, in the town and in the dungeon", () => {
		let game = new Game(3, readyProgress());
		expect(game.progress).toMatchObject({ day: 1, time: 8 });
		hold(game, {}, 60);
		expect(game.progress.time).toBeCloseTo(9, 1);

		game = goOut();
		expect(clockAfter(game, 10, 30)).toBeCloseTo(10.5, 1);
		Object.assign(game.hero, entrance(game));
		hold(game, {}, 0.02);
		press(game);
		expect(game.place).toBe("floor");
		for (let room of game.rooms) room.foes = [];
		expect(clockAfter(game, 10, 30)).toBeCloseTo(10.5, 1);
		expect(DAY.minutes).toBe(24);
	});

	test("goes past midnight on the same day", () => {
		let game = goOut();
		expect(clockAfter(game, 23.9, 12)).toBeCloseTo(0.1, 1);

		expect(game.progress.day).toBe(1);
	});

	test("a new day begins by itself at 6 in the town, once, and rests nobody", () => {
		let bag = { floor: 2, room: 0, x: 100, y: 100, crystals: 10, count: 10, coins: 0, items: [] };
		let game = goOut({ ...readyProgress(), bags: [bag] });
		game.hero.wounds = 1;
		game.progress.belt.potions = 0;
		expect(clockAfter(game, 5.9, 5)).toBeLessThan(6);
		expect(game.progress.day).toBe(1);
		hold(game, {}, 5);

		expect(game.progress.day).toBe(2);
		expect(game.progress.bags[0]!.crystals).toBe(6);
		expect(game.hero).toMatchObject({ wounds: 1, potions: 0 });
		expect(game.place).toBe("town");
		hold(game, {}, 30);
		expect(game.progress.day).toBe(2);
	});

	test("a new day in the dungeon leaves the floor as it was, and fills the next with new foes", () => {
		let game = goOut();
		Object.assign(game.hero, entrance(game));
		hold(game, {}, 0.02);
		press(game);
		for (let room of game.rooms) room.foes = [];
		let before = game.rooms;
		clockAfter(game, 5.95, 6);

		expect(game).toMatchObject({ place: "floor", floor: 1, progress: { day: 2 } });
		expect(game.rooms).toBe(before);
		expect(game.rooms.every((room) => room.foes.length === 0)).toBe(true);
	});

	test.each([0.5, 5.9, 6.5, 8, 14, 23.9])("sleeping at %d wakes at 7, one day later", (hour) => {
		let game = new Game(3, readyProgress());
		game.hero.wounds = 2;
		game.progress.time = hour;
		game.step({ ...NO_CONTROLS, dodge: true });

		expect(game.takeEvents().map((event) => event.kind)).toContain("slept");
		expect(game.progress).toMatchObject({ day: 2, time: 7 });
		expect(game.hero.wounds).toBe(0);
	});

	test("a fall passes one day, even when the morning comes while the character lies there", () => {
		let game = goOut();
		Object.assign(game.hero, entrance(game));
		hold(game, {}, 0.02);
		press(game);
		game.progress.time = 5.999;
		for (let i = 0; i < WOUNDS; i++) {
			game.hero.safe = 0;
			game.strikeHero({ power: 99, direction: { x: 1, y: 0 } });
		}
		hold(game, {}, 2.3);

		expect(game).toMatchObject({ place: "interior", building: "church", progress: { day: 2 } });
		expect(game.progress.time).toBeCloseTo(7, 1);
	});

	test("is light by day and dark at night, smoothly through dusk and dawn", () => {
		expect([7, 12, 18].map(darknessAt)).toEqual([0, 0, 0]);
		expect([20, 23.9, 0, 5].map(darknessAt)).toEqual([1, 1, 1, 1]);
		expect(darknessAt(19)).toBeCloseTo(0.5);
		expect(darknessAt(6)).toBeCloseTo(0.5);
		for (let hour = 0; hour < 24; hour += 0.05) {
			let next = darknessAt((hour + 0.05) % 24);
			expect(Math.abs(next - darknessAt(hour))).toBeLessThan(0.05);
		}
	});
});

describe("doors", () => {
	test("the home's leads out to the street and back in", () => {
		let game = new Game(3, readyProgress());
		expect(game.room.fixtures.map((one) => one.kind)).toEqual([
			"bed",
			"statue",
			"chest",
			"bookcase",
			"showcase",
			"door",
		]);
		walkTo(game, { x: 160, y: 150 });
		expect(game.nearby()).toMatchObject({ kind: "door", building: "home" });
		expect(press(game)).toEqual(["door"]);
		expect(game).toMatchObject({ place: "town", floor: 0 });
		expect(game.nearby()).toMatchObject({ kind: "door", building: "home" });

		expect(press(game)).toEqual(["door"]);
		expect(game).toMatchObject({ place: "home", floor: 0, people: [], speech: null });
		expect(game.nearby()?.kind).toBe("door");
	});

	test.each(["guild", "smith", "shop", "church"] as const)("the one of %s opens", (id) => {
		let game = goOut();
		game.people = [];
		walkTo(game, doorstep(game, id));

		expect(press(game)).toEqual(["door"]);
		expect(game).toMatchObject({ place: "interior", building: id, weaponsAway: true });
	});

	test.each(["house-1", "inn", "workshop", "house-5"] as const)("the one of %s is closed", (id) => {
		let game = goOut();
		game.people = [];
		Object.assign(game.hero, doorstep(game, id));
		hold(game, {}, 0.02);

		expect(game.nearby()).toMatchObject({ building: id });
		game.step({ ...NO_CONTROLS, dodge: true });
		expect(game.takeEvents().map((event) => event.kind)).toEqual(["closed"]);
		expect(game.nearby()).toMatchObject({ building: id });
		expect(game.place).toBe("town");
	});
});

describe("walking into a door", () => {
	const DOWN = { x: 0, y: 1 };
	const UP = { x: 0, y: -1 };

	test("takes it once, from either side, and holding on never comes back", () => {
		let game = new Game(3, readyProgress());
		walkTo(game, { x: 152, y: 140 });
		expect(hold(game, { move: DOWN }, 0.5)).toContain("door");
		expect(game.place).toBe("town");

		Object.assign(game.hero, doorstep(game, "home"));
		game.people = [];
		hold(game, {}, 0.02);
		expect(hold(game, { move: UP }, 1).filter((kind) => kind === "door")).toHaveLength(1);
		expect(game.place).toBe("home");
	});

	test("goes into the ones that trade, back out, and down to the dungeon", () => {
		let game = goOut();
		game.people = [];
		walkTo(game, doorstep(game, "smith"));
		hold(game, { move: UP }, 0.3);
		expect(game).toMatchObject({ place: "interior", building: "smith" });
		hold(game, {}, 0.02);
		hold(game, { move: DOWN }, 0.4);
		expect(game.place).toBe("town");

		game.people = [];
		walkTo(game, entrance(game));
		hold(game, { move: UP }, 0.3);
		expect(game).toMatchObject({ place: "floor", floor: 1 });
	});

	test("a closed one stays quiet, and walking along a front goes past an open one", () => {
		let game = goOut();
		game.people = [];
		Object.assign(game.hero, doorstep(game, "house-1"));
		expect(hold(game, { move: UP }, 1)).not.toContain("closed");

		let door = doorstep(game, "smith");
		Object.assign(game.hero, { x: door.x - 24, y: door.y - 4 });
		hold(game, { move: { x: Math.SQRT1_2, y: -Math.SQRT1_2 } }, 0.8);
		expect(game.hero.x).toBeGreaterThan(door.x + 11);
		expect(game.place).toBe("town");
	});
});

test("a door is heard once the character is on its other side", () => {
	let game = new Game(3, readyProgress());
	walkTo(game, { x: 160, y: 150 });
	for (let place of ["town", "home"]) {
		game.step({ ...NO_CONTROLS, dodge: true });
		expect(game.takeEvents().map((event) => event.kind)).toEqual(["door"]);
		expect(game.place).toBe(place);
		game.step(NO_CONTROLS);
	}
});

describe("at home", () => {
	/** Every button that fights or uses the belt, held together. */
	const ARMED = { right: true, left: true, item: true } as const;

	test("the weapon, the shield and the belt stay away, and the character walks, runs and rolls", () => {
		let game = new Game(3, readyProgress());
		Object.assign(game.hero, { x: 170, y: 131, wounds: 1 });
		let events = [...hold(game, ARMED, 1.5), ...hold(game, {}, 0.5)];

		expect(game.weaponsAway).toBe(true);
		expect(events).toEqual([]);
		expect(game.hero).toMatchObject({
			action: { kind: "free" },
			guard: null,
			potions: 2,
			wounds: 1,
			stamina: game.effects.stamina,
		});
		let { x } = game.hero;
		hold(game, { move: { x: -1, y: 0 } }, 0.3);
		let walked = x - game.hero.x;
		expect(walked).toBeGreaterThan(0);
		hold(game, { move: { x: 1, y: 0 }, run: true }, 0.3);
		expect(game.hero.x - (x - walked)).toBeGreaterThan(walked * 1.3);
		expect(press(game)).toContain("dodge");
	});

	test("buttons held from the bed to the dungeon and back start nothing past any door", () => {
		let game = new Game(3, readyProgress());
		let events: GameEvent["kind"][] = [];
		let cross = (to: Vector) => {
			game.people = [];
			Object.assign(game.hero, to);
			events.push(...hold(game, { ...ARMED, dodge: true }, 0.01), ...hold(game, ARMED, 0.6));
		};
		cross({ x: 160, y: 150 });
		expect(game).toMatchObject({ place: "town", weaponsAway: true });
		cross(entrance(game));
		expect(game).toMatchObject({ place: "floor", weaponsAway: false });
		game.rooms[0]!.foes = [];
		let stairs = game.room.fixtures.find(({ kind }) => kind === "stairs-up")!;
		hold(game, {}, 0.3);
		cross({ x: stairs.x, y: stairs.y + 8 });
		expect(game.place).toBe("town");
		cross(doorstep(game, "home"));

		expect(game).toMatchObject({ place: "home", weaponsAway: true });
		expect(game.hero).toMatchObject({ action: { kind: "free" }, guard: null, buffer: null });
		for (let kind of ["swing", "spin", "charged", "tired", "drank"] as const) {
			expect(events).not.toContain(kind);
		}
	});
});

describe("the streets", () => {
	test("the character walks, runs and rolls, and keeps the weapon, shield and potions away", () => {
		let game = goOut();
		game.people = [];
		Object.assign(game.hero, standingOn(30, 20), { wounds: 1 });
		let events = [
			...hold(game, { right: true, left: true, item: true }, 1),
			...hold(game, {}, 0.1),
		];
		expect(events).toEqual([]);
		expect(game.hero).toMatchObject({
			action: { kind: "free" },
			guard: null,
			potions: 2,
			wounds: 1,
		});

		let { x } = game.hero;
		hold(game, { move: { x: 1, y: 0 } }, 0.5);
		let walked = game.hero.x - x;
		hold(game, { move: { x: -1, y: 0 }, run: true }, 0.5);
		expect(x + walked - game.hero.x).toBeGreaterThan(walked * 1.4);
		expect(press(game)).toContain("dodge");
	});

	test("running costs no stamina, which returns meanwhile even from an empty bar", () => {
		let game = goOut();
		game.people = [];
		Object.assign(game.hero, standingOn(30, 20), { stamina: 0, breath: 0 });
		hold(game, { move: { x: -1, y: 0 }, run: true }, 0.5);
		expect(game.running).toBe(true);
		expect(game.hero.stamina).toBeGreaterThan(0);

		game.hero.stamina = game.effects.stamina;
		hold(game, { move: { x: 1, y: 0 }, run: true }, 0.5);
		expect(game.hero.stamina).toBe(game.effects.stamina);
	});

	test("the edge of the town stops the character on every side", () => {
		for (let step of Object.values(STEPS)) {
			let game = goOut();
			game.room.fixtures = [];
			hold(game, { move: step, run: true }, 14);
			let { x, y } = game.hero;
			expect(x > 2 * TILE && x < 60 * TILE && y > TILE && y < 39 * TILE).toBe(true);
			expect(game.place).toBe("town");
		}
	});
});

describe("people", () => {
	test("stroll near their post, on free ground, for minutes", () => {
		let game = goOut();
		walkTo(game, standingOn(30, 30));
		let starts = game.people.map(({ x, y }) => ({ x, y }));
		let farthest = game.people.map(() => 0);
		let faced = game.people.map(() => new Set<string>());
		expect(game.people.length).toBeGreaterThan(6);
		for (let i = 0; i < 60 * 120; i++) {
			game.step(NO_CONTROLS);
			for (let [index, person] of game.people.entries()) {
				if (isSolid(game.room, person.x, person.y)) throw new Error(`${person.id} is in a wall`);
				let { x, y } = starts[index]!;
				farthest[index] = Math.max(farthest[index]!, Math.hypot(person.x - x, person.y - y));
				faced[index]!.add(person.facing);
			}
		}
		for (let [index, person] of game.people.entries()) {
			expect(farthest[index], person.id).toBeGreaterThan(TILE);
			expect(Math.hypot(person.x - person.post.x, person.y - person.post.y)).toBeLessThan(180);
			expect(faced[index]!.size, person.id).toBeGreaterThan(1);
			expect(person.walked).toBeGreaterThan(0);
		}
	});

	test("the same playthrough plays the same strolls", () => {
		let places = [goOut(), goOut()].map((game) => {
			hold(game, {}, 20);
			return game.people.map(({ facing, x, y }) => ({ facing, x, y }));
		});

		expect(places[0]).toEqual(places[1]);
	});

	test("talk when spoken to, one line at a time and in turn", () => {
		let game = goOut();
		let person = alone(game, standingOn(30, 20));
		Object.assign(game.hero, { x: person.x + 22, y: person.y });
		hold(game, {}, 0.02);
		let lines: number[] = [];
		for (let i = 0; i < PEOPLE.lines + 1; i++) {
			expect(game.listener()).toBe(person);
			expect(game.nearby()).toBeNull();
			expect(press(game)).toEqual(["talked"]);
			expect(person).toMatchObject({ talking: true, facing: "right", moving: false });
			expect(game.hero.facing).toBe("left");
			expect(game.speech!.person).toBe(person.id);
			expect(game.listener()).toBeNull();
			lines.push(game.speech!.line);
			expect(press(game)).toEqual([]);
			expect(game.speech).toBeNull();
			expect(person.talking).toBe(false);
		}
		expect(lines).toEqual([0, 1, 2, 0]);
	});

	test("stop talking when the character walks away", () => {
		let game = goOut();
		let person = alone(game, standingOn(30, 20));
		Object.assign(game.hero, { x: person.x + 22, y: person.y });
		press(game);
		hold(game, {}, 5);
		expect(game.speech).not.toBeNull();
		hold(game, { move: { x: 1, y: 0 } }, 0.6);

		expect(game.speech).toBeNull();
		expect(person.talking).toBe(false);
	});

	test.each(Object.entries(STEPS))("step aside for a character walking %s", (_, step) => {
		let game = goOut();
		let person = alone(game, standingOn(30, 20));
		Object.assign(game.hero, { x: person.x - step.x * 40, y: person.y - step.y * 40 });
		let free = { x: game.hero.x, y: game.hero.y };
		hold(game, { move: step }, 1);

		expect(Math.hypot(game.hero.x - free.x, game.hero.y - free.y)).toBeGreaterThan(74);
		let across = Math.abs(step.x === 0 ? person.x - free.x : person.y - free.y);
		expect(across).toBeGreaterThan(8);
	});

	test("never trap the character, even all together in a gate or on a doorstep", () => {
		let game = goOut();
		let gate = standingOn(15, 35);
		walkTo(game, standingOn(15, 34));
		for (let person of game.people) Object.assign(person, gate, { goal: null, pause: 999 });
		expect(walkTo(game, standingOn(15, 36))).toBeLessThan(1);

		for (let person of game.people) {
			Object.assign(person, doorstep(game, "home"), { goal: null, pause: 999 });
		}
		walkTo(game, doorstep(game, "home"), 3);
		hold(game, {}, 1);
		expect(game.nearby()).toMatchObject({ building: "home" });
	});
});

describe("a trip from the town", () => {
	test("goes from the bed to floor 1 and back, and keeps the crystals on reaching the town", () => {
		let game = goOut();
		let streets = game.people.length;
		walkTo(game, entrance(game));
		expect(game.nearby()?.kind).toBe("dungeon");
		expect(press(game)).toEqual(["travelled", "arrived"]);
		expect(game).toMatchObject({ place: "floor", floor: 1, people: [], speech: null });
		expect(game.progress.deepest).toBe(1);
		let left = game.rooms;

		game.carried = 12;
		expect(game.nearby()?.kind).toBe("stairs-up");
		expect(press(game)).toContain("travelled");
		expect(game).toMatchObject({ place: "town", floor: 0, carried: 0 });
		expect(game.progress.crystals).toBe(12);
		expect(game.people.length).toBeGreaterThan(streets / 2);
		expect(game.nearby()?.kind).toBe("dungeon");

		press(game);
		expect(game.rooms).not.toBe(left);
		press(game);
		walkTo(game, doorstep(game, "home"));
		press(game);
		expect(game).toMatchObject({ place: "home", progress: { crystals: 12 } });
	});

	test("the weapon works again in the dungeon", () => {
		let game = goOut();
		walkTo(game, entrance(game));
		press(game);

		expect(hold(game, { right: true }, 0.05)).toContain("swing");
	});

	test("a fall wakes the character in the church, with its door still there", () => {
		let game = goOut();
		walkTo(game, entrance(game));
		press(game);
		game.carried = 5;
		for (let i = 0; i < WOUNDS; i++) {
			game.hero.safe = 0;
			game.strikeHero({ power: 99, direction: { x: 1, y: 0 } });
		}
		expect(hold(game, {}, 2.5)).toContain("rescued");

		expect(game).toMatchObject({
			place: "interior",
			building: "church",
			progress: { crystals: 0 },
		});
		expect(game.progress.bags).toHaveLength(1);
		walkTo(game, CHURCH_DOOR);
		expect(press(game)).toEqual(["door"]);
	});
});

test("a save from before the town opens at home", async () => {
	let progress = { ...readyProgress(), crystals: 30, deepest: 4, passages: [2] };
	let stored = JSON.stringify({ version: SAVE_VERSION, seed: 9, look: DEFAULT_LOOK, progress });
	let read = await readSave(stored);
	if (!isSuccess(read)) throw read.error;
	let game = new Game(read.data.seed, read.data.progress);

	let { requests } = game.progress;
	expect(game).toMatchObject({
		place: "home",
		floor: 0,
		people: [],
		progress: { ...progress, requests },
	});
	expect(game.nearby()?.kind).toBe("bed");
	expect(game.room.fixtures.map((one) => one.kind)).toEqual([
		"bed",
		"statue",
		"chest",
		"bookcase",
		"showcase",
		"door",
	]);
});

test("a save from before the hour existed opens at 8 in the morning", async () => {
	let { time: _, ...progress } = readyProgress();
	let stored = JSON.stringify({ version: SAVE_VERSION, seed: 9, look: DEFAULT_LOOK, progress });
	let read = await readSave(stored);

	expect(isSuccess(read) && read.data.progress.time).toBe(8);
});
