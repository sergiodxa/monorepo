/**
 * The Orc Fortress played through the steps of the game: its braziers, its four monsters and its slime.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { describe, expect, test } from "vitest";

import type { DamageType } from "../../damage";
import type { Game } from "../../engine";
import type { Foe, Vector } from "../../types";
import type { RoomWorld } from "../../world/types";
import type { Laying } from "../style";

import { createFight, firstFoe, run } from "../../../../test/foes";
import { floorWearing } from "../../../../test/styled-floors";
import { mindOf } from "../../foes/mind";
import { CAST } from "../../foes/parties";
import { createFloor } from "../../world/dungeon";
import { TILE } from "../../world/geometry";
import { newWorld } from "../../world/memory";
import { crystalsOn } from "../slimes/craft";
import { laidIn } from "../style";

import type { Braziers } from "./braziers";

import { BRAZIERS, embersOf, fallOf, layBraziers } from "./braziers";
import { BLINDED } from "./common-cyclops";
import { FORTRESS } from "./style";

/** The braziers every fight of these tests has: one alone on the left, and one far away. */
const PLACES: Braziers = {
	things: [
		{ x: 80, y: 75 },
		{ x: 270, y: 75 },
	],
};

/** Dresses the room of a fight in the style, with its detail when there is some. */
function dress(game: Game, laid: Braziers | null = null): number[] {
	let spent: number[] = [];
	game.room.world = {
		style: "fortress",
		detail: laid === null ? null : { style: "fortress", laid, spent },
		rules: [],
		ground: game.room.tiles.map((row) => ".".repeat(row.length)),
		kind: "combat",
		harshness: 0,
		slits: [],
		fixtures: [],
		guardian: null,
		shut: false,
		boss: null,
	} as unknown as RoomWorld;
	return spent;
}

/** Lands a blow on a foe from a place, weak enough for it to stand. */
function strikeFrom(
	game: Game,
	foe: Foe,
	{ damage = "slash", from, power = 0.1 }: { damage?: DamageType; from: Vector; power?: number },
): void {
	let far = Math.hypot(foe.x - from.x, foe.y - from.y);
	let direction = { x: (foe.x - from.x) / far, y: (foe.y - from.y) / far };
	game.strikeFoe(foe, { power, direction, damage });
}

/** How much the character has taken, in armor and in life. */
function harmOf(game: Game): number {
	return game.hero.wounds + 1 - game.hero.armor.condition;
}

/** Whether a foe is winding a move up. */
function isWinding({ action }: Foe, move: string): boolean {
	return action.kind === "windup" && action.move === move;
}

describe("the braziers", () => {
	test("stand on free floor, apart from each other", () => {
		let laid = 0;
		for (let seed = 1; seed <= 12; seed++) {
			let world = newWorld({ seed, run: "a" });
			let floor = floorWearing("fortress", seed) + 1;
			for (let room of createFloor(seed, { cast: CAST, day: 1, floor, world })) {
				let braziers = laidIn(room, FORTRESS);
				if (braziers === null) continue;
				laid++;
				expect(braziers.things.length).toBeGreaterThanOrEqual(BRAZIERS.least);
				for (let [index, at] of braziers.things.entries()) {
					expect(room.tiles[Math.floor(at.y / TILE)]![Math.floor(at.x / TILE)]).toBe(".");
					for (let other of braziers.things.slice(index + 1))
						expect(Math.hypot(other.x - at.x, other.y - at.y)).toBeGreaterThanOrEqual(
							BRAZIERS.apart,
						);
				}
			}
		}
		expect(laid).toBeGreaterThan(20);
	});

	test("are left out of a room where too few fit", () => {
		let free = ["xxxx", "x..x", "xxxx"];
		expect(layBraziers({ free } as unknown as Laying, createRandom(1))).toBeNull();
	});

	test("topple the way of the blow and burn that way after a warning, once", () => {
		let game = createFight([], { at: { x: 64, y: 76 } });
		let spent = dress(game, PLACES);
		game.hero.facing = "right";
		run(game, 0.1, { controls: { right: true } });
		run(game, 0.3);
		expect(fallOf(spent, 0)).toBe("right");
		expect(fallOf(spent, 1)).toBeNull();
		expect(game.room.bursts).toHaveLength(BRAZIERS.patches);
		expect(game.room.bursts!.every(({ x }) => x > 80)).toBe(true);
		run(game, 2);
		expect(harmOf(game)).toBe(0);
		run(game, 0.1, { controls: { right: true } });
		expect(spent).toHaveLength(1);
	});

	test("burn whoever stays where the embers fall, foes too", () => {
		let [near] = embersOf(PLACES.things[0]!, "right");
		let game = createFight([{ species: "skeleton", at: { x: near!.x, y: near!.y } }], {
			at: { x: 64, y: 76 },
		});
		dress(game, PLACES);
		let foe = firstFoe(game);
		foe.moves = [];
		foe.action = { kind: "stagger", time: 0, length: 9, push: { x: 0, y: 0 } };
		let before = foe.armor.condition + foe.life;
		game.hero.facing = "right";
		run(game, 0.1, { controls: { right: true } });
		foe.x = near!.x;
		run(game, BRAZIERS.warning + 0.3);
		expect(game.room.foes.length === 0 || foe.armor.condition + foe.life < before).toBe(true);
	});

	test("fall when somebody rolls into one, and hold whoever walks", () => {
		let walk = createFight([], { at: { x: 50, y: 75 } });
		let spent = dress(walk, PLACES);
		run(walk, 0.6, { controls: { move: { x: 1, y: 0 } } });
		expect(spent).toHaveLength(0);
		expect(Math.hypot(walk.hero.x - 80, walk.hero.y - 75)).toBeGreaterThan(BRAZIERS.body - 2);
		let roll = createFight([], { at: { x: 50, y: 75 } });
		spent = dress(roll, PLACES);
		run(roll, 0.05, { controls: { move: { x: 1, y: 0 }, dodge: true } });
		run(roll, 0.3, { controls: { move: { x: 1, y: 0 } } });
		expect(fallOf(spent, 0)).toBe("right");
	});
});

describe("its monsters", () => {
	test("the orc crossbow lets one bolt go that throws the character back, and then reloads", () => {
		let game = createFight([{ species: "orc-crossbow", at: { x: 60, y: 70 } }], {
			at: { x: 150, y: 70 },
			awake: true,
		});
		let orc = firstFoe(game);
		run(game, 5, { until: () => game.arrows.length > 0 });
		expect(game.arrows).toHaveLength(1);
		let from = game.hero.x;
		run(game, 1);
		expect(game.hero.x).toBeGreaterThan(from + 12);
		expect(orc.action).toMatchObject({ kind: "rest" });
		expect(run(game, 0.9)).not.toContain("shot");
	});

	test("the trunk of the ogre leaves a ring that reaches further than the blow, once", () => {
		let game = createFight([{ species: "ogre", at: { x: 60, y: 70 } }], {
			at: { x: 95, y: 70 },
			awake: true,
		});
		let ogre = firstFoe(game);
		run(game, 5, { until: () => isWinding(ogre, "trunk-slam") });
		let aimed = mindOf(ogre).marks.find(({ tied }) => tied)!;
		Object.assign(game.hero, { x: aimed.x + 45, y: 70 });
		run(game, 2, { until: () => ogre.action.kind === "rest" });
		run(game, 0.03);
		expect(mindOf(ogre).marks.some(({ isRing }) => isRing)).toBe(true);
		let kinds = run(game, 1);
		expect(kinds.filter((kind) => kind === "wounded" || kind === "stopped")).toHaveLength(1);
		expect(mindOf(ogre).marks).toHaveLength(0);
	});

	test("a roll goes through the ring of the ogre", () => {
		let game = createFight([{ species: "ogre", at: { x: 60, y: 70 } }], {
			at: { x: 95, y: 70 },
			awake: true,
		});
		let ogre = firstFoe(game);
		run(game, 5, { until: () => isWinding(ogre, "trunk-slam") });
		let aimed = mindOf(ogre).marks.find(({ tied }) => tied)!;
		Object.assign(game.hero, { x: aimed.x + 60, y: 70 });
		run(game, 2, { until: () => ogre.action.kind === "rest" });
		run(game, 0.03);
		let ring = mindOf(ogre).marks.find(({ isRing }) => isRing)!;
		run(game, 1, { until: () => (ring.time / ring.lands) * ring.radius > 42 });
		run(game, 0.05, { controls: { move: { x: -1, y: 0 }, dodge: true } });
		run(game, 0.6);
		expect(harmOf(game)).toBe(0);
	});

	test("a blow from the front while it aims blinds the cyclops, and one from behind does not", () => {
		for (let isFront of [true, false]) {
			let game = createFight([{ species: "common-cyclops", at: { x: 60, y: 70 } }], {
				at: { x: 150, y: 70 },
				awake: true,
			});
			let cyclops = firstFoe(game);
			run(game, 6, { until: () => isWinding(cyclops, "torn-stone") });
			run(game, 0.2);
			strikeFrom(game, cyclops, { from: { x: isFront ? 150 : 20, y: 70 }, damage: "pierce" });
			run(game, 0.1);
			expect(cyclops.action.kind === "stagger").toBe(isFront);
			expect(mindOf(cyclops).lost > 1).toBe(isFront);
			if (!isFront) continue;
			run(game, BLINDED.open + 1);
			expect(harmOf(game)).toBe(0);
			expect(isWinding(cyclops, "torn-stone")).toBe(false);
		}
	});

	test("the cyclops stomps whoever is beside it", () => {
		let game = createFight([{ species: "common-cyclops", at: { x: 60, y: 70 } }], {
			at: { x: 80, y: 70 },
			awake: true,
		});
		let cyclops = firstFoe(game);
		run(game, 12, {
			until: () => {
				Object.assign(game.hero, { x: cyclops.x + 20, y: cyclops.y });
				return isWinding(cyclops, "smith-stomp");
			},
		});
		game.hero.armor.condition = 1;
		game.hero.wounds = 0;
		run(game, 1);
		expect(harmOf(game)).toBeGreaterThan(0);
	});
});

describe("the rust slime", () => {
	test("has a helmet that stops three blows, or one from something blunt", () => {
		let game = createFight([{ species: "rust-slime", at: { x: 60, y: 70 } }]);
		let slime = firstFoe(game);
		for (let left of [2, 1, 0]) {
			strikeFrom(game, slime, { from: { x: 160, y: 70 }, power: 1e9, damage: "pierce" });
			expect(crystalsOn(slime)).toBe(left);
			expect(game.room.foes).toHaveLength(1);
		}
		strikeFrom(game, slime, { from: { x: 160, y: 70 }, power: 1e9, damage: "pierce" });
		expect(game.room.foes).toHaveLength(2);
		let other = createFight([{ species: "rust-slime", at: { x: 60, y: 70 } }]);
		strikeFrom(other, firstFoe(other), { from: { x: 160, y: 70 }, power: 1e9, damage: "blunt" });
		expect(other.room.foes).toHaveLength(2);
	});
});
