/**
 * The feats of the gods played with the buttons of the game: what counts for each one, that only the one
 * asked for does, and how a new level brings another.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { createFight, firstFoe, run, wound } from "../../test/foes";
import { readyProgress } from "../../test/game";

import type { FeatName } from "./growth/types";
import type { Controls, Foe, GodId } from "./types";

import { createAlly } from "./allies/state";
import { Game, NO_CONTROLS } from "./engine";
import { inscribe } from "./favors";
import { mindOf } from "./foes/mind";
import { plainWeapon } from "./gear";
import { MISSION_SCORE } from "./growth/balance";
import { amountOf, featAsked } from "./growth/feats";
import { DEFAULT_LOOK } from "./look";
import { bestow } from "./magic/boons";
import { readSave, SAVE_VERSION } from "./save";
import { soak } from "./weapons/effects";

/** A fight for a follower whose god asks for a feat, with a foe within a sword's reach that one hit fells. */
function asked(god: GodId, feat: FeatName, others = 0): { foe: Foe; game: Game } {
	let foes = Array.from({ length: others + 1 }, () => "skeleton" as const);
	let game = createFight(foes, { awake: true, god });
	game.progress.growth.asked = [feat];
	for (let [index, foe] of game.room.foes.entries()) {
		Object.assign(foe, { x: 160 + index * 40, y: 145, life: index === 0 ? 0.01 : 50 });
		foe.armor.condition = 0;
		foe.action = { kind: "rest", time: 0, length: 60 };
	}
	return { foe: firstFoe(game), game };
}

/** How many times the feat asked for was done. */
function count({ progress }: Game, god: GodId): number {
	return progress.growth.record.feats[god];
}

/** Presses a button once, and lets the attack end. */
function tap(game: Game, controls: Partial<Controls>): void {
	run(game, 0.05, { controls });
	run(game, 0.6);
}

const SWING = { right: true };
const CAST = { spells: [true, false, false] } as const;

describe("a foe beaten with the sword counts", () => {
	test.each([
		["tyr", "faced", {}],
		["amaterasu", "whole", {}],
		["skadi", "slowed", { slowed: 5 }],
		["morrigan", "poisoned", { poisoned: 5 }],
		["kagutsuchi", "burning", { burning: 5 }],
		["thor", "strong", { strong: true }],
	] as const)("for %s's %s", (god, feat, state) => {
		let { foe, game } = asked(god, feat);
		Object.assign(foe, state);
		tap(game, SWING);
		expect(game.room.foes).not.toContain(foe);
		expect(count(game, god)).toBe(1);
	});

	test("standing still, and only then", () => {
		let still = asked("athena", "planted").game;
		run(still, 0.6);
		tap(still, SWING);
		expect(count(still, "athena")).toBe(1);

		let moving = asked("athena", "planted").game;
		run(moving, 0.2, { controls: { move: { x: 0, y: -0.2 } } });
		tap(moving, SWING);
		expect(count(moving, "athena")).toBe(0);
	});

	test("near an ally, and only near", () => {
		for (let [distance, times] of [
			[40, 1],
			[130, 0],
		] as const) {
			let { foe, game } = asked("hades", "gathered");
			game.allies.push(createAlly("warrior", { x: foe.x - distance, y: foe.y }, { life: 5 }));
			tap(game, SWING);
			expect(count(game, "hades"), `at ${distance}`).toBe(times);
		}
	});

	test("while an animal is fighting it, and only an animal", () => {
		for (let [kind, times] of [
			["wolf", 1],
			["warrior", 0],
		] as const) {
			let { foe, game } = asked("cernunnos", "cornered");
			let ally = createAlly(kind, { x: foe.x - 20, y: foe.y }, { life: 5 });
			ally.target = foe;
			game.allies.push(ally);
			wound(game, foe);
			run(game, 0.6);
			expect(count(game, "cernunnos"), kind).toBe(times);
		}
	});

	test("before it notices, for Neith", () => {
		let { foe, game } = asked("neith", "ambushed");
		foe.action = { kind: "idle", time: 0 };
		wound(game, foe);
		run(game, 0.6);
		expect(count(game, "neith")).toBe(1);
	});
});

describe("a spell counts", () => {
	test.each([
		["illapa", "lightning", "spark"],
		["illapa", "lightning", "echo-wave"],
		["odin", "carved", "blast-rune"],
		["odin", "written", "blast-rune"],
		["pachamama", "earth", "rock"],
		["amaterasu", "shone", "ray-of-light"],
	] as const)("for %s's %s", (god, feat, spell) => {
		let { game } = asked(god, feat);
		game.progress.magic.slots[0] = { spell, level: 1, uses: 0 };
		tap(game, CAST);
		run(game, 0.6);
		expect(count(game, god)).toBeGreaterThan(0);
	});
});

test("one echo jumps once, however many times it comes back off the walls, for Illapa", () => {
	let { foe, game } = asked("illapa", "jump", 2);
	foe.life = 50;
	game.progress.magic.slots[0] = { spell: "echo-wave", level: 5, uses: 0 };
	tap(game, CAST);
	run(game, 4);
	expect(count(game, "illapa")).toBe(2);
});

describe("a hit counts", () => {
	test("with three foes around, for Thor", () => {
		for (let [others, times] of [
			[1, 0],
			[2, 1],
		] as const) {
			let { foe, game } = asked("thor", "crowd", others);
			foe.life = 50;
			for (let [index, one] of game.room.foes.slice(1).entries()) {
				Object.assign(one, { x: 125 + index * 70, y: 160 });
			}
			run(game, 0.05, { controls: SWING });
			run(game, 0.15);
			expect(count(game, "thor") > 0, `${others} others`).toBe(times > 0);
		}
	});

	test("on a foe awake that has lost sight of the character, for Loki", () => {
		for (let feat of ["tricked", "fooled"] as const) {
			for (let lost of [0, 5]) {
				let { foe, game } = asked("loki", feat);
				mindOf(foe).lost = lost;
				tap(game, SWING);
				expect(count(game, "loki"), `${feat}, lost for ${lost}`).toBe(lost > 0 ? 1 : 0);
			}
		}
	});

	test("with an enchanted weapon, and only then, for Hephaestus", () => {
		for (let feat of ["enchanted", "tempered"] as const) {
			for (let isLit of [true, false]) {
				let { game } = asked("hephaestus", feat);
				let boon = { spell: "enchanted-edge", power: 1, effects: new Set<never>() } as const;
				if (isLit) bestow(game.hero, { ...boon, length: 9, uses: 9 });
				tap(game, SWING);
				expect(count(game, "hephaestus"), `${feat}, enchanted: ${isLit}`).toBe(isLit ? 1 : 0);
			}
		}
	});

	test("on a soaked foe, or when one falls soaked, for Poseidon", () => {
		for (let feat of ["drenched", "sunk"] as const) {
			for (let isWet of [true, false]) {
				let { foe, game } = asked("poseidon", feat);
				if (isWet) soak(foe, 3);
				tap(game, SWING);
				expect(count(game, "poseidon"), `${feat}, soaked: ${isWet}`).toBe(isWet ? 1 : 0);
			}
		}
	});

	test("on a foe marked by a rune, once for each rune, for Odin", () => {
		let { foe, game } = asked("odin", "read");
		foe.life = 50;
		inscribe(game, foe);
		tap(game, SWING);
		expect(count(game, "odin")).toBe(1);
		tap(game, SWING);
		expect(count(game, "odin")).toBe(1);
	});

	test("fully charged, for Neith with a bow", () => {
		let { foe, game } = asked("neith", "charged");
		foe.life = 50;
		foe.y = 100;
		game.progress.gear.left = null;
		game.progress.gear.right = plainWeapon("bow", "wood", "bow");
		run(game, 1.5, { controls: { right: true, aim: { x: 0, y: -1 } } });
		run(game, 1);
		expect(count(game, "neith")).toBe(1);
	});

	test("second by second while a foe burns, for Kagutsuchi", () => {
		let { foe, game } = asked("kagutsuchi", "flames");
		Object.assign(foe, { life: 50, burning: 3.5 });
		run(game, 4);
		expect(count(game, "kagutsuchi")).toBeGreaterThanOrEqual(3);
	});
});

describe("a room", () => {
	test("left without foes counts, and untouched only when nothing got through", () => {
		for (let [isHit, times] of [
			[false, 1],
			[true, 0],
		] as const) {
			let { game } = asked("shu", "untouched");
			game.alert();
			if (isHit) game.strikeHero({ power: 5, direction: { x: 0, y: 1 } });
			run(game, 1.5);
			tap(game, SWING);
			expect(game.room.foes).toEqual([]);
			expect(count(game, "shu"), `hit: ${isHit}`).toBe(times);
		}
	});
});

test("only the feat asked for counts, and only for the god of the character", () => {
	let { game } = asked("tyr", "borne");
	tap(game, SWING);
	expect(game.room.foes).toEqual([]);
	expect(Object.values(game.progress.growth.record.feats).every((times) => times === 0)).toBe(true);
});

test("a new level asks for another feat from zero, told before the skill, and the save keeps it", async () => {
	let progress = { ...readyProgress(), god: "thor" as const, day: 1 };
	progress.attributes.strength = MISSION_SCORE;
	progress.growth.record.feats.thor = amountOf("thor", "heavy");
	progress.growth.record.deeds.melee = 100;
	progress.growth.mission = { state: "won", tries: 0, god: "thor" };
	let game = new Game(3, progress);
	let statue = game.room.fixtures.find(({ kind }) => kind === "statue")!;
	Object.assign(game.hero, { x: statue.x, y: statue.y + 14 });
	game.step(NO_CONTROLS);
	game.step({ ...NO_CONTROLS, dodge: true });
	while (game.prayer !== null && game.prayer.step !== "feat") game.answerPrayer(true);

	let feat = featAsked(game.progress.growth, "thor");
	expect(feat).not.toBe("heavy");
	expect(game.prayer).toEqual({ step: "feat", god: "thor", feat, needed: amountOf("thor", feat) });
	expect(count(game, "thor")).toBe(0);
	game.answerPrayer(true);
	expect(game.prayer?.step).toBe("choose");
	game.answerPrayer(true, 0);

	let read = await readSave(
		JSON.stringify({
			version: SAVE_VERSION,
			seed: game.seed,
			look: DEFAULT_LOOK,
			progress: game.progress,
		}),
	);
	if (!isSuccess(read)) throw read.error;
	expect(featAsked(read.data.progress.growth, "thor")).toBe(feat);
});
