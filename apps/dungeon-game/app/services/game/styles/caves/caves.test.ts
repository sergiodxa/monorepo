/**
 * What only the monsters of the caves do, played through the game's steps: halves that grow back, rats that run,
 * snares that catch other foes, a fall nothing stops and a lid that has to open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Game } from "../../engine";
import type { Foe, Vector } from "../../types";

import { createFight, firstFoe, run, wound } from "../../../../test/foes";
import { enterRoom } from "../../below";
import { mindOf } from "../../foes/mind";
import { isCovered, signalOf } from "../../foes/state";

import { hasBones } from "./bone-shield";
import { isMisfiring } from "./craft";
import { PANIC } from "./rat";
import { REGROWTH } from "./slime";

/** Lands a clean hit of a type of damage. */
function hit(game: Game, foe: Foe, damage: "ice" | "slash" | "blunt"): void {
	game.strikeFoe(foe, { power: 1e9, direction: { x: 0, y: -1 }, damage });
}

/** How many items lie in the room. */
function itemsIn({ room }: Game): number {
	return room.fixtures.filter(({ kind }) => kind === "loot").length;
}

/** A slime already split in two, far from the character. */
function halves(): Game {
	let game = createFight([{ species: "slime", at: { x: 60, y: 70 } }], { at: { x: 280, y: 160 } });
	hit(game, firstFoe(game), "blunt");
	return game;
}

describe("a slime", () => {
	test("splits in two with a hit, and falls whole to ice", () => {
		expect(halves().room.foes.map(({ isSmall }) => isSmall)).toEqual([true, true]);
		let frozen = createFight(["slime"]);
		hit(frozen, firstFoe(frozen), "ice");
		expect(frozen.room.foes).toEqual([]);
	});

	test("has halves that do not split until they grow back, which takes a while without a hit", () => {
		let game = halves();
		let [one, other] = game.room.foes as [Foe, Foe];
		wound(game, one);
		expect(game.room.foes).toEqual([other]);
		run(game, REGROWTH.after - 1);
		expect(other.isSmall).toBe(true);
		run(game, 20, { until: () => other.isSmall !== true });
		expect(other.isSmall).toBeUndefined();
		wound(game, other);
		expect(game.room.foes).toHaveLength(2);
	});

	test("grows back whole when the character comes back to its room", () => {
		let game = halves();
		enterRoom(game);
		expect(game.room.foes.map(({ isSmall }) => isSmall)).toEqual([undefined, undefined]);
		expect(game.room.foes.every(({ isSpawned }) => isSpawned)).toBe(true);
	});

	test("leaves items only the first time, and a crystal every time", () => {
		let first = 0;
		let later = 0;
		for (let seed = 1; seed <= 60; seed++) {
			let game = createFight([{ species: "slime", rare: true }], { seed });
			wound(game, firstFoe(game));
			first += itemsIn(game);
			enterRoom(game);
			let crystals = game.room.crystals.length;
			let before = itemsIn(game);
			wound(game, firstFoe(game));
			expect(game.room.crystals.length).toBeGreaterThan(crystals);
			later += itemsIn(game) - before;
		}
		expect(first).toBeGreaterThan(0);
		expect(later).toBe(0);
	});

	test("never fills a room", () => {
		let game = createFight([{ species: "slime", at: { x: 160, y: 80 } }]);
		for (let round = 0; round < 12; round++) {
			for (let foe of game.room.foes.slice()) if (foe.isSmall !== true) wound(game, foe);
			enterRoom(game);
		}
		expect(game.room.foes.length).toBeLessThanOrEqual(9);
	});
});

test("the rats left run off for a moment when one falls", () => {
	let game = createFight(["rat", "rat"], { awake: true });
	let [one, other] = game.room.foes as [Foe, Foe];
	wound(game, one);
	expect(mindOf(other).afraid).toMatchObject({ left: PANIC.lasts });
	run(game, PANIC.lasts + 0.1);
	expect(mindOf(other).afraid).toBeNull();
});

test("the rats stay while a giant one stands beside them", () => {
	let game = createFight(
		[
			{ species: "rat", at: { x: 160, y: 80 } },
			{ species: "rat", at: { x: 180, y: 80 } },
			{ species: "giant-rat", at: { x: 200, y: 80 } },
		],
		{ awake: true },
	);
	let [one, other] = game.room.foes as [Foe, Foe];
	wound(game, one);
	expect(mindOf(other).afraid).toBeNull();
});

test("a blow that passes beside a rat reaches it, and one beside a larger foe does not", () => {
	let near = ({ x }: Vector) => x <= 100;
	let [rat, zombie] = createFight([
		{ species: "rat", at: { x: 106, y: 80 } },
		{ species: "zombie", at: { x: 106, y: 80 } },
	]).room.foes as [Foe, Foe];
	expect(isCovered(rat, near)).toBe(true);
	expect(isCovered(zombie, near)).toBe(false);
});

test("a snare of a kobold stays on the floor and slows another foe", () => {
	let game = createFight(
		[
			{ species: "kobold", at: { x: 160, y: 70 } },
			{ species: "zombie", at: { x: 60, y: 70 } },
		],
		{ awake: true },
	);
	let [kobold, zombie] = game.room.foes as [Foe, Foe];
	mindOf(kobold).hidden = false;
	let snares = () => mindOf(kobold).marks.filter(({ lands, time }) => time > lands);
	run(game, 20, { until: () => snares().length > 0 });
	let [snare] = snares();
	Object.assign(zombie, { x: snare!.x, y: snare!.y });
	run(game, 0.1);
	expect(zombie.slowed).toBeGreaterThan(0);
});

test("a hit does not stop a zombie that is already falling on somebody", () => {
	let game = createFight([{ species: "zombie", strong: true, at: { x: 160, y: 130 } }], {
		awake: true,
	});
	let zombie = firstFoe(game);
	run(game, 5, { until: () => signalOf(zombie) !== null });
	wound(game, zombie);
	expect(zombie.action.kind).toBe("windup");
	game.strikeFoe(zombie, { power: 0.01, direction: { x: 0, y: -1 }, effects: { stun: 2 } });
	expect(zombie.action.kind).toBe("stagger");
});

test("the lid of an eye stops a blow the eye does not stand once it is open", () => {
	let game = createFight([{ species: "wandering-eye", at: { x: 160, y: 130 } }], { awake: true });
	let eye = firstFoe(game);
	let blow = { power: 1.2, direction: { x: 0, y: -1 } };
	game.strikeFoe(eye, blow);
	expect(game.room.foes).toEqual([eye]);
	run(game, 8, { until: () => (signalOf(eye) ?? 0) > 0.5 });
	eye.armor.condition = 1;
	game.strikeFoe(eye, blow);
	expect(game.room.foes).toEqual([]);
});

test("a spell of a goblin mage goes off in its own hands now and then, and burns whoever is near", () => {
	let game = createFight(
		[
			{ species: "goblin-mage", at: { x: 160, y: 60 } },
			{ species: "zombie", at: { x: 150, y: 60 } },
		],
		{ awake: true },
	);
	let mage = firstFoe(game);
	run(game, 30, { until: () => (game.room.bursts?.length ?? 0) > 0 });
	expect(game.room.bursts).toHaveLength(1);
	expect(mage.action.kind).toBe("rest");
	expect(isMisfiring(mage)).toBe(false);
	run(game, 0.7);
	expect(mage.burning + mage.armor.condition).not.toBe(1);
});

describe("the bones of a skeleton mage", () => {
	/** A mage that has just sent its bones around a zombie. */
	function guarded(): { game: Game; mage: Foe; zombie: Foe } {
		let game = createFight(["skeleton-mage", "zombie"], { awake: true });
		let [mage, zombie] = game.room.foes as [Foe, Foe];
		run(game, 20, { until: () => hasBones(game, zombie) });
		return { game, mage, zombie };
	}

	test("stop one blow whole and break", () => {
		let { game, zombie } = guarded();
		hit(game, zombie, "slash");
		expect(game.room.foes).toContain(zombie);
		expect(hasBones(game, zombie)).toBe(false);
		let { life } = zombie;
		hit(game, zombie, "slash");
		expect(zombie.life).toBeLessThan(life);
	});

	test("fall with their mage", () => {
		let { game, mage, zombie } = guarded();
		wound(game, mage);
		expect(hasBones(game, zombie)).toBe(false);
	});
});
