/**
 * Checks which pose a creature is drawn in for what it is doing, and what colors it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import type { Foe, FoeAction, FoeSpecies } from "~/app/services/game/types";

import { createFoe } from "~/app/services/game/floor";
import { mindOf } from "~/app/services/game/foes/mind";

import { postureOf, scaleOf, toneOf } from "./creatures";

const AIM = { x: 1, y: 0 };

/** A foe doing something. */
function doing(species: FoeSpecies, action: FoeAction, more: Partial<Foe> = {}): Foe {
	return { ...createFoe(1, species, { x: 100, y: 100 }), action, ...more };
}

test.each<[string, FoeAction]>([
	["signal", { kind: "windup", time: 0.2, aim: AIM }],
	["attack", { kind: "charge", time: 0.1, aim: AIM, struck: false }],
	["attack", { kind: "act", time: 0.1, length: 1, move: "chain-1", aim: AIM }],
	["signal", { kind: "act", time: 0.1, length: 1, move: "roar", aim: AIM }],
	["roll", { kind: "act", time: 0.1, length: 1, move: "roll", aim: AIM }],
	["drink", { kind: "act", time: 0.1, length: 1, move: "drink", aim: AIM }],
	["idle", { kind: "rest", time: 0.1, length: 1 }],
	["tired", { kind: "rest", time: 0.1, length: Infinity }],
	["stagger", { kind: "stagger", time: 0.1, length: 1, push: AIM }],
	["yield", { kind: "yield", time: 0.1 }],
])("is drawn in the pose %s for %o", (pose, action) => {
	expect(postureOf(doing("fallen", action), 1).pose).toBe(pose);
});

test("walks for as long as it covers ground", () => {
	let foe = doing("wolf", { kind: "hunt", time: 0 });
	expect(postureOf(foe, 1).pose).toBe("idle");
	foe.walked = 8;
	expect(postureOf(foe, 1.02)).toEqual({ pose: "walk", frame: 1 });
	expect(postureOf(foe, 1.05).pose).toBe("walk");
	expect(postureOf(foe, 1.3).pose).toBe("idle");
});

test("covers itself while it holds its shield up", () => {
	let foe = doing("fallen", { kind: "hunt", time: 0 });
	mindOf(foe).guarding = true;
	expect(postureOf(foe, 1).pose).toBe("guard");
});

test("keeps its guard up while it waits for a blow to answer, and strikes with the answer", () => {
	let waiting: FoeAction = { kind: "act", time: 0.1, length: 1, move: "cold-guard", aim: AIM };
	expect(postureOf(doing("frozen-knight", waiting), 1).pose).toBe("guard");
	let answer: FoeAction = { ...waiting, move: "cold-answer" };
	expect(postureOf(doing("frozen-knight", answer), 1).pose).toBe("attack");
});

test("a hit turns it white, and then it shows what it suffers", () => {
	let struck: FoeAction = { kind: "stagger", time: 0.01, length: 1, push: AIM };
	expect(toneOf(doing("wolf", struck, { slowed: 1 }))).toBe("flash");
	expect(toneOf(doing("wolf", { ...struck, time: 0.2 }, { slowed: 1 }))).toBe("slowed");
	expect(toneOf(doing("wolf", { ...struck, time: 0.2 }))).toBeNull();
});

test("a strong creature is larger, and a boss keeps its size", () => {
	let idle: FoeAction = { kind: "idle", time: 0 };
	expect(scaleOf(doing("wolf", idle, { strong: true }))).toBe(1.25);
	expect(scaleOf(doing("talos", idle, { strong: true }))).toBe(1);
});
