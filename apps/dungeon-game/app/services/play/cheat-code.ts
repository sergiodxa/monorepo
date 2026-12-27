/**
 * The codes pressed on the title: the old sequence of the arcade ports, which opens the cheats, and its
 * mirror, which shows how well the game runs. There is a swipe for each direction and a touch for each button on a
 * screen without them. It knows only what was pressed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Vector } from "~/app/services/game/types";

import { PAD } from "./input";

/** What a press means to the sequence. A touch stands for whichever button comes next. */
export type CodePress = "up" | "down" | "left" | "right" | "b" | "a" | "touch";

/** The whole sequence that opens the cheats. */
export const CHEAT_CODE = [
	"up",
	"up",
	"down",
	"down",
	"left",
	"right",
	"left",
	"right",
	"b",
	"a",
] as const satisfies ReadonlyArray<CodePress>;

/**
 * The sequence that shows the panel of how well the game runs, or hides it: the one of the cheats with
 * every direction the other way around. It ends on the button that also accepts, as the menu ignores it then.
 */
export const GAUGE_CODE = [
	"down",
	"down",
	"up",
	"up",
	"right",
	"left",
	"right",
	"left",
	"b",
	"a",
] as const satisfies ReadonlyArray<CodePress>;

/** The keys of the sequence, by what is printed on them. */
const KEYS: Readonly<Record<string, CodePress>> = {
	arrowup: "up",
	arrowdown: "down",
	arrowleft: "left",
	arrowright: "right",
	b: "b",
	a: "a",
};

/** The buttons of the gamepad, with the right one and the lower one as the old B and A. */
const BUTTONS: Readonly<Record<number, CodePress>> = {
	[PAD.up]: "up",
	[PAD.down]: "down",
	[PAD.left]: "left",
	[PAD.right]: "right",
	[PAD.circle]: "b",
	[PAD.cross]: "a",
};

/** How far a finger goes to swipe, and how still it stays to touch, in CSS pixels. */
const FINGER = { swipe: 24, still: 10 } as const;

/** What a key means to the sequence; any other key breaks it. */
export function pressOfKey(key: string): CodePress | null {
	return KEYS[key.toLowerCase()] ?? null;
}

/** What a finger did between landing and leaving, or null for something in between. */
export function pressOfFinger(from: Vector, to: Vector): CodePress | null {
	let [x, y] = [to.x - from.x, to.y - from.y];
	let [across, down] = [Math.abs(x), Math.abs(y)];
	if (Math.max(across, down) <= FINGER.still) return "touch";
	if (Math.max(across, down) < FINGER.swipe) return null;
	if (across > down) return x < 0 ? "left" : "right";
	return y < 0 ? "up" : "down";
}

/** Listens for a sequence, which can begin again at any press. */
export class CheatCode {
	readonly #sequence: ReadonlyArray<CodePress>;
	#last: (CodePress | null)[] = [];

	/** Waits for a sequence, the one of the cheats unless it is told another. */
	constructor(sequence: ReadonlyArray<CodePress> = CHEAT_CODE) {
		this.#sequence = sequence;
	}

	/** Hears a press, answering whether it was the last one of the whole sequence. */
	hear(press: CodePress | null): boolean {
		this.#last = [...this.#last, press].slice(-this.#sequence.length);
		let isWhole =
			this.#last.length === this.#sequence.length &&
			this.#sequence.every((asked, index) => {
				let heard = this.#last[index];
				return heard === asked || (heard === "touch" && (asked === "b" || asked === "a"));
			});
		if (isWhole) this.#last = [];
		return isWhole;
	}

	/** Hears what the gamepad pressed in a frame, answering as {@link hear}. */
	hearPad(moves: ReadonlySet<number>): boolean {
		return [...moves].map((button) => this.hear(BUTTONS[button] ?? null)).includes(true);
	}
}
