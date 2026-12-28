/**
 * What only the catacombs do, played through the steps of the game: slabs that raise their ribs, ghouls that smell wounds,
 * hands that hold on, a fall nothing stops and bones that take a blow.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Game } from "../../engine";
import type { Foe } from "../../types";
import type { RoomWorld } from "../../world/types";

import { createFight, firstFoe, run, wound } from "../../../../test/foes";
import { isHolding } from "../../foes/grip";
import { signalOf, speedOf } from "../../foes/state";

import type { BoneSlabs } from "./bone-slabs";

import { hasBones } from "./bone-shield";
import { BONE_SLABS, slabState } from "./bone-slabs";

/** Lands a clean hit of a type of damage. */
function hit(game: Game, foe: Foe, damage: "ice" | "slash" | "blunt"): void {
	game.strikeFoe(foe, { power: 1e9, direction: { x: 0, y: -1 }, damage });
}

/** Whether something reached somebody among what a stretch of a fight told, through the armor or not. */
function isReached(kinds: ReadonlyArray<string>): boolean {
	return ["blocked", "stopped", "wounded", "broken"].some((kind) => kinds.includes(kind));
}

/** A room with one slab under the character. */
function onSlab(...foes: Parameters<typeof createFight>[0]): { game: Game; laid: BoneSlabs } {
	let game = createFight(foes, { at: { x: 168, y: 120 } });
	let laid: BoneSlabs = { things: [{ x: 168, y: 120 }] };
	game.room.world = {
		style: "catacombs",
		detail: { style: "catacombs", laid, spent: [] },
		rules: [],
		ground: game.room.tiles.map((row) => ".".repeat(row.length)),
		kind: "combat",
		harshness: 0,
		slits: [],
		fixtures: [],
		shut: false,
		boss: null,
	} as unknown as RoomWorld;
	return { game, laid };
}

describe("a slab of bones", () => {
	test("shakes first, wounds whoever is still there, and waits again after a while", () => {
		let { game, laid } = onSlab();
		let before = run(game, BONE_SLABS.rattles - 0.1);
		expect(slabState(laid, 0)).toBe("rattling");
		expect(isReached(before)).toBe(false);
		let kinds = run(game, 0.2);
		expect(slabState(laid, 0)).toBe("up");
		expect(isReached(kinds)).toBe(true);
		game.hero.x = 60;
		run(game, BONE_SLABS.again);
		expect(slabState(laid, 0)).toBe("still");
	});

	test("reaches nobody who left in time", () => {
		let { game } = onSlab();
		run(game, 0.1);
		let kinds = run(game, 1.5, { controls: { move: { x: -1, y: 0 } } });
		expect(isReached(kinds)).toBe(false);
	});
});

describe("a ghoul", () => {
	test("runs faster after somebody with more wounds", () => {
		let speeds = [0, 2, 4].map((wounds) => {
			let game = createFight([{ species: "ghoul", at: { x: 160, y: 60 } }], { awake: true });
			game.hero.wounds = wounds;
			run(game, 0.1);
			return speedOf(firstFoe(game));
		});
		expect(speeds[1]).toBeGreaterThan(speeds[0]!);
		expect(speeds[2]).toBeGreaterThan(speeds[1]!);
	});
});

describe("a crawling hand", () => {
	/** A hand that has just grabbed the character. */
	function grabbed(): { game: Game; hand: Foe } {
		let game = createFight([{ species: "crawling-hand", at: { x: 168, y: 100 } }], {
			at: { x: 168, y: 130 },
			awake: true,
		});
		let hand = firstFoe(game);
		run(game, 12, { until: () => isHolding(hand) });
		return { game, hand };
	}

	test("holds on and slows whoever it grabbed", () => {
		let { game, hand } = grabbed();
		expect(isHolding(hand)).toBe(true);
		run(game, 0.5, { controls: { move: { x: -1, y: 0 } } });
		expect(game.hero.slowed).toBeGreaterThan(0);
		expect(Math.hypot(hand.x - game.hero.x, hand.y - game.hero.y)).toBeLessThan(14);
	});

	test("lets go after a roll", () => {
		let { game, hand } = grabbed();
		run(game, 0.4);
		run(game, 0.2, { controls: { move: { x: -1, y: 0 }, dodge: true } });
		expect(isHolding(hand)).toBe(false);
	});

	test("lets go after a while on its own", () => {
		let { game, hand } = grabbed();
		run(game, 3);
		expect(isHolding(hand)).toBe(false);
	});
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
