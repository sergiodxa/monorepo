/**
 * The Cursed Castle, played through the steps of the game: its chandeliers and what each of its monsters does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Game } from "../../engine";
import type { Foe, Vector } from "../../types";
import type { RoomWorld } from "../../world/types";

import { createFight, firstFoe, run, wound } from "../../../../test/foes";
import { floorWearing } from "../../../../test/styled-floors";
import { mindOf } from "../../foes/mind";
import { CAST } from "../../foes/parties";
import { isEmptyHanded } from "../../foes/throws";
import { createFloor } from "../../world/dungeon";
import { newWorld } from "../../world/memory";
import { laidIn } from "../style";

import type { Chandeliers } from "./chandeliers";

import { CHANDELIERS, chandelierState } from "./chandeliers";
import { SMOKE } from "./dark-mage";
import { CASTLE } from "./style";
import { BLOOD } from "./vampire";

/** Hangs one chandelier over a place of the room of a fight. */
function hangOver(game: Game, at: Vector): Chandeliers {
	let laid: Chandeliers = { things: [at] };
	game.room.world = {
		style: "castle",
		detail: { style: "castle", laid, spent: [] },
		rules: [],
		ground: game.room.tiles.map((row) => ".".repeat(row.length)),
		kind: "combat",
		harshness: 0,
		slits: [],
		fixtures: [],
		shut: false,
		boss: null,
	} as unknown as RoomWorld;
	return laid;
}

/** The numbers of the chandeliers already used in the room. */
function spentIn(game: Game): number[] {
	return game.room.world!.detail!.spent;
}

/** What is left of the character's body and armor, as one number that drops with each blow. */
function healthOf({ hero }: Game): number {
	return hero.armor.condition - hero.wounds;
}

describe("the chandeliers", () => {
	test("hang in most rooms of the castle, away from each other", () => {
		let world = newWorld({ seed: 5, run: "a" });
		let floor = floorWearing("castle", 5);
		let laid = createFloor(5, { cast: CAST, floor, world }).flatMap((room) => {
			let hung = laidIn(room, CASTLE);
			return hung === null ? [] : [hung];
		});
		expect(laid.length).toBeGreaterThan(2);
		for (let { things } of laid) {
			expect(things.length).toBeGreaterThan(0);
			for (let [index, one] of things.entries())
				for (let other of things.slice(index + 1))
					expect(Math.hypot(one.x - other.x, one.y - other.y)).toBeGreaterThan(48);
		}
	});

	test("creak and then fall on whoever stays under them, once", () => {
		let game = createFight([], { at: { x: 160, y: 130 } });
		let laid = hangOver(game, { x: 160, y: 130 });
		let whole = healthOf(game);
		run(game, CHANDELIERS.creaks - 0.1);
		expect(chandelierState(laid, spentIn(game), 0)).toBe("creaking");
		expect(healthOf(game)).toBe(whole);
		run(game, 0.5);
		expect(chandelierState(laid, spentIn(game), 0)).toBe("broken");
		let left = healthOf(game);
		expect(left).toBeLessThan(whole);
		game.hero.safe = 0;
		run(game, 3);
		expect(healthOf(game)).toBe(left);
	});

	test("give time to walk out from under them", () => {
		let game = createFight([], { at: { x: 160, y: 130 } });
		hangOver(game, { x: 160, y: 130 });
		let whole = healthOf(game);
		run(game, 1.4, { controls: { move: { x: 0, y: 1 } } });
		expect(spentIn(game)).toEqual([0]);
		expect(healthOf(game)).toBe(whole);
	});

	test("fall on an enemy the same", () => {
		let game = createFight([{ species: "oni", at: { x: 160, y: 80 } }]);
		hangOver(game, { x: 160, y: 80 });
		let oni = firstFoe(game);
		run(game, 2, {
			until: () => {
				Object.assign(oni, { x: 160, y: 80 });
				return oni.armor.condition < 1 || oni.life < 2 || oni.shield! < 1;
			},
		});
		expect(oni.armor.condition + oni.life + oni.shield!).toBeLessThan(4);
	});

	test("come loose with a blow, and stay broken for the rest of the trip", () => {
		let game = createFight([], { at: { x: 160, y: 150 } });
		let laid = hangOver(game, { x: 160, y: 132 });
		run(game, 0.5, { controls: { right: true } });
		expect(spentIn(game)).toEqual([0]);
		run(game, 2);
		expect(chandelierState({ things: [...laid.things] }, spentIn(game), 0)).toBe("broken");
	});
});

/** Runs a fight until the character is hit, or some seconds pass. */
function untilHit(game: Game, seconds: number): void {
	let whole = healthOf(game);
	run(game, seconds, { until: () => healthOf(game) < whole });
}

describe("a vampire", () => {
	test("gets life back with a blow that lands", () => {
		let game = createFight([{ species: "vampire", at: { x: 160, y: 110 } }], { awake: true });
		let vampire = firstFoe(game);
		vampire.life = 1;
		untilHit(game, 12);
		run(game, 0.1);
		expect(vampire.life).toBeCloseTo(1 + BLOOD.gives, 5);
	});

	test("gets nothing from one that was dodged", () => {
		let game = createFight([{ species: "vampire", at: { x: 160, y: 110 } }], { awake: true });
		let vampire = firstFoe(game);
		vampire.life = 1.2;
		run(game, 8, {
			until: () => {
				game.hero.safe = 1;
				return false;
			},
		});
		expect(vampire.life).toBeCloseTo(1.2, 5);
	});

	test("turns to mist once when badly hurt, out of reach until it takes shape where its sign is", () => {
		let game = createFight([{ species: "vampire", at: { x: 160, y: 110 } }], { awake: true });
		let vampire = firstFoe(game);
		wound(game, vampire);
		run(game, 3, { until: () => mindOf(vampire).hidden });
		expect(mindOf(vampire).hidden).toBe(true);
		let [sign] = mindOf(vampire).marks;
		let { life } = vampire;
		wound(game, vampire);
		expect(vampire.life).toBe(life);
		run(game, 3, { until: () => !mindOf(vampire).hidden });
		expect(Math.hypot(vampire.x - sign!.x, vampire.y - sign!.y)).toBeLessThan(16);
		run(game, 4, { until: () => mindOf(vampire).hidden });
		expect(mindOf(vampire).hidden).toBe(false);
	});
});

describe("an empty armor", () => {
	test("throws its gauntlet, which comes back to it", () => {
		let game = createFight([{ species: "empty-armor", at: { x: 160, y: 80 } }], { awake: true });
		let armor = firstFoe(game);
		run(game, 6, { until: () => isEmptyHanded(game.room, armor) });
		expect(isEmptyHanded(game.room, armor)).toBe(true);
		run(game, 4, { until: () => !isEmptyHanded(game.room, armor) });
		expect(isEmptyHanded(game.room, armor)).toBe(false);
	});

	test("pushes away whoever comes close, and only without its gauntlet", () => {
		let game = createFight([{ species: "empty-armor", at: { x: 160, y: 110 } }], {
			awake: true,
			at: { x: 160, y: 136 },
		});
		let armor = firstFoe(game);
		let pushes: boolean[] = [];
		run(game, 14, {
			until: () => {
				let { action } = armor;
				if (action.kind === "windup" && action.move === "armor-push" && action.time < 0.03)
					pushes.push(isEmptyHanded(game.room, armor));
				Object.assign(game.hero, { x: armor.x, y: armor.y + 26 });
				return false;
			},
		});
		expect(pushes.length).toBeGreaterThan(0);
		expect(pushes.every(Boolean)).toBe(true);
	});
});

describe("a headless rider", () => {
	test("rides off its aim while its head is away, and straight with it on", () => {
		let game = createFight([{ species: "headless-rider", at: { x: 60, y: 110 } }], {
			awake: true,
			at: { x: 160, y: 110 },
		});
		let rider = firstFoe(game);
		let astray = { "blind-ride": Infinity, "rider-charge": 0 };
		let seen = new Set<object>();
		run(game, 40, {
			until: () => {
				let { action } = rider;
				Object.assign(game.hero, { safe: 1, x: 160, y: 110 });
				if (action.kind !== "charge" || seen.has(action)) return false;
				seen.add(action);
				let far = Math.hypot(160 - rider.x, 110 - rider.y);
				let straight = (action.aim.x * (160 - rider.x) + action.aim.y * (110 - rider.y)) / far;
				if (action.move === "blind-ride")
					astray["blind-ride"] = Math.min(astray["blind-ride"], 1 - straight);
				if (action.move === "rider-charge")
					astray["rider-charge"] = Math.max(astray["rider-charge"], 1 - straight);
				return false;
			},
		});
		expect(astray["blind-ride"]).toBeLessThan(Infinity);
		expect(astray["blind-ride"]).toBeGreaterThan(0.1);
		expect(astray["rider-charge"]).toBeLessThan(0.1);
	});
});

describe("a dark mage", () => {
	test("goes up in smoke when somebody comes close, and comes out away from them", () => {
		let game = createFight([{ species: "dark-mage", at: { x: 160, y: 110 } }], {
			awake: true,
			at: { x: 160, y: 110 + SMOKE.near - 6 },
		});
		let mage = firstFoe(game);
		run(game, 1, { until: () => mindOf(mage).hidden });
		expect(mindOf(mage).hidden).toBe(true);
		expect(mindOf(mage).marks.map(({ isWay }) => isWay)).toEqual([true]);
		run(game, 2, { until: () => !mindOf(mage).hidden });
		expect(Math.hypot(mage.x - game.hero.x, mage.y - game.hero.y)).toBeGreaterThan(SMOKE.near);
	});

	test("lets two bolts go, one after the other", () => {
		let game = createFight([{ species: "dark-mage", at: { x: 160, y: 80 } }], { awake: true });
		run(game, 6, { until: () => game.arrows.length > 0 });
		expect(game.arrows).toHaveLength(1);
		run(game, 1, { until: () => game.arrows.length > 1 });
		expect(game.arrows.map(({ look }) => look)).toEqual(["gloom", "gloom"]);
	});
});

test("a spellbook reads its three pages in turn, each open before its shot", () => {
	let game = createFight([{ species: "spell-book", at: { x: 160, y: 100 } }], { awake: true });
	let book = firstFoe(game);
	let read: { page: number; look: string | undefined }[] = [];
	let known = new Set<object>();
	run(game, 14, {
		until: () => {
			game.hero.safe = 1;
			for (let arrow of game.arrows) {
				if (known.has(arrow)) continue;
				known.add(arrow);
				read.push({ page: pageOf(book), look: arrow.look });
			}
			return read.length >= 4;
		},
	});
	let pages = ["fire", "ice", "wind"];
	expect(read.length).toBeGreaterThanOrEqual(4);
	expect(read.map(({ look }) => look)).toEqual(read.map(({ page }) => pages[page]));
	expect(new Set(read.map(({ page }) => page)).size).toBe(3);
});

/** The page a book is open at. */
function pageOf(book: Foe): number {
	return mindOf(book).phase;
}
