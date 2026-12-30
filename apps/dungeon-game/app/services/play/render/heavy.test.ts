/**
 * The blows of those who guard stairs, frame by frame: each shows at its moment, the one that lands comes no later
 * than it used to, and nobody else moves another way.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Foe, FoeAction, FoeSpecies } from "~/app/services/game/types";

import { createFoe } from "~/app/services/game/floor";

import { postureOf } from "./creatures";

const AIM = { x: 1, y: 0 };

/** A foe that goes through some actions in turn, and the frame it is drawn in for each. */
function framesOf(foe: Foe, actions: ReadonlyArray<FoeAction>): string[] {
	return actions.map((action) => {
		foe.action = action;
		let { frame, pose } = postureOf(foe, 1);
		return `${pose} ${frame}`;
	});
}

/** A foe of a species, standing. */
function foeOf(species: FoeSpecies): Foe {
	return createFoe(1, species, { x: 100, y: 100 }, { floor: 59 });
}

describe("a boss at the stairs", () => {
	test("swings through its blow, puts its weight on it when it lands, and stays there", () => {
		let blow = { kind: "act", time: 0, length: 1, move: "fists", aim: AIM } as const;
		let frames = [0, 0.06, 0.11, 0.3].map(
			(time) => framesOf(foeOf("talos"), [{ ...blow, time }])[0],
		);
		expect(frames).toEqual(["swing 0", "attack 0", "attack 1", "swing 1"]);
	});

	test("is seen striking when its blow lands as the signal ends, and comes back from it", () => {
		let foe = foeOf("talos");
		let rest: FoeAction = { kind: "rest", time: 0, length: 2 };
		let windup: FoeAction = { kind: "windup", time: 0.1, move: "stomp", aim: AIM };
		expect(framesOf(foe, [windup, rest])[1]).toBe("attack 1");
		let later = [0.2, 0.35, 0.5, 0.7].map((time) => {
			rest.time = time;
			return framesOf(foe, [rest])[0]!.split(" ")[0];
		});
		expect(later).toEqual(["swing", "recover", "recover", "idle"]);
	});

	test("shows the blow that lands before the signal of the one that follows it", () => {
		let foe = foeOf("typhon");
		let first: FoeAction = { kind: "windup", time: 0.4, move: "typhon-fist", aim: AIM };
		let second: FoeAction = { kind: "windup", time: 0, move: "typhon-second-fist", aim: AIM };
		expect(framesOf(foe, [first, second])[1]).toBe("attack 1");
		second.time = 0.3;
		expect(framesOf(foe, [second])[0]).toMatch(/^(gather|signal)/);
	});

	test("shows the nearest drawing it has for a moment without one of its own", () => {
		let blow = { kind: "act", length: 1, move: "bites", aim: AIM } as const;
		let frames = [0, 0.3].map((time) => framesOf(foeOf("hydra"), [{ ...blow, time }])[0]);
		expect(frames).toEqual(["attack 0", "attack 1"]);
	});

	test("rests as always when it did not strike before", () => {
		let rest: FoeAction = { kind: "rest", time: 0.05, length: 1 };
		expect(framesOf(foeOf("talos"), [{ kind: "hunt", time: 0 }, rest])[1]).toBe("idle 0");
	});

	test("is out of breath as always", () => {
		let tired: FoeAction = { kind: "rest", time: 0.05, length: Infinity };
		expect(framesOf(foeOf("talos"), [tired])[0]).toMatch(/^tired/);
	});

	test("runs on its legs as it charges, a frame for each stretch of floor", () => {
		let foe = foeOf("fenrir");
		let charge: FoeAction = { kind: "charge", time: 0.5, aim: AIM, struck: false };
		let frames = [0, 20, 40, 60, 80].map((walked) => {
			foe.walked = walked;
			return framesOf(foe, [charge])[0];
		});
		expect(frames).toEqual(["rush 0", "rush 1", "rush 2", "rush 3", "rush 0"]);
	});
});

test.each(["guardian", "wolf", "goblin-king", "forerunner"] as const)(
	"%s is drawn in the frames it had",
	(species) => {
		let windup: FoeAction = { kind: "windup", time: 0.1, aim: AIM };
		let rest: FoeAction = { kind: "rest", time: 0.05, length: 1 };
		let poses = framesOf(foeOf(species), [windup, rest]).map((name) => name.split(" ")[0]);
		expect(poses).toEqual(["signal", "idle"]);
	},
);
