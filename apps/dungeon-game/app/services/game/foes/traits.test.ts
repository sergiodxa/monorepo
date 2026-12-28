/**
 * What the traits of a champion do in a fight, played step by step: each one changes it, each can be
 * seen coming, and each has an answer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { describe, expect, test } from "vitest";

import type { Fighter } from "../../../test/foes";
import type { Game } from "../engine";
import type { Foe } from "../types";

import { createFight, firstFoe, run, wound } from "../../../test/foes";
import { ScriptedPlayer } from "../../../test/scripted-player";
import { NOTICE_TIME, TRAITS as NUMBERS } from "../balance";
import { FACINGS } from "../combat";
import { crown } from "../world/groups";

import type { Trait } from "./traits";

import { mindOf } from "./mind";
import { canJoin, hasteOf, isWarded, pickTraits, TRAITS, traitsOn } from "./traits";

/** A champion with some traits, already after the character. */
function champion(traits: Trait[], others: Fighter[] = [], at = { x: 160, y: 120 }): Game {
	let game = createFight([{ species: "skeleton", strong: true, at }, ...others], { awake: true });
	crown(firstFoe(game), traits);
	return game;
}

/** Keeps a foe where it is, without attacking. */
function hold(foe: Foe, seconds = 60): void {
	foe.action = { kind: "stagger", time: 0, length: seconds, push: { x: 0, y: 0 } };
}

/** An arrow of the character's on its way up. */
function shootUp(game: Game, x: number, y: number): void {
	game.arrows.push({
		x,
		y,
		velocity: { x: 0, y: -240 },
		power: 5000,
		returned: false,
		shot: {
			hand: "right",
			weapon: "bow",
			isLast: false,
			range: 200,
			through: 0,
			struck: new Set(),
			effects: {},
		},
	});
}

describe("which traits come together", () => {
	test("a floor gives none before the fifth, one from there and two from the thirtieth", () => {
		expect([1, 4, 5, 29, 30, 80].map(traitsOn)).toEqual([0, 0, 1, 1, 2, 2]);
	});

	test("every trait comes up, and no pair without a safe answer ever does", () => {
		let seen = new Set<Trait>();
		for (let seed = 0; seed < 300; seed++) {
			let [one, other] = pickTraits(createRandom(seed), "skeleton", 2);
			expect(canJoin(one!, other!)).toBe(true);
			seen.add(one!).add(other!);
		}
		expect(seen.size).toBe(TRAITS.length);
		expect(canJoin("embers", "mirror")).toBe(false);
		expect(canJoin("shadow", "frenzy")).toBe(false);
	});

	test("one that is fixed to the floor neither burns its path nor steps through the shadows", () => {
		for (let seed = 0; seed < 100; seed++) {
			let traits = pickTraits(createRandom(seed), "turret", 2);
			expect(traits).toHaveLength(2);
			expect(traits).not.toContain("embers");
			expect(traits).not.toContain("shadow");
		}
	});
});

test("a champion shows its sign for longer, so its names can be read", () => {
	let game = createFight(["skeleton", "skeleton"]);
	crown(firstFoe(game), ["ward"]);
	game.alert();

	expect(game.room.foes.map(({ noticed }) => noticed)).toEqual([NUMBERS.named, NOTICE_TIME]);
});

describe("burst", () => {
	/** Fells the champion with the character a step away from it. */
	function fell(): Game {
		let game = champion(["burst"], [], { x: 160, y: 150 });
		firstFoe(game).life = 1;
		wound(game, firstFoe(game));
		return game;
	}

	test("it goes off a moment after the fall and hits whoever stayed", () => {
		let game = fell();
		expect(game.room.foes).toHaveLength(0);
		run(game, NUMBERS.burst.delay - 0.1);
		expect(game.hero.wounds).toBe(0);

		expect(run(game, 0.2)).toContain("slam");
		expect(game.hero.action.kind).toBe("stagger");
		expect(game.room.bursts).toEqual([]);
	});

	test("walking away is enough", () => {
		let game = fell();
		let events = run(game, NUMBERS.burst.delay + 0.2, { controls: { move: { x: 0, y: 1 } } });
		run(game, 0.1);

		expect(events).toContain("slam");
		expect(game.hero.action.kind).toBe("free");
	});
});

test("ward: hits on those around it take a part, until they are apart", () => {
	let game = champion(["ward"], [{ species: "guard", at: { x: 190, y: 120 } }]);
	let [leader, other] = game.room.foes as [Foe, Foe];
	hold(leader);
	hold(other);
	expect(isWarded(game, other)).toBe(true);
	expect(isWarded(game, leader)).toBe(false);
	let { life } = other;
	wound(game, other);
	expect(other.life).toBe(life - NUMBERS.ward.share);

	other.x = leader.x + NUMBERS.ward.radius + 20;
	wound(game, other);
	expect(other.life).toBe(0);
});

test("embers: it leaves fire where it walked, which warns before it burns and goes out", () => {
	let game = champion(["embers"], [], { x: 40, y: 70 });
	let foe = firstFoe(game);
	run(game, 1.2);
	let flames = mindOf(foe).marks.filter(({ kind }) => kind === "fire");

	expect(flames.length).toBeGreaterThan(1);
	expect(flames.every(({ lands }) => lands === NUMBERS.embers.lands)).toBe(true);
	hold(foe);
	run(game, NUMBERS.embers.lands + NUMBERS.embers.lasts + 0.1);
	expect(mindOf(foe).marks).toEqual([]);
});

describe("call", () => {
	test("badly hurt, it shows where two of its kind will come out, once", () => {
		let game = champion(["call"], [], { x: 60, y: 70 });
		let foe = firstFoe(game);
		run(game, 0.2);
		expect(mindOf(foe).rite).toBeNull();
		foe.life = 1;
		run(game, 1, { until: () => mindOf(foe).rite !== null });
		expect(mindOf(foe).rite?.spots).toHaveLength(NUMBERS.call.brings);
		run(game, NUMBERS.call.time + 0.1);

		expect(game.room.foes.map(({ species }) => species)).toEqual(Array(3).fill("skeleton"));
		expect(game.room.foes.slice(1).some(({ traits }) => traits !== undefined)).toBe(false);
		game.room.foes = [foe];
		run(game, 4);
		expect(game.room.foes).toHaveLength(1);
	});

	test("a stun in time cuts it, and a plain hit only wounds it", () => {
		let game = champion(["call"], [], { x: 60, y: 70 });
		let foe = firstFoe(game);
		foe.life = 2;
		run(game, 1, { until: () => mindOf(foe).rite !== null });
		wound(game, foe);
		run(game, 0.05);
		expect(foe.life).toBeCloseTo(1);
		expect(mindOf(foe).rite).not.toBeNull();
		game.returnHit(foe, { x: 0, y: 1 });
		foe.life = 1;
		run(game, 0.05);

		expect(mindOf(foe).rite).toBeNull();
		expect(game.room.foes).toHaveLength(1);
	});
});

test("after being thrown off balance it is steady for a moment, except during a rite", () => {
	let game = champion(["frenzy"]);
	let foe = firstFoe(game);
	wound(game, foe);
	expect(foe.action.kind).toBe("stagger");
	run(game, 2, { until: () => foe.action.kind !== "stagger" });
	wound(game, foe);
	expect(foe.life).toBe(3);
	expect(foe.action.kind).not.toBe("stagger");
	run(game, NUMBERS.steady + 0.1);
	wound(game, foe);
	expect(foe.action.kind).toBe("stagger");
});

test("frenzy: each wound makes it faster, and it stays open as long as any other", () => {
	let game = champion(["frenzy"]);
	let foe = firstFoe(game);
	expect(hasteOf(foe)).toBe(1);
	foe.life = 2;
	let once = hasteOf(foe);
	foe.life = 1;
	expect(once).toBeGreaterThan(1);
	expect(hasteOf(foe)).toBeGreaterThan(once);
	hold(foe, 1);
	expect(hasteOf(foe)).toBe(1);
	run(game, 0.9);
	expect(foe.action.kind).toBe("stagger");
});

describe("thirst", () => {
	test("a wound it gives closes one of its own, and one it already has whole gains nothing", () => {
		let game = champion(["thirst"], [], { x: 160, y: 140 });
		let foe = firstFoe(game);
		game.progress.gear.body = null;
		foe.life = 1;
		let events = run(game, 6, { until: () => game.hero.wounds > 0 });
		expect(events).toContain("drank");
		expect(foe.life).toBe(2);
		foe.life = 5;
		run(game, 6, { until: () => game.hero.wounds > 1 });
		expect(foe.life).toBe(5);
	});

	test("an attack that is blocked gives nothing", () => {
		let game = champion(["thirst"], [], { x: 160, y: 140 });
		firstFoe(game).life = 1;
		let events = run(game, 5, {
			controls: { left: true },
			until: () => game.hero.stamina < 30,
		});
		expect(events).not.toContain("drank");
		expect(firstFoe(game).life).toBe(1);
	});
});

describe("mirror", () => {
	test("an arrow at its front comes back slower, and wounds nobody but whoever waits for it", () => {
		let game = champion(["mirror"], [], { x: 160, y: 70 });
		let foe = firstFoe(game);
		foe.facing = "down";
		shootUp(game, 160, 110);
		run(game, 0.2);

		expect(foe.life).toBe(5);
		let [arrow] = game.arrows;
		expect(arrow?.shot).toBeUndefined();
		expect(arrow?.velocity.y).toBeCloseTo(NUMBERS.mirror.speed, 0);
	});

	test("an arrow from behind, or while it is open, gets through", () => {
		for (let isOpen of [true, false]) {
			let game = champion(["mirror"], [], { x: 160, y: 70 });
			let foe = firstFoe(game);
			if (isOpen) hold(foe);
			else foe.action = { kind: "charge", time: 0, aim: { x: 0, y: -1 }, struck: true };
			foe.facing = isOpen ? "down" : "up";
			shootUp(game, 160, 80);
			run(game, 0.15);
			expect(foe.life).toBeLessThan(5);
		}
	});

	test("a blade gets through its front", () => {
		let game = champion(["mirror"]);
		firstFoe(game).facing = "down";
		wound(game, firstFoe(game));
		expect(firstFoe(game).life).toBe(4);
	});
});

describe("shadow", () => {
	test("it shows the place behind the character, comes out there and waits before it strikes", () => {
		let game = champion(["shadow"], [], { x: 160, y: 65 });
		let foe = firstFoe(game);
		game.hero.y = 125;
		run(game, 3, { until: () => mindOf(foe).rite !== null });
		let [spot] = mindOf(foe).rite!.spots;
		let front = FACINGS[game.hero.facing];
		expect((spot!.x - game.hero.x) * front.x + (spot!.y - game.hero.y) * front.y).toBeLessThan(0);
		run(game, 2, { until: () => mindOf(foe).rite === null });

		expect(foe).toMatchObject(spot!);
		expect(foe.action.kind).toBe("rest");
		expect(game.hero.wounds).toBe(0);
	});

	test("a hit while it sinks keeps it where it was", () => {
		let game = champion(["shadow"], [], { x: 160, y: 65 });
		let foe = firstFoe(game);
		run(game, 3, { until: () => mindOf(foe).rite !== null });
		let { y } = foe;
		wound(game, foe);
		run(game, 1);
		expect(Math.abs(foe.y - y)).toBeLessThan(60);
		expect(mindOf(foe).rite).toBeNull();
	});
});

describe.each([5, 20, 31, 50, 65, 80])("champions with traits on floor %i", (floor) => {
	test("a character of that level beats most of them", () => {
		let count = 16;
		let won = 0;
		for (let seed = 1; seed <= count; seed++) {
			let kinds = ["skeleton", "wolf", "hunter", "crab", "golem", "wight"] as const;
			let species = kinds[seed % kinds.length]!;
			let traits = pickTraits(createRandom(seed), species, traitsOn(floor));
			let company = traits.includes("ward") ? [species, species] : [];
			let game = createFight([{ species, strong: true }, ...company], { floor, seed });
			crown(firstFoe(game), traits);
			if (new ScriptedPlayer(game, seed).fight(120)) won++;
		}
		expect(won / count).toBeGreaterThanOrEqual(0.75);
	});
});
