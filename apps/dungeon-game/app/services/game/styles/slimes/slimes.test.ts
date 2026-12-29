/**
 * The slimes, played through the steps of the game: halves that grow back, and what each variant adds to that.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Game } from "../../engine";
import type { Foe, FoeSpecies, Room } from "../../types";

import { createFight, firstFoe, run, wound } from "../../../../test/foes";
import { enterRoom } from "../../below";
import { isHolding } from "../../foes/grip";
import { mindOf } from "../../foes/mind";
import { CAST } from "../../foes/parties";
import { SPECIES } from "../../foes/species";
import { speedOf } from "../../foes/state";
import { ATTRIBUTES } from "../../progress";
import { createFloor } from "../../world/dungeon";
import { leave } from "../../world/leavings";
import { newWorld } from "../../world/memory";
import { stratumOf } from "../../world/strata";

import { crystalsOn, isCold, pollenOn, secondsLeft } from "./craft";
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

describe("a wine slime", () => {
	test("makes a half of itself whole with a blow that lands", () => {
		let game = createFight([{ species: "wine-slime", at: { x: 160, y: 130 } }], { awake: true });
		hit(game, firstFoe(game), "blunt");
		expect(game.room.foes.map(({ isSmall }) => isSmall)).toEqual([true, true]);
		run(game, REGROWTH.after - 1, {
			until: () => game.room.foes.some(({ isSmall }) => isSmall !== true),
		});
		expect(game.room.foes.some(({ isSmall }) => isSmall !== true)).toBe(true);
	});

	test("stays in halves when none of its blows land", () => {
		let game = createFight([{ species: "wine-slime", at: { x: 160, y: 130 } }], { awake: true });
		hit(game, firstFoe(game), "blunt");
		run(game, REGROWTH.after - 1, {
			until: () => {
				game.hero.safe = 1;
				return false;
			},
		});
		expect(game.room.foes.map(({ isSmall }) => isSmall)).toEqual([true, true]);
	});
});

test("an indigo slime shakes the floor around it where it lands, after a warning", () => {
	let game = createFight([{ species: "indigo-slime", at: { x: 160, y: 130 } }], { awake: true });
	let slime = firstFoe(game);
	run(game, 8, {
		until: () => {
			game.hero.safe = 1;
			return (game.room.bursts?.length ?? 0) > 0;
		},
	});
	expect(slime.action.kind).toBe("rest");
	let [burst] = game.room.bursts!;
	expect(burst!.lands).toBeGreaterThan(0.4);
	Object.assign(game.hero, { safe: 0, x: burst!.x + 12, y: burst!.y });
	let whole = game.hero.armor.condition - game.hero.wounds;
	run(game, 0.6);
	expect(game.hero.armor.condition - game.hero.wounds).toBeLessThan(whole);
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

test("a pink slime lets out pollen where it lands, which slows the character and the other foes", () => {
	let game = createFight(
		[
			{ species: "pink-slime", at: { x: 160, y: 120 } },
			{ species: "guard", at: { x: 60, y: 70 } },
		],
		{ at: { x: 160, y: 165 }, awake: true },
	);
	let [slime, guard] = game.room.foes as [Foe, Foe];
	run(game, 5, { until: () => pollenOn(slime) !== null });
	Object.assign(game.hero, { x: slime.x + 14, y: slime.y });
	Object.assign(guard, { x: slime.x - 16, y: slime.y });
	run(game, 0.3);
	expect(game.hero.slowed).toBeGreaterThan(0);
	expect(guard.slowed).toBeGreaterThan(0);
	run(game, 1.1);
	expect(pollenOn(slime)).toBeNull();
});

test("a sky slime goes up out of reach and comes down on the character", () => {
	let game = createFight([{ species: "sky-slime", at: { x: 160, y: 80 } }], { awake: true });
	let slime = firstFoe(game);
	run(game, 5, { until: () => slime.mind?.hidden === true });
	hit(game, slime, "slash");
	expect(game.room.foes).toEqual([slime]);
	run(game, 2, { until: () => slime.mind?.hidden === false });
	expect(Math.hypot(slime.x - game.hero.x, slime.y - game.hero.y)).toBeLessThan(30);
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

/** A slime right after it comes down from a hop, beside the character or away from them. */
function landing(species: FoeSpecies, at = { x: 160, y: 120 }, from = { x: 260, y: 170 }): Game {
	let game = createFight([{ species, at }], { at: from, awake: true });
	let slime = firstFoe(game);
	slime.action = {
		kind: "charge",
		time: 0,
		aim: { x: 0, y: 1 },
		struck: true,
		move: SPECIES[species].moves[0]!.id,
	};
	return game;
}

describe("what a slime leaves where it hops", () => {
	test.each([
		["purple-slime", "venom"],
		["red-slime", "fire"],
	] as const)("a %s leaves %s behind it", (species, kind) => {
		let game = landing(species);
		run(game, 0.2);
		expect(mindOf(firstFoe(game)).marks.map((mark) => mark.kind)).toContain(kind);
	});

	test("a black one leaves a shadow, which takes the light of whoever goes in", () => {
		let game = landing("black-slime");
		run(game, 1, { until: () => game.room.leavings !== undefined });
		expect(game.room.leavings).toMatchObject([{ kind: "shade" }]);
	});

	test("a turquoise one pushes whoever is near with a wave", () => {
		let game = landing("turquoise-slime", { x: 160, y: 80 }, { x: 160, y: 160 });
		let { y } = game.hero;
		run(game, 1.1);
		expect(Math.abs(game.hero.y - y)).toBeGreaterThan(4);
	});

	test("the one of the dragons goes through three breaths, one after another", () => {
		let game = createFight([{ species: "shifting-slime", at: { x: 60, y: 60 } }], {
			at: { x: 280, y: 180 },
		});
		let phases = new Set<number>();
		run(game, 19, {
			until: () => {
				phases.add(mindOf(firstFoe(game)).phase);
				return false;
			},
		});
		expect(phases).toEqual(new Set([0, 1, 2]));
	});
});

test("an orange slime bursts in spores as it splits, and its halves do not", () => {
	let game = createFight([{ species: "orange-slime", at: { x: 160, y: 80 } }]);
	hit(game, firstFoe(game), "slash");
	expect(game.room.bursts).toMatchObject([{ kind: "venom" }]);
	run(game, 1);
	hit(game, firstFoe(game), "slash");
	expect(game.room.bursts).toEqual([]);
});

test("a silk slime sticks to whoever it reaches, until they roll", () => {
	let game = createFight([{ species: "silk-slime", at: { x: 160, y: 96 } }], {
		at: { x: 160, y: 122 },
		awake: true,
	});
	let slime = firstFoe(game);
	run(game, 6, { until: () => isHolding(slime) });
	expect(isHolding(slime)).toBe(true);
	run(game, 0.5);
	expect(game.hero.slowed).toBeGreaterThan(0);
	expect(isHolding(slime)).toBe(true);
	run(game, 0.1, { controls: { dodge: true, move: { x: 1, y: 0 } } });
	run(game, 0.3);
	expect(isHolding(slime)).toBe(false);
	expect(slime.action.kind).toBe("rest");
});

test("the halves of a blue slime grow back sooner in water", () => {
	/** The seconds a half takes to grow back, on dry floor or in a puddle. */
	function regrowth(isWet: boolean): number {
		let game = createFight([{ species: "blue-slime", at: { x: 60, y: 70 } }], {
			at: { x: 280, y: 170 },
		});
		hit(game, firstFoe(game), "slash");
		let half = firstFoe(game);
		if (isWet) leave(game.room, { kind: "puddle", x: 160, y: 120, radius: 400, lasts: 60 });
		let steps = 0;
		run(game, 30, { until: () => (steps++, half.isSmall !== true) });
		return steps;
	}
	expect(regrowth(true)).toBeLessThan(regrowth(false) / 2);
});

test("a coral slime splits in three", () => {
	let game = createFight([{ species: "coral-slime", at: { x: 160, y: 80 } }]);
	hit(game, firstFoe(game), "slash");
	expect(game.room.foes).toHaveLength(3);
});

test("a lava slime gets hard as it cools, for an edge but not for a blunt weapon", () => {
	/** Whether a blow gets through some seconds after it came up. */
	function isReached(seconds: number, damage: "blunt" | "slash"): boolean {
		let game = createFight([{ species: "lava-slime", at: { x: 60, y: 70 } }], {
			at: { x: 280, y: 170 },
		});
		let slime = firstFoe(game);
		run(game, seconds);
		expect(isCold(slime)).toBe(seconds > 4.5);
		hit(game, slime, damage);
		return !game.room.foes.includes(slime);
	}
	expect(isReached(0.1, "slash")).toBe(true);
	expect(isReached(5, "slash")).toBe(false);
	expect(isReached(5, "blunt")).toBe(true);
});

test("a bronze slime stops an edge from the front, and nothing else", () => {
	/** Whether a blow of a type that goes that way reaches it while it looks down. */
	function isReached(damage: "blunt" | "ice" | "slash", way: 1 | -1): boolean {
		let game = createFight([{ species: "bronze-slime", at: { x: 160, y: 80 } }]);
		let slime = firstFoe(game);
		slime.facing = "down";
		game.strikeFoe(slime, { power: 1e9, direction: { x: 0, y: way }, damage });
		return !game.room.foes.includes(slime);
	}
	expect(isReached("slash", -1)).toBe(false);
	expect(isReached("slash", 1)).toBe(true);
	expect(isReached("blunt", -1)).toBe(true);
	expect(isReached("ice", -1)).toBe(true);
});

test("silver slimes run faster the more of them there are", () => {
	let alone = createFight(["silver-slime"]);
	let pack = createFight(["silver-slime", "silver-slime", "silver-slime"]);
	for (let game of [alone, pack]) run(game, 0.1);
	expect(speedOf(firstFoe(pack))).toBeGreaterThan(speedOf(firstFoe(alone)));
});
