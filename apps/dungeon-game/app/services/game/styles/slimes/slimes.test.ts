/**
 * The slimes, played through the steps of the game: halves that grow back, and what each variant adds to that.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Game } from "../../engine";
import type { Foe, Room } from "../../types";

import { createFight, firstFoe, run, wound } from "../../../../test/foes";
import { enterRoom } from "../../below";
import { CAST } from "../../foes/parties";
import { ATTRIBUTES } from "../../progress";
import { createFloor } from "../../world/dungeon";
import { newWorld } from "../../world/memory";
import { stratumOf } from "../../world/strata";

import { crystalsOn, secondsLeft } from "./craft";
import { GOLDEN, placeGolden } from "./golden";
import { SLIME_OF } from "./groups";
import { REGROWTH } from "./slime";

/** Lands a clean hit of a type of damage. */
function hit(game: Game, foe: Foe, damage: "blunt" | "ice" | "light" | "slash"): void {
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

describe("a yellow slime", () => {
	/** Whether a cut of an iron sword at a slime in that moment is answered. */
	function cut(action: "hunt" | "rest"): boolean {
		let game = createFight([{ species: "yellow-slime", at: { x: 168, y: 100 } }], {
			at: { x: 168, y: 118 },
			awake: true,
		});
		let slime = firstFoe(game);
		slime.action =
			action === "rest" ? { kind: "rest", time: 0, length: 1 } : { kind: "hunt", time: 0 };
		game.strikeFoe(slime, {
			power: 0.1,
			direction: { x: 0, y: -1 },
			damage: "slash",
			hand: "right",
		});
		return game.hero.safe > 0;
	}

	test("gives its charge back through metal, except while it rests after a hop", () => {
		expect(cut("hunt")).toBe(true);
		expect(cut("rest")).toBe(false);
	});
});

test("a gray slime leaves the skeleton it had inside, once", () => {
	let game = createFight([{ species: "gray-slime", at: { x: 160, y: 80 } }]);
	hit(game, firstFoe(game), "light");
	expect(game.room.foes.map(({ species }) => species)).toEqual(["skeleton"]);
	expect(firstFoe(game).isSpawned).toBe(true);
});

describe("a crystal slime", () => {
	test("stops two cuts with its crystals", () => {
		let game = createFight([{ species: "crystal-slime", at: { x: 160, y: 80 } }], { awake: true });
		let slime = firstFoe(game);
		expect(crystalsOn(slime)).toBe(2);
		hit(game, slime, "slash");
		hit(game, slime, "slash");
		expect(crystalsOn(slime)).toBe(0);
		expect(game.room.foes).toEqual([slime]);
		hit(game, slime, "slash");
		expect(game.room.foes).not.toEqual([slime]);
	});

	test("breaks whole to a blunt blow, and leaves more crystals than the others", () => {
		let left = (species: "crystal-slime" | "slime", damage: "blunt" | "ice") => {
			let game = createFight([{ species, at: { x: 160, y: 80 } }]);
			hit(game, firstFoe(game), damage);
			expect(game.room.foes).toEqual([]);
			return game.room.crystals.length;
		};
		expect(left("crystal-slime", "blunt")).toBeGreaterThan(left("slime", "ice"));
	});
});

test("a sand slime splashes where it meets a wall, and is left dizzy", () => {
	let game = createFight([{ species: "sand-slime", at: { x: 160, y: 160 } }], {
		at: { x: 160, y: 60 },
		awake: true,
	});
	let slime = firstFoe(game);
	run(game, 6, { until: () => slime.action.kind === "charge" });
	game.hero.x = 260;
	run(game, 2, { until: () => (game.room.bursts?.length ?? 0) > 0 });
	expect(game.room.bursts).toHaveLength(1);
	expect(slime.action.kind).toBe("stagger");
});

test("a brown slime goes under the floor and comes up where the character is", () => {
	let game = createFight([{ species: "brown-slime", at: { x: 80, y: 80 } }], { awake: true });
	let slime = firstFoe(game);
	run(game, 12, { until: () => slime.action.kind === "rest" });
	expect(Math.hypot(slime.x - game.hero.x, slime.y - game.hero.y)).toBeLessThan(30);
});

describe("a golden slime", () => {
	test("never attacks, flees and sinks once its time is over", () => {
		let game = createFight([{ species: "golden-slime", at: { x: 160, y: 90 } }], { awake: true });
		let slime = firstFoe(game);
		expect(secondsLeft(slime)).toBe(20);
		let far = Math.hypot(slime.x - game.hero.x, slime.y - game.hero.y);
		run(game, 2);
		expect(Math.hypot(slime.x - game.hero.x, slime.y - game.hero.y)).toBeGreaterThan(far);
		run(game, 19);
		expect(game.room.foes).toEqual([]);
		expect(game.hero.wounds).toBe(0);
	});

	test("teaches every attribute a good deal to whoever catches it", () => {
		let game = createFight([{ species: "golden-slime", at: { x: 160, y: 90 } }], { awake: true });
		let before = { ...game.progress.pending };
		hit(game, firstFoe(game), "ice");
		expect(game.room.foes).toEqual([]);
		for (let name of ATTRIBUTES)
			expect(game.progress.pending[name] - before[name]).toBeGreaterThan(10);
	});

	test("is announced as the character comes into its room", () => {
		let game = createFight(["golden-slime"]);
		game.takeEvents();
		enterRoom(game);
		expect(game.takeEvents().filter(({ kind }) => kind === "golden")).toHaveLength(1);
	});

	test("turns up now and then, and leaves the rest of the floor as it was", () => {
		let world = newWorld({ seed: 7, run: "a" });
		let found = 0;
		for (let day = 1; day <= 200; day++) {
			let rooms: Room[] = createFloor(7, { cast: CAST, floor: 8, day: 1, world });
			let before = JSON.stringify(rooms);
			placeGolden(7, { day }, { floor: 8, rooms });
			let golden = rooms.flatMap(({ foes }) =>
				foes.filter(({ species }) => species === "golden-slime"),
			);
			found += golden.length;
			for (let room of rooms) room.foes = room.foes.filter((foe) => !golden.includes(foe));
			expect(JSON.stringify(rooms)).toBe(before);
		}
		expect(found / 200).toBeGreaterThan(GOLDEN.chance / 3);
		expect(found / 200).toBeLessThan(GOLDEN.chance * 3);
	});
});

test("a floor has no slime but the green one and the one of its style", () => {
	for (let floor = 1; floor <= 75; floor++) {
		let stratum = stratumOf(3, floor, newWorld({ seed: 3, run: "a" }));
		let slimes = CAST.partiesOf(stratum, floor)
			.flatMap(({ species }) => species)
			.filter((one) => one.endsWith("slime"));
		let own = SLIME_OF[stratum.style];
		for (let one of slimes) expect(["slime", own]).toContain(one);
	}
});
