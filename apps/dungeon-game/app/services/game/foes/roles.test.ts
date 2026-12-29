/**
 * What tells each role apart, played through the game's steps: who hides, who calls and runs away, who
 * keeps a distance, whose shield wears out, and that no species ever hits without a signal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { DamageType } from "../damage";
import type { Game } from "../engine";
import type { Foe, FoeSpecies } from "../types";
import type { WorldRoom } from "../world/types";

import { createFight, firstFoe, run, wound } from "../../../test/foes";
import { FIXED_STEP } from "../balance";
import { DAMAGE_TYPES } from "../damage";
import { NO_CONTROLS } from "../engine";
import { crystalsOn } from "../styles/slimes/craft";
import { SPECIES as NAMES } from "../types";
import { NATURES } from "../weaknesses";
import { createFloor } from "../world/dungeon";
import { newWorld } from "../world/memory";

import type { Role } from "./species";

import { isBoss } from "./bosses";
import { isAshes } from "./falls";
import { isLone } from "./guardian";
import { mindOf } from "./mind";
import { CAST } from "./parties";
import { SPECIES } from "./species";
import { isAwake, isDodging, isHiding, isTired, moveOf, signalOf } from "./state";

/** Every species that waits in ordinary rooms. */
const COMMON = NAMES.filter((species) => !isBoss(species));

/** Those of them that attack; the rest only flee. */
const ARMED = COMMON.filter((species) => SPECIES[species].power > 0);

/** The species of a role. */
function ofRole(role: Role): FoeSpecies[] {
	return COMMON.filter((species) => SPECIES[species].role === role);
}

/** The distance from a foe to the character. */
function distanceTo(game: Game, foe: Foe): number {
	return Math.hypot(game.hero.x - foe.x, game.hero.y - foe.y);
}

/** A type of damage a species feels like any other, so each hit takes one of its wounds. */
function plainFor(species: FoeSpecies): DamageType {
	let { resists, weak } = NATURES[species];
	return DAMAGE_TYPES.find((type) => type !== weak && !resists.includes(type))!;
}

describe("every species", () => {
	test.each(ARMED)("%s attacks a character who waits, always after a signal", (species) => {
		let game = createFight([species, species], { awake: true, at: { x: 160, y: 120 } });
		for (let foe of game.room.foes) mindOf(foe).hidden = false;
		let signaled = new Set<number>();
		let isHit = false;
		for (let step = 0; step < 60 * 20 && !isHit; step++) {
			run(game, 1 / 61);
			for (let foe of game.room.foes) if (signalOf(foe) !== null) signaled.add(foe.id);
			isHit = game.hero.wounds > 0 || game.hero.armor.condition < 1;
		}

		expect(isHit).toBe(true);
		expect(signaled.size).toBeGreaterThan(0);
	});

	test.each(COMMON)("%s gives at least a third of a second of warning", (species) => {
		for (let move of SPECIES[species].moves) {
			let isFollowing = "follow" in move && move.follow === true;
			let shown = move.kind === "dive" ? move.windup + move.time : move.windup;
			expect(shown).toBeGreaterThanOrEqual(isFollowing ? 0.25 : 0.34);
		}
	});

	test.each(COMMON.filter((species) => !isLone(species) && species !== "live-bomb"))(
		"%s falls to clean hits, as many as its wounds",
		(species) => {
			let game = createFight([species]);
			let foe = firstFoe(game);
			foe.shield = null;
			mindOf(foe).hidden = false;
			while (crystalsOn(foe) > 0) wound(game, foe);
			for (let hit = 0; hit < SPECIES[species].life; hit++) {
				expect(game.room.foes).toContain(foe);
				game.strikeFoe(foe, { power: 1e9, direction: { x: 0, y: -1 }, damage: plainFor(species) });
			}
			if (isAshes(foe)) wound(game, foe);

			expect(game.room.foes).not.toContain(foe);
		},
	);
});

describe("ambushers", () => {
	test.each(ofRole("ambusher"))(
		"%s stays hidden until the character passes close by",
		(species) => {
			let far = createFight([{ species, at: { x: 60, y: 70 } }], { at: { x: 220, y: 160 } });
			run(far, 2);
			expect(isHiding(firstFoe(far))).toBe(true);

			let near = createFight([{ species, at: { x: 160, y: 130 } }], { at: { x: 160, y: 165 } });
			let events = run(near, 0.1);
			expect(isHiding(firstFoe(near))).toBe(false);
			let isDiver = SPECIES[species].moves[0]!.kind === "dive";
			expect(events).toContain(isDiver ? "hid" : "emerged");
			let { marks } = mindOf(firstFoe(near));
			expect(isDiver ? marks[0] : signalOf(firstFoe(near))).toBeTruthy();
		},
	);

	test("a hidden foe sleeps through the noise that wakes the others", () => {
		let game = createFight([
			{ species: "skeleton", at: { x: 160, y: 120 } },
			{ species: "spider", at: { x: 60, y: 70 } },
		]);
		let [skeleton, spider] = game.room.foes as [Foe, Foe];
		run(game, 0.5);

		expect(isAwake(skeleton)).toBe(true);
		expect(isHiding(spider)).toBe(true);
	});

	test("an eel under water cannot be hit, and comes up where its mark is", () => {
		let game = createFight([{ species: "eel", at: { x: 160, y: 70 } }], { awake: true });
		let eel = firstFoe(game);
		mindOf(eel).hidden = false;
		run(game, 5, { until: () => isDodging(eel) });
		expect(isDodging(eel)).toBe(true);
		wound(game, eel);
		expect(eel.life).toBe(1);

		let [mark] = mindOf(eel).marks;
		run(game, 5, { until: () => !isDodging(eel) });
		expect(Math.hypot(eel.x - mark!.x, eel.y - mark!.y)).toBeLessThan(12);
	});
});

describe("callers", () => {
	test("a goblin left alone runs away, and returns with others only once", () => {
		let game = createFight([{ species: "goblin", at: { x: 160, y: 110 } }], { awake: true });
		let goblin = firstFoe(game);
		let before = distanceTo(game, goblin);
		run(game, 1);
		expect(distanceTo(game, goblin)).toBeGreaterThan(before);

		let events = run(game, 6, { until: () => game.room.foes.length > 1 });
		expect(events).toContain("called");
		expect(game.room.foes.map(({ species }) => species)).toEqual([
			"goblin",
			"goblin",
			"goblin-archer",
		]);

		game.room.foes = [goblin];
		run(game, 8);
		expect(game.room.foes).toEqual([goblin]);
	});

	test("wounding a caller during its signal stops the call", () => {
		let game = createFight([{ species: "siren", at: { x: 160, y: 70 } }], { awake: true });
		let siren = firstFoe(game);
		run(game, 5, { until: () => signalOf(siren) !== null });
		game.strikeFoe(siren, { power: 0.01, direction: { x: 0, y: -1 }, effects: { stun: 2 } });
		let events = run(game, 1);

		expect(events).not.toContain("called");
		expect(game.room.foes).toEqual([siren]);
	});

	test.each(["sprite", "smith-shade"] as const)("a %s strengthens those beside it", (species) => {
		let game = createFight([species, "golem"], { awake: true });
		let golem = game.room.foes[1]!;
		run(game, 8, { until: () => mindOf(golem).roused > 0 });

		expect(mindOf(golem).roused).toBeGreaterThan(0);
	});

	test("a smith mends the shield of the others", () => {
		let game = createFight(["smith-shade", "golem"], { awake: true });
		let golem = game.room.foes[1]!;
		golem.shield = 0.3;
		run(game, 8, { until: () => golem.shield! > 0.3 });

		expect(golem.shield).toBeGreaterThan(0.3);
	});
});

describe("shooters", () => {
	test.each(ofRole("shooter").filter((species) => SPECIES[species].speed > 0))(
		"a %s backs away from a character who comes close",
		(species) => {
			let game = createFight([{ species, at: { x: 160, y: 130 } }], { awake: true });
			let foe = firstFoe(game);
			let before = distanceTo(game, foe);
			run(game, 1.2);

			expect(distanceTo(game, foe)).toBeGreaterThan(before);
		},
	);

	test("a turret stays where it is", () => {
		let game = createFight([{ species: "turret", at: { x: 160, y: 80 } }], { awake: true });
		run(game, 4);

		expect(firstFoe(game)).toMatchObject({ x: 160, y: 80 });
	});
});

describe("across lava", () => {
	/** A fight with a pool of lava as wide as the room between the character and a foe. */
	function acrossLava(species: FoeSpecies): Game {
		let game = createFight([{ species, at: { x: 160, y: 80 } }], { awake: true });
		let room = game.room as WorldRoom;
		let { world } = createFloor(1, {
			cast: CAST,
			floor: 1,
			world: newWorld({ seed: 1, run: "a" }),
		})[0]!;
		let ground = room.tiles.map((row, index) => (index === 7 ? "l" : ".").repeat(row.length));
		room.world = { ...world!, ground };
		return game;
	}

	test("a shooter shoots over it, and the shot arrives", () => {
		let game = acrossLava("frost-archer");
		let events = run(game, 6, { until: () => game.hero.armor.condition < 1 });

		expect(events).toContain("shot");
		expect(game.hero.armor.condition).toBeLessThan(1);
	});

	test("one that has to run waits on its side", () => {
		let game = acrossLava("salamander");
		let events = run(game, 6);

		expect(events).not.toContain("swing");
		expect(firstFoe(game).y).toBeLessThan(7 * 16);
	});
});

describe("a crowd", () => {
	test.each([
		["a mixed one", ["skeleton", "archer", "wolf", "goblin-archer", "bat", "skeleton", "archer"]],
		["one of shooters", ["archer", "goblin-archer", "hunter", "turret", "frost-archer", "archer"]],
		["one that chains its cuts", ["fallen", "fallen", "fallen", "skeleton", "ice-wolf"]],
		["one that lies in wait", ["spider", "spider", "spider", "spider"]],
	] as const)(
		"%s prepares two attacks at a time at most, and opens them one after the other",
		(_name, species) => {
			let game = createFight(
				species.map((name, index) => ({ species: name, at: { x: 60 + index * 32, y: 130 } })),
				{ at: { x: 160, y: 165 } },
			);
			let known = new Set<object>();
			let [begun, last] = [0, -Infinity];
			for (let time = 0; time < 12; time += FIXED_STEP) {
				game.step(NO_CONTROLS);
				game.hero.wounds = 0;
				let preparing = game.room.foes.filter(({ action }) => action.kind === "windup");
				expect(preparing.length).toBeLessThanOrEqual(2);
				for (let foe of preparing) {
					let { action } = foe;
					if (known.has(action) || action.kind !== "windup") continue;
					known.add(action);
					if (moveOf(game, foe, action.move).follow === true) continue;
					expect(time - last).toBeGreaterThan(0.15);
					last = time;
					begun++;
				}
			}
			expect(begun).toBeGreaterThan(4);
		},
	);

	test("the minions of a boss attack one at a time, so there are two attacks to answer at most", () => {
		let game = createFight(["minotaur", "skeleton", "archer", "goblin-archer"], { floor: 14 });
		let most = 0;
		for (let time = 0; time < 20; time += FIXED_STEP) {
			game.step(NO_CONTROLS);
			game.hero.wounds = 0;
			let preparing = game.room.foes.filter(({ action }) => action.kind === "windup");
			most = Math.max(most, preparing.length);
		}
		expect(most).toBe(2);
	});

	test("every attack that opens can be seen coming for long enough", () => {
		let first = Object.entries(SPECIES).flatMap(([name, { moves, phases }]) =>
			[...moves, ...(phases ?? []).flatMap((phase) => phase.moves)].map((move) => ({ name, move })),
		);
		let short = first.filter(({ move }) => move.follow !== true && move.windup < 0.4);
		expect(short).toEqual([]);
	});
});

describe("armored foes", () => {
	test.each(ofRole("armored"))("the shield of a %s wears out and breaks", (species) => {
		let game = createFight([{ species, at: { x: 160, y: 140 } }]);
		let foe = firstFoe(game);
		let hits = 0;
		let events: string[] = [];
		for (; hits < 40 && !events.includes("shattered"); hits++) {
			foe.facing = "down";
			foe.stamina = 100;
			foe.action = { kind: "rest", time: 0, length: 9 };
			mindOf(foe).guarding = true;
			game.strikeFoe(foe, { power: 1, direction: { x: 0, y: -1 } });
			events.push(...game.takeEvents().map(({ kind }) => kind));
		}

		expect(events).toContain("shattered");
		expect(hits).toBeGreaterThan(1);
		expect(foe).toMatchObject({ shield: 0, action: { kind: "stagger" } });
	});
});

describe("rushers", () => {
	test("wolves go around the character and strike at the back first", () => {
		let game = createFight(
			[
				{ species: "wolf", at: { x: 160, y: 60 } },
				{ species: "wolf", at: { x: 160, y: 160 } },
			],
			{ awake: true, at: { x: 160, y: 112 } },
		);
		run(game, 4, { until: () => game.room.foes.some((foe) => signalOf(foe) !== null) });
		let first = game.room.foes.find((foe) => signalOf(foe) !== null);

		expect(first?.id).toBe(2);
	});

	test("a crab only runs along its row", () => {
		let game = createFight([{ species: "crab", at: { x: 60, y: 70 } }], { awake: true });
		let crab = firstFoe(game);
		run(game, 8, { until: () => crab.action.kind === "charge" });

		expect(crab.action).toMatchObject({ kind: "charge" });
		if (crab.action.kind === "charge")
			expect(Math.abs(crab.action.aim.x) + Math.abs(crab.action.aim.y)).toBe(1);
	});

	test("one that runs out of stamina stands still, tired", () => {
		let game = createFight([{ species: "salamander", at: { x: 160, y: 130 } }], { awake: true });
		let foe = firstFoe(game);
		foe.stamina = 5;
		foe.action = { kind: "rest", time: 0, length: 0.1 };
		run(game, 0.3);

		expect(isTired(foe)).toBe(true);
	});
});

describe("a fallen adventurer", () => {
	test("covers itself or rolls when a sword comes at it", () => {
		let game = createFight([{ species: "fallen", at: { x: 160, y: 140 } }], { awake: true });
		let foe = firstFoe(game);
		run(game, 0.1, { controls: { right: true } });

		expect(mindOf(foe).guarding || isDodging(foe)).toBe(true);
	});

	test("drinks its only potion once wounded and out of reach", () => {
		let game = createFight([{ species: "fallen", at: { x: 60, y: 70 } }], { awake: true });
		let foe = firstFoe(game);
		foe.shield = null;
		wound(game, foe);
		expect(foe.life).toBe(1);
		let events = run(game, 8, { until: () => foe.life > 1 });

		expect(events).toContain("drank");
		expect(mindOf(foe).potions).toBe(0);
	});
});
