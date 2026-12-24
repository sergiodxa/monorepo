/**
 * The gamepad shakes for a wound and for a well-timed block, only in the hands that hold it, and a
 * browser that cannot shake it, or refuses to, goes unnoticed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test, vi } from "vitest";

import type { GameEvent } from "~/app/services/game/types";

import type { ShakingPad } from "./rumble";

import { canShake, Rumble, SHAKES } from "./rumble";

/** Something that happened to the character. */
function event(kind: GameEvent["kind"]): GameEvent {
	return { kind, x: 0, y: 0 };
}

/** A gamepad with motors that note what they are asked for. */
function createPad() {
	let playEffect = vi.fn(async () => "complete" as const);
	let reset = vi.fn(async () => "complete" as const);
	return { pad: { vibrationActuator: { playEffect, reset } }, playEffect, reset };
}

describe("shaking", () => {
	test.each(["wounded", "parried"] as const)("answers to %s", (kind) => {
		let { pad, playEffect } = createPad();
		new Rumble().react([event(kind)], { device: "gamepad", isOn: true, pad });

		expect(playEffect.mock.calls).toEqual([["dual-rumble", SHAKES[kind]]]);
	});

	test("a well-timed block is lighter and shorter than a wound", () => {
		let { parried, wounded } = SHAKES;

		expect(parried.duration).toBeLessThan(wounded.duration);
		expect(parried.strongMagnitude).toBeLessThan(wounded.strongMagnitude);
		expect(parried.weakMagnitude).toBeLessThan(wounded.weakMagnitude);
	});

	test("a wound wins over a block of the same moment", () => {
		let { pad, playEffect } = createPad();
		let events = [event("parried"), event("wounded")];
		new Rumble().react(events, { device: "gamepad", isOn: true, pad });

		expect(playEffect.mock.calls).toEqual([["dual-rumble", SHAKES.wounded]]);
	});

	test.each(["blocked", "stopped", "broken", "swing", "saved"] as const)(
		"%s leaves the gamepad still",
		(kind) => {
			let { pad, playEffect } = createPad();
			new Rumble().react([event(kind)], { device: "gamepad", isOn: true, pad });

			expect(playEffect).not.toHaveBeenCalled();
		},
	);

	test.each([
		{ device: "keyboard", isOn: true },
		{ device: "touch", isOn: true },
		{ device: "gamepad", isOn: false },
	] as const)("is still with %o", (hands) => {
		let { pad, playEffect } = createPad();
		new Rumble().react([event("wounded")], { ...hands, pad });

		expect(playEffect).not.toHaveBeenCalled();
	});

	test("a pause cuts a shake once, and has nothing to cut without one", () => {
		let { pad, reset } = createPad();
		let rumble = new Rumble();
		rumble.stop();
		expect(reset).not.toHaveBeenCalled();
		rumble.react([event("wounded")], { device: "gamepad", isOn: true, pad });
		rumble.stop();
		rumble.stop();

		expect(reset).toHaveBeenCalledOnce();
	});
});

describe("a gamepad that cannot shake", () => {
	test.each<[string, ShakingPad | null]>([
		["no gamepad", null],
		["a browser without motors", {}],
		["a gamepad without motors", { vibrationActuator: null }],
		["motors with only the old way", { vibrationActuator: {} }],
		[
			"motors for the triggers only",
			{ vibrationActuator: { ...createPad().pad.vibrationActuator, effects: ["trigger-rumble"] } },
		],
	])("%s offers nothing and plays on", (_, pad) => {
		let rumble = new Rumble();

		expect(canShake(pad)).toBe(false);
		expect(() =>
			rumble.react([event("wounded")], { device: "gamepad", isOn: true, pad }),
		).not.toThrow();
	});

	test("one whose browser refuses keeps the refusal to itself", async () => {
		let refused = vi.fn(async () => {
			throw new DOMException("The page is hidden", "InvalidStateError");
		});
		let pad = { vibrationActuator: { playEffect: refused, reset: refused } };
		let rumble = new Rumble();
		rumble.react([event("wounded")], { device: "gamepad", isOn: true, pad });
		rumble.stop();
		await new Promise((done) => setTimeout(done, 0));

		expect(canShake(pad)).toBe(true);
		expect(refused).toHaveBeenCalledTimes(2);
	});
});
