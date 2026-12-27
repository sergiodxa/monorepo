/**
 * What the player feels in the hands: a strong, short shake for a wound and a lighter, shorter one for
 * a well-timed block, with the blow struck between two in the middle. A gamepad or a browser without motors plays the same game, still.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { wrap } from "@sdxc/result";

import type { GameEvent } from "~/app/services/game/types";

import type { Device } from "./input";

/** The one kind of shake the game uses, which every browser with motors has. */
const EFFECT = "dual-rumble";

/** Each shake: its milliseconds, and the force of the heavy motor and of the light one, up to 1. */
export const SHAKES = {
	wounded: { duration: 220, strongMagnitude: 1, weakMagnitude: 0.6 },
	"team-blow": { duration: 160, strongMagnitude: 0.7, weakMagnitude: 0.8 },
	parried: { duration: 90, strongMagnitude: 0, weakMagnitude: 0.45 },
} as const satisfies Partial<Record<GameEvent["kind"], GamepadEffectParameters>>;

/** The motors of a gamepad, with the parts some browsers leave out. */
export interface Motors {
	playEffect?: GamepadHapticActuator["playEffect"];
	reset?: GamepadHapticActuator["reset"];
	/** The kinds of shake it can play, where the browser tells. */
	effects?: ReadonlyArray<string>;
}

/** The part of a gamepad that shakes; null or missing in one that cannot. */
export interface ShakingPad {
	vibrationActuator?: Motors | null;
}

/** The motors of a gamepad that can play the game's shakes, or null. */
function motorsOf(pad: ShakingPad | null): Motors | null {
	let motors = pad?.vibrationActuator ?? null;
	if (typeof motors?.playEffect !== "function") return null;
	return motors.effects?.includes(EFFECT) === false ? null : motors;
}

/** Whether a gamepad can shake in this browser. */
export function canShake(pad: ShakingPad | null): boolean {
	return motorsOf(pad) !== null;
}

/** The shaking of the gamepad of one page. */
export class Rumble {
	/** The motors of the last shake, until it is stopped. */
	#shaking: Motors | null = null;

	/**
	 * Shakes the gamepad for what happened in the last steps, once at most, and a wound comes first.
	 * Only the hands on the gamepad feel it, and only while the player wants it.
	 */
	react(
		events: ReadonlyArray<GameEvent>,
		{ device, isOn, pad }: { device: Device; isOn: boolean; pad: ShakingPad | null },
	): void {
		if (!isOn || device !== "gamepad") return;
		let happened = (["wounded", "team-blow", "parried"] as const).find((one) =>
			events.some(({ kind }) => kind === one),
		);
		let motors = motorsOf(pad);
		if (happened === undefined || motors === null) return;
		this.#shaking = motors;
		void wrap(async () => motors.playEffect?.(EFFECT, SHAKES[happened]));
	}

	/** Stills the gamepad at once, for when the game pauses in the middle of a shake. */
	stop(): void {
		let motors = this.#shaking;
		if (motors === null) return;
		this.#shaking = null;
		void wrap(async () => motors.reset?.());
	}
}
