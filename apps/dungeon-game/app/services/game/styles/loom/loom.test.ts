/**
 * The Loom: where its webs hang, how they hold, are cut and burn, and how each of its three monsters fights.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Game } from "../../engine";
import type { Foe, Vector } from "../../types";
import type { RoomWorld } from "../../world/types";

import { createFight, firstFoe, run, wound } from "../../../../test/foes";
import { mindOf } from "../../foes/mind";
import { CAST } from "../../foes/parties";
import { createFloor } from "../../world/dungeon";
import { TILE } from "../../world/geometry";
import { newWorld } from "../../world/memory";
import { stratumOf } from "../../world/strata";
import { touchAt, touchDetail } from "../detail";
import { laidIn } from "../style";

import { SILK, silkOn, wrap } from "./silk";
import { LOOM } from "./style";
import { WEBS } from "./webs";

/** Hangs webs in the room of a fight, and answers the numbers of those already cut. */
function withWebs(game: Game, things: Vector[]): number[] {
	let spent: number[] = [];
	game.room.world = {
		style: "loom",
		detail: { style: "loom", laid: { things }, spent },
		rules: [],
		ground: game.room.tiles.map((row) => ".".repeat(row.length)),
		kind: "combat",
		harshness: 0,
		slits: [],
		fixtures: [],
		shut: false,
		boss: null,
	} as unknown as RoomWorld;
	return spent;
}

/** The first floor a seed dresses as the Loom. */
function floorOf(seed: number): number {
	let world = newWorld({ seed, run: "a" });
	for (let floor = 1; floor <= 75; floor++)
		if (stratumOf(seed, floor, world).style === "loom") return floor;
	throw new Error("Every seed has its Loom");
}

/** A room with a Weaver and a foe she has wrapped, neither of which does anything. */
function wrapped(): { game: Game; weaver: Foe; foe: Foe } {
	let game = createFight([
		{ species: "weaver", at: { x: 60, y: 66 } },
		{ species: "skeleton", at: { x: 160, y: 80 } },
	]);
	let [weaver, foe] = game.room.foes as [Foe, Foe];
	weaver.moves = [];
	foe.moves = [];
	wrap(foe, weaver);
	return { game, weaver, foe };
}

/** A blow no armor stops, of a type of damage. */
function blow(game: Game, foe: Foe, damage: "slash" | "blunt" | "fire"): void {
	game.strikeFoe(foe, { power: 1e9, direction: { x: 0, y: -1 }, damage });
}

describe("the webs", () => {
	test("hang over free floor, away from whatever is used", () => {
		let hung = 0;
		for (let seed = 1; seed <= 12; seed++) {
			let world = newWorld({ seed, run: "a" });
			let floor = floorOf(seed) + 1;
			for (let room of createFloor(seed, { cast: CAST, day: 1, floor, world })) {
				let webs = laidIn(room, LOOM);
				if (webs === null) continue;
				hung++;
				for (let { x, y } of webs.things) {
					expect(room.tiles[Math.floor(y / TILE)]![Math.floor(x / TILE)]).toBe(".");
					for (let used of [...room.fixtures, ...room.world!.fixtures])
						expect(Math.hypot(used.x - x, used.y - y)).toBeGreaterThan(TILE);
				}
			}
		}
		expect(hung).toBeGreaterThan(20);
	});

	test("hold whoever walks through one until it is cut", () => {
		let wayOf = (isCut: boolean) => {
			let game = createFight([{ species: "skeleton", at: { x: 280, y: 60 } }]);
			let spent = withWebs(game, [{ x: 160, y: 165 }]);
			if (isCut) spent.push(0);
			run(game, 0.2, { controls: { move: { x: -1, y: 0 } } });
			return 160 - game.hero.x;
		};
		expect(wayOf(false)).toBeCloseTo(wayOf(true) * WEBS.speed, 0);
	});

	test("hold the foes from outside, and none of the ones that live there", () => {
		let game = createFight([
			{ species: "skeleton", at: { x: 160, y: 80 } },
			{ species: "mantis", at: { x: 60, y: 80 } },
		]);
		for (let foe of game.room.foes) foe.moves = [];
		let spent = withWebs(game, [
			{ x: 160, y: 80 },
			{ x: 60, y: 80 },
		]);
		run(game, 0.1);
		let [outsider, native] = game.room.foes as [Foe, Foe];
		expect(outsider.slowed).toBeGreaterThan(0);
		expect(native.slowed).toBe(0);
		spent.push(0);
		run(game, 0.5);
		expect(outsider.slowed).toBe(0);
	});

	test("are cut by the swing of a blade, and not by a blunt blow", () => {
		let game = createFight([]);
		let spent = withWebs(game, [{ x: 160, y: 140 }]);
		touchDetail(game, touchAt({ x: 160, y: 140 }, 20, "blunt"));
		expect(spent).toEqual([]);
		run(game, 0.6, { controls: { right: true } });
		expect(spent).toEqual([0]);
		expect(game.room.bursts ?? []).toHaveLength(0);
	});

	test("burn with whoever is on them, and the fire jumps to the next one", () => {
		let game = createFight([{ species: "mantis", at: { x: 160, y: 80 } }]);
		Object.assign(firstFoe(game), { moves: [], life: 40 });
		firstFoe(game).armor.condition = 0;
		let spent = withWebs(game, [
			{ x: 110, y: 80 },
			{ x: 146, y: 80 },
			{ x: 280, y: 80 },
		]);
		touchDetail(game, touchAt({ x: 100, y: 80 }, 8, "fire"));
		expect(spent).toEqual([0]);
		run(game, WEBS.flares + 0.1);
		expect(spent).toEqual([0, 1]);
		Object.assign(firstFoe(game), { x: 146, y: 62 });
		run(game, WEBS.flares);
		expect(firstFoe(game).burning).toBeGreaterThan(0);
		expect(spent).toEqual([0, 1]);
		expect(game.hero.wounds).toBe(0);
	});
});

describe("the silk of a weaver", () => {
	test("stops the blow that cuts it, and the next one lands", () => {
		let { foe, game } = wrapped();
		expect(silkOn(game, foe)).toBe(1);
		blow(game, foe, "slash");
		expect(game.room.foes).toHaveLength(2);
		expect(silkOn(game, foe)).toBe(0);
		blow(game, foe, "slash");
		expect(game.room.foes).toHaveLength(1);
	});

	test("takes several blows of anything that does not cut or burn", () => {
		let { foe, game } = wrapped();
		for (let blows = 0; blows < SILK.holds; blows++) {
			expect(silkOn(game, foe)).toBeGreaterThan(0);
			blow(game, foe, "blunt");
		}
		expect(silkOn(game, foe)).toBe(0);
		expect(game.room.foes).toHaveLength(2);
	});

	test("falls away with her", () => {
		let { foe, game, weaver } = wrapped();
		wound(game, weaver);
		expect(silkOn(game, foe)).toBe(0);
		blow(game, foe, "blunt");
		expect(game.room.foes).toHaveLength(0);
	});
});

describe("its monsters", () => {
	test("the weaver wraps whoever is with her, and never herself", () => {
		let game = createFight(
			[
				{ species: "weaver", at: { x: 120, y: 66 } },
				{ species: "skeleton", at: { x: 160, y: 66 } },
			],
			{ awake: true },
		);
		let [weaver, foe] = game.room.foes as [Foe, Foe];
		foe.moves = [];
		run(game, 6, { until: () => silkOn(game, foe) > 0 });
		expect(silkOn(game, foe)).toBe(1);
		expect(silkOn(game, weaver)).toBe(0);
	});

	test("the mantis pays a blow from its front back with two cuts", () => {
		let game = createFight([{ species: "mantis", at: { x: 160, y: 130 } }], { awake: true });
		let foe = firstFoe(game);
		let doing = () => ("move" in foe.action ? foe.action.move : undefined);
		run(game, 4, { until: () => foe.action.kind === "act" && doing() === "mantis-stance" });
		expect(foe.action.kind).toBe("act");
		game.strikeFoe(foe, { power: 1e9, direction: { x: 0, y: -1 }, damage: "slash" });
		expect(game.room.foes).toHaveLength(1);
		expect(foe.action).toMatchObject({ kind: "windup", move: "mantis-cross" });
		blow(game, foe, "blunt");
		expect(game.room.foes).toHaveLength(1);
		run(game, 2, { until: () => doing() === "mantis-return" });
		expect(doing()).toBe("mantis-return");
	});

	test("the mantis is open from behind while it waits", () => {
		let game = createFight([{ species: "mantis", at: { x: 160, y: 130 } }], { awake: true });
		let foe = firstFoe(game);
		run(game, 4, { until: () => foe.action.kind === "act" });
		game.strikeFoe(foe, { power: 1e9, direction: { x: 0, y: 1 }, damage: "slash" });
		expect(game.room.foes).toHaveLength(0);
	});

	test("a spiderling waits out of reach and drops where its shadow grew", () => {
		let game = createFight([{ species: "spiderling", at: { x: 160, y: 120 } }]);
		let foe = firstFoe(game);
		expect(mindOf(foe).hidden).toBe(true);
		run(game, 4, { until: () => mindOf(foe).marks.length > 0 });
		blow(game, foe, "slash");
		expect(game.room.foes).toHaveLength(1);
		expect(mindOf(foe).marks).toHaveLength(1);
		run(game, 3, { until: () => !mindOf(foe).hidden });
		expect(mindOf(foe).hidden).toBe(false);
		blow(game, foe, "slash");
		expect(game.room.foes).toHaveLength(0);
	});
});
