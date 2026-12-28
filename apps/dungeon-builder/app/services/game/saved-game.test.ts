/**
 * Saved games, against the only promise that matters: one that was stored and opened again plays the very
 * same steps as the one it came from. Data the rules could not have written is refused without a throw.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { isFailure, isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { CORRIDOR, Lab } from "~/app/test/simulation";
import { drawOrder, PLAYERS, Script } from "~/app/test/simulation-players";

import type { SavedGame } from "./saved-game";
import type { World } from "./types";

import ONE_FLOOR from "./fixtures/one-floor.json";
import { Simulation } from "./simulation";

/** Milliseconds a test may take, on a machine that may be busy. */
const PATIENCE = 30_000;

/** Steps in a minute of the game. */
const MINUTE = 3600;

/** Passes a game through the text it is stored as, and opens it. */
function reopen(simulation: Simulation): Simulation {
	let text = JSON.stringify(simulation.save());
	let loaded = Simulation.load(JSON.parse(text));
	if (isFailure(loaded)) throw new Error(JSON.stringify(loaded.error));
	return loaded.data;
}

/** Plays a player's game for some steps. */
function play(seed: string, player: keyof typeof PLAYERS, steps: number): [Simulation, Script] {
	let simulation = new Simulation(seed);
	let script = new Script(simulation, PLAYERS[player]);
	for (let step = 0; step < steps; step++) {
		script.step();
		simulation.step();
	}
	simulation.takeEvents();
	return [simulation, script];
}

/** Plays on until the dungeon looks a certain way. */
function playUntil(simulation: Simulation, script: Script, isIt: (world: World) => boolean): void {
	for (let step = 0; step < 10 * MINUTE; step++) {
		if (isIt(simulation.world)) return;
		script.step();
		simulation.step();
		simulation.takeEvents();
	}
	throw new Error("It did not happen in ten minutes");
}

/** Plays two games on with the same orders, and checks that nobody could tell one from the other. */
function expectSame(one: Simulation, other: Simulation, script: Script, steps: number): void {
	expect(other.world).toEqual(one.world);
	let twin = script.for(other);
	for (let step = 0; step < steps; step++) {
		for (let [simulation, hand] of [
			[one, script],
			[other, twin],
		] as const) {
			hand.step();
			simulation.step();
		}
		let [events, others] = [one.takeEvents(), other.takeEvents()];
		if (events.length + others.length > 0) expect(others).toEqual(events);
	}
	expect(other.world).toEqual(one.world);
	expect(other.save()).toEqual(one.save());
}

/** A saved game with people inside, monsters, pieces and things on the floor. */
function busyGame(): SavedGame {
	let [simulation, script] = play("busy", "lair", 5 * MINUTE);
	playUntil(
		simulation,
		script,
		(world) => world.belongings.length > 0 && world.adventurers.length > 1,
	);
	return simulation.save();
}

describe("a game opened again", { timeout: PATIENCE }, () => {
	test.each(
		(["nothing", "corridor", "modest", "lair", "brood", "patient"] as const).flatMap((player) =>
			["one", "two", "three"].map((seed) => [player, seed] as const),
		),
	)("goes on like the original: %s, seed %s", (player, seed) => {
		for (let minutes of [0, 0.4, 3.1, 7.7]) {
			let [simulation, script] = play(`save-${seed}`, player, Math.round(minutes * MINUTE));
			expectSame(simulation, reopen(simulation), script, MINUTE);
		}
	});

	test.each<[string, keyof typeof PLAYERS, (world: World) => boolean]>([
		["a blow in the air", "lair", (world) => world.monsters.some((one) => one.pose === "attack")],
		[
			"a trap being disarmed",
			"lair",
			(world) => world.adventurers.some((one) => one.intent === "disarm"),
		],
		[
			"a chest being emptied",
			"lair",
			(world) => world.adventurers.some((one) => one.intent === "steal"),
		],
		[
			"the core being drained",
			"nothing",
			(world) => world.adventurers.some((one) => one.drained > 0),
		],
		["a group running away", "lair", (world) => world.groups.some((one) => one.fleeing)],
		["an ánima waiting its turn", "lair", (world) => world.animas.some((one) => one.waiting)],
	])("goes on in the middle of %s", (_, player, isIt) => {
		for (let seed of ["a", "b"]) {
			let [simulation, script] = play(`moment-${seed}`, player, MINUTE);
			playUntil(simulation, script, isIt);
			expectSame(simulation, reopen(simulation), script, MINUTE);
		}
	});

	test("goes on in the middle of a companion being brought back", () => {
		let lab = new Lab("revive");
		lab.draw(12, [`...^${CORRIDOR.slice(4)}`]);
		lab.inside.threshold = 1_000_000;
		lab.let("warrior", "cleric");
		let [, cleric] = lab.inside.world.adventurers;
		if (!cleric) throw new Error("Nobody came");
		lab.doom();
		cleric.mend = 1200;
		lab.until(() => lab.world.adventurers.some((one) => one.intent === "revive"));
		lab.play(0.5);
		let opened = reopen(lab);
		let events = lab.play(20);
		expect(events.some((event) => event.type === "revived")).toBe(true);
		for (let step = 0; step < 20 * 60; step++) opened.step();
		expect(opened.takeEvents()).toEqual(events);
		expect(opened.world).toEqual(lab.world);
	});

	test("goes on whatever a player who never stops changing the dungeon left", () => {
		for (let seed of ["chaos-1", "chaos-2", "chaos-3"]) {
			let random = createRandom(seed);
			let kept = new Simulation(seed);
			for (let x = 1; x < kept.world.core.x; x++) kept.order({ do: "dig", x, y: 12 });
			let opened = reopen(kept);
			for (let step = 1; step < 4 * MINUTE; step++) {
				if (step % 20 === 0) {
					let order = drawOrder(random, kept.world.floors);
					expect(opened.order(order)).toBe(kept.order(order));
				}
				kept.step();
				opened.step();
				if (step % 397 === 0) {
					expect(opened.world).toEqual(kept.world);
					opened = reopen(opened);
				}
			}
			kept.takeEvents();
			expect(opened.save()).toEqual(kept.save());
		}
	});
});

describe("a game with several floors", { timeout: PATIENCE }, () => {
	test.each([
		["with a new floor to join", "sealed", 9],
		["with two floors", "two", 10.3],
		["with three floors", "three", 17],
	] as const)("goes on like the original %s", (_, player, minutes) => {
		let [simulation, script] = play("floors", player, Math.round(minutes * MINUTE));
		expect(simulation.world.floors.length).toBeGreaterThan(1);
		expectSame(simulation, reopen(simulation), script, MINUTE);
	});

	test("a real game saved before there were floors opens, goes on and can go down", () => {
		let loaded = Simulation.load(ONE_FLOOR);
		if (isFailure(loaded)) throw new Error(JSON.stringify(loaded.error));
		let { data: simulation } = loaded;
		let { world } = simulation;
		expect(world).toMatchObject({ step: 18305, ether: 264, capacity: 500, height: 24, open: true });
		expect(world.floors).toEqual([
			{ top: 0, size: 24, arrival: { x: 0, y: 12 }, exit: { x: 18, y: 12 }, joined: true },
		]);
		for (let step = 0; step < MINUTE; step++) simulation.step();
		expect(world.tally).toMatchObject({ groups: 9, killed: 18, escaped: 6 });
		for (let step = 0; step < 5 * MINUTE && world.floors.length === 1; step++) {
			simulation.order({ do: "deepen" });
			simulation.step();
		}
		expect(world.floors).toHaveLength(2);
		expect(reopen(simulation).world).toEqual(world);
	});
});

describe("saving", () => {
	test("changes nothing in the game, and later steps change nothing in what was saved", () => {
		let [watched, watchedScript] = play("still", "lair", 3 * MINUTE);
		let [alone, aloneScript] = play("still", "lair", 3 * MINUTE);
		let saved = watched.save();
		let text = JSON.stringify(saved);
		for (let step = 0; step < MINUTE; step++) {
			watchedScript.step();
			watched.save();
			watched.step();
			aloneScript.step();
			alone.step();
		}
		expect(watched.world).toEqual(alone.world);
		expect(JSON.stringify(saved)).toBe(text);
	});

	test("gives plain JSON that says its version and its seed", () => {
		let saved = BUSY;
		expect(saved).toMatchObject({ version: 1, seed: "busy" });
		expect(JSON.parse(JSON.stringify(saved))).toStrictEqual(saved);
	});
});

/** One busy game for every test that spoils a copy of it. */
const BUSY = busyGame();

/** A copy of a saved game with something changed in it. */
function altered(saved: SavedGame, change: (copy: any) => void): unknown {
	let copy = structuredClone(saved);
	change(copy);
	return copy;
}

describe("opening something else", () => {
	test("stays small for a busy dungeon", () => {
		expect(JSON.stringify(BUSY).length).toBeLessThan(200_000);
	});

	test("a game saved before a field existed opens with its usual value", () => {
		let old = altered(BUSY, (copy) => {
			delete copy.mourning;
			for (let monster of copy.monsters) {
				delete monster.nest;
				delete monster.raised;
			}
			for (let piece of copy.pieces) delete piece.brood;
		});
		let loaded = Simulation.load(old);
		if (isFailure(loaded)) throw loaded.error;
		let { world } = loaded.data;
		expect(world.monsters.every((one) => one.nest === null && !one.raised)).toBe(true);
		let nest = world.tiles.find((tile) => tile.piece?.id === "nest")?.piece;
		expect(nest?.brood).toMatchObject({ living: 0, next: 2700 });
		for (let step = 0; step < MINUTE; step++) loaded.data.step();
	});

	test("fields from a later game are left aside", () => {
		let later = altered(BUSY, (copy) => {
			copy.weather = "rain";
			copy.monsters[0].hat = true;
		});
		expect(isSuccess(Simulation.load(BUSY))).toBe(true);
		expect(isSuccess(Simulation.load(later))).toBe(true);
	});

	test.each([undefined, null, 7, "", "{}", [], {}, new Date(0), { version: 1 }])(
		"refuses %j",
		(data) => {
			expect(isFailure(Simulation.load(data))).toBe(true);
		},
	);

	test.each<[string, (copy: any) => void]>([
		["another version", (copy) => (copy.version = 2)],
		["no seed", (copy) => delete copy.seed],
		["a broken random stream", (copy) => (copy.random.blows.words = [1, 2, 3])],
		["a floor that is cut short", (copy) => (copy.ground = copy.ground.slice(1))],
		["a core with too much éter", (copy) => (copy.ether = copy.capacity + 1)],
		["éter below zero", (copy) => (copy.ether = -1)],
		["a number that JSON lost", (copy) => (copy.threshold = null)],
		["a monster of no species", (copy) => (copy.monsters[0].species = "dragon")],
		["a monster in the rock", (copy) => Object.assign(copy.monsters[0], { x: 0.5, y: 0.5 })],
		["a monster out of the floor", (copy) => (copy.monsters[0].x = 99)],
		["a monster beyond the highest level", (copy) => (copy.monsters[0].level = 11)],
		["a monster healthier than whole", (copy) => (copy.monsters[0].health = 99_999)],
		["the same monster twice", (copy) => copy.monsters.push(copy.monsters[0])],
		["an id that was never given", (copy) => (copy.counter = 1)],
		["an adventurer without a group", (copy) => (copy.groups = [])],
		["a group with a stranger", (copy) => copy.groups[0].members.push("a1")],
		["a piece in the rock", (copy) => (copy.pieces[0].tile = 0)],
		["two pieces on a tile", (copy) => copy.pieces.push(copy.pieces[0])],
		["a chest on the core", (copy) => (copy.pieces[0].tile = 12 * 24 + 18)],
		["a way that is not dug", (copy) => (copy.open = false)],
	])("refuses a game with %s", (_, change) => {
		expect(isFailure(Simulation.load(altered(BUSY, change)))).toBe(true);
	});
});
