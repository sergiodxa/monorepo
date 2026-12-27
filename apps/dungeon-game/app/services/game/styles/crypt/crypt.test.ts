/**
 * The Frozen Crypt: where its clear ice goes, how far it carries whoever rolls or charges, and how each of its three
 * monsters fights.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { describe, expect, test } from "vitest";

import type { Game } from "../../engine";
import type { RoomWorld } from "../../world/types";

import { createFight, firstFoe, run, wound } from "../../../../test/foes";
import { mindOf } from "../../foes/mind";
import { CAST } from "../../foes/parties";
import { createFloor } from "../../world/dungeon";
import { TILE } from "../../world/geometry";
import { newWorld } from "../../world/memory";
import { stratumOf } from "../../world/strata";
import { laidIn } from "../style";

import type { Patches } from "./patches";

import { layPatches } from "./patches";
import { CRYPT } from "./style";

/** Covers the floor of a fight with ice, from wall to wall or in none of it. */
function onIce(game: Game, isIcy: boolean): Game {
	let rows = game.room.tiles.map((row) => (isIcy ? "x" : ".").repeat(row.length));
	let laid: Patches = { rows };
	game.room.world = {
		style: "crypt",
		detail: { style: "crypt", laid, spent: [] },
		rules: [],
		ground: game.room.tiles.map((row) => ".".repeat(row.length)),
		kind: "combat",
		harshness: 0,
		slits: [],
		fixtures: [],
		shut: false,
		boss: null,
	} as unknown as RoomWorld;
	return game;
}

/** The first floor a seed dresses as the crypt. */
function floorOf(seed: number): number {
	let world = newWorld({ seed, run: "a" });
	for (let floor = 1; floor <= 75; floor++)
		if (stratumOf(seed, floor, world).style === "crypt") return floor;
	throw new Error("Every seed has its crypt");
}

describe("the clear ice", () => {
	test("covers free floor only, away from the doors and whatever is used", () => {
		let laid = 0;
		for (let seed = 1; seed <= 12; seed++) {
			let floor = floorOf(seed) + 1;
			let world = newWorld({ seed, run: "a" });
			for (let room of createFloor(seed, { cast: CAST, day: 1, floor, world })) {
				let ice = laidIn(room, CRYPT);
				if (ice === null) continue;
				laid++;
				for (let [y, row] of ice.rows.entries())
					for (let [x, tile] of Array.from(row).entries()) {
						if (tile !== "x") continue;
						expect(room.tiles[y]![x]).toBe(".");
						let at = { x: (x + 0.5) * TILE, y: (y + 0.5) * TILE };
						for (let used of [...room.fixtures, ...room.world!.fixtures])
							expect(Math.hypot(used.x - at.x, used.y - at.y)).toBeGreaterThan(24);
					}
			}
		}
		expect(laid).toBeGreaterThan(20);
	});

	test("is left out of a room with too little free floor", () => {
		let sizes = { count: [2, 3], wide: [2, 4], tall: [1, 2], fewest: 8 } as const;
		let free = ["xxxx", "x..x", "xxxx"];
		for (let seed = 1; seed < 9; seed++)
			expect(layPatches({ free }, createRandom(seed), sizes)).toBeNull();
	});

	test("carries a roll farther, and changes nothing for whoever walks", () => {
		let far = (isIcy: boolean, dodge: boolean) => {
			let foe = { species: "skeleton", at: { x: 280, y: 60 } } as const;
			let game = onIce(createFight([foe]), isIcy);
			run(game, 0.3, { controls: { move: { x: -1, y: 0 }, dodge } });
			return 160 - game.hero.x;
		};
		expect(far(true, true)).toBeGreaterThan(far(false, true) * 1.3);
		expect(far(false, false)).toBeGreaterThan(5);
		expect(far(true, false)).toBeCloseTo(far(false, false), 5);
	});

	test("carries a wolf past its leap as well", () => {
		let far = (isIcy: boolean) => {
			let game = onIce(createFight([{ species: "ice-wolf", at: { x: 60, y: 165 } }]), isIcy);
			let foe = firstFoe(game);
			Object.assign(game.hero, { x: 160, y: 70 });
			foe.action = { kind: "charge", time: 0, aim: { x: 1, y: 0 }, struck: true, move: "bite" };
			run(game, 0.25);
			return foe.x - 60;
		};
		expect(far(true)).toBeGreaterThan(far(false) * 1.4);
	});
});

describe("the frozen knight", () => {
	/** A knight waiting for a blow, with the character in front of him. */
	function waiting(): Game {
		let game = createFight([{ species: "frozen-knight", at: { x: 160, y: 130 } }], { awake: true });
		let foe = firstFoe(game);
		foe.facing = "down";
		foe.action = { kind: "act", time: 0, length: 1.3, move: "cold-guard", aim: { x: 0, y: 1 } };
		return game;
	}

	test("turns aside a blow from the front while he waits, and answers it", () => {
		let game = waiting();
		game.strikeFoe(firstFoe(game), {
			power: 1,
			direction: { x: 0, y: -1 },
			damage: "slash",
		});
		expect(firstFoe(game).action).toMatchObject({ kind: "windup", move: "cold-answer" });
		expect(firstFoe(game).shield).toBe(1);
	});

	test.each(["blunt", "fire"] as const)("is caught open by %s, which cracks his ice", (damage) => {
		let game = waiting();
		let foe = firstFoe(game);
		game.strikeFoe(foe, { power: 0.1, direction: { x: 0, y: -1 }, damage });
		expect(foe.action.kind).toBe("stagger");
		expect(foe.shield).toBeLessThan(0.6);
		for (let blow = 0; blow < 2; blow++) {
			foe.action = { kind: "rest", time: 0, length: 9 };
			game.strikeFoe(foe, { power: 0.1, direction: { x: 0, y: -1 }, damage });
		}
		expect(foe.shield).toBe(0);
		expect(run(game, 0.1)).toContain("shattered");
	});
});

describe("the haunted sword", () => {
	test("flies straight until it sticks in a wall, and stays there open", () => {
		let game = createFight([{ species: "haunted-sword", at: { x: 160, y: 60 } }], { awake: true });
		let foe = firstFoe(game);
		run(game, 9, { until: () => foe.action.kind === "charge" });
		game.hero.x = foe.x > 160 ? 40 : 280;
		run(game, 3, { until: () => foe.action.kind === "stagger" });
		expect(foe.action).toMatchObject({ kind: "stagger", length: 1.5 });
		let { x, y } = foe;
		run(game, 1);
		expect(Math.hypot(foe.x - x, foe.y - y)).toBeLessThan(2);
	});
});

describe("the banshee", () => {
	/** A banshee about to scream, with the character at a distance from her. */
	function screaming(far: number, others: { x: number; y: number }[] = []): Game {
		let game = createFight(
			[
				{ species: "banshee", at: { x: 160, y: 120 } },
				...others.map((at) => ({ species: "skeleton" as const, at })),
			],
			{ at: { x: 160, y: 120 + far } },
		);
		let foe = firstFoe(game);
		foe.action = { kind: "act", time: 0, length: 1.1, move: "banshee-scream", aim: { x: 0, y: 1 } };
		return game;
	}

	test("her scream reaches those near before those far, and hurts once", () => {
		let hitAt = (far: number) => {
			let game = screaming(far);
			let time = 0;
			for (
				;
				time < 1.1 && game.hero.wounds === 0 && game.hero.armor?.condition !== 0;
				time += 1 / 60
			) {
				let kinds = run(game, 1 / 60);
				if (kinds.includes("wounded") || kinds.includes("stopped")) break;
			}
			return time;
		};
		expect(hitAt(20)).toBeLessThan(0.4);
		expect(hitAt(56)).toBeGreaterThan(0.45);
		let kinds = run(screaming(40), 1.1);
		expect(kinds.filter((kind) => kind === "wounded" || kind === "stopped")).toHaveLength(1);
	});

	test("the ring wakes who sleeps and lends its fury to those awake", () => {
		let game = screaming(56, [{ x: 220, y: 120 }]);
		let other = game.room.foes[1]!;
		other.facing = "right";
		run(game, 1);
		expect(other.action.kind).not.toBe("idle");
		expect(mindOf(other).roused).toBeGreaterThan(0);
	});

	test("a wound cuts it short, ring and all", () => {
		let game = screaming(56);
		let foe = firstFoe(game);
		foe.life = 3;
		run(game, 0.3);
		expect(mindOf(foe).marks).toHaveLength(1);
		wound(game, foe);
		run(game, 0.9);
		expect(mindOf(foe).marks).toHaveLength(0);
		expect(game.hero.wounds).toBe(0);
	});
});
