/**
 * What the player holds, from a keyboard, a gamepad or the screen, as the controls the game
 * understands. All of them work at any moment, and the last one used decides which names the page
 * shows for the buttons, and whether the ones on the screen are there.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Controls, Hand, Vector } from "~/app/services/game/types";

import { TouchPad } from "./touch";

/** The kind of device the player used last. */
export type Device = "keyboard" | "gamepad" | "touch";

/** The buttons of the game, besides moving. */
type Button = "right" | "left" | "dodge" | "run" | "item" | "swap";

/** One value for each place a spell can take, from the first to the last. */
type BySlot<Value> = readonly [first: Value, second: Value, third: Value];

/**
 * The keys of each button, by their place on the keyboard so any layout works. The right hand
 * moves with the arrows and the left one rests on A, S, D and F, with G beside F.
 */
const KEYS: Readonly<Record<Button, ReadonlyArray<string>>> = {
	right: ["KeyS"],
	left: ["KeyA"],
	dodge: ["KeyD"],
	run: ["ShiftLeft", "ShiftRight"],
	item: ["KeyF"],
	swap: ["KeyG"],
};

/** The key of each spell, in the row above the ones of the sword. */
const SPELL_KEYS: BySlot<string> = ["KeyW", "KeyE", "KeyR"];

/**
 * The keys that open the menu and go back in it. A browser showing the whole screen keeps Escape for
 * leaving it, so the one above A does the same and is always the game's.
 */
const MENU_KEYS: ReadonlyArray<string> = ["Escape", "KeyQ"];

/** Whether a key opens the menu and goes back in it. */
export function isMenuKey(code: string): boolean {
	return MENU_KEYS.includes(code);
}

/** The keys of each direction. */
const MOVES = {
	left: ["ArrowLeft"],
	right: ["ArrowRight"],
	up: ["ArrowUp"],
	down: ["ArrowDown"],
} as const;

/** The gamepad's buttons, by their number in the standard layout. */
export const PAD = {
	cross: 0,
	circle: 1,
	square: 2,
	triangle: 3,
	l1: 4,
	r1: 5,
	l2: 6,
	r2: 7,
	options: 9,
	up: 12,
	down: 13,
	left: 14,
	right: 15,
	touchpad: 17,
} as const;

/**
 * Which gamepad buttons are each button of the game. The belt holds two items, so the previous one
 * and the next one are the same, and either arrow changes to it.
 */
const PAD_BUTTONS: Readonly<Record<Button, ReadonlyArray<number>>> = {
	right: [PAD.r1],
	left: [PAD.l1],
	dodge: [PAD.cross],
	run: [PAD.l2],
	item: [PAD.r2],
	swap: [PAD.left, PAD.right],
};

/** The button of each spell, in the order the thumb finds them on the controller. */
const SPELL_BUTTONS: BySlot<number> = [PAD.square, PAD.triangle, PAD.circle];

/** The button of each hand, which in the menus of items holds one in that hand. */
export const HAND_BUTTONS = {
	left: { key: "KeyA", pad: PAD.l1 },
	right: { key: "KeyS", pad: PAD.r1 },
} as const satisfies Record<Hand, { key: string; pad: number }>;

/** How far a stick has to lean to count. */
const DEAD_ZONE = 0.28;

/** The part of a gamepad the game reads. */
export interface PadState {
	axes: ReadonlyArray<number>;
	buttons: ReadonlyArray<{ readonly pressed: boolean }>;
}

/** A stick nobody touches. */
const STILL: Vector = { x: 0, y: 0 };

/** Shortens a direction to at most one unit, so diagonals are no faster. */
function limit(x: number, y: number): Vector {
	let length = Math.hypot(x, y);
	return length > 1 ? { x: x / length, y: y / length } : { x, y };
}

/** The controls a set of held keys gives. */
export function readKeys(held: ReadonlySet<string>): Controls {
	let any = (codes: ReadonlyArray<string>) => codes.some((code) => held.has(code));
	return {
		move: limit(
			Number(any(MOVES.right)) - Number(any(MOVES.left)),
			Number(any(MOVES.down)) - Number(any(MOVES.up)),
		),
		right: any(KEYS.right),
		left: any(KEYS.left),
		dodge: any(KEYS.dodge),
		run: any(KEYS.run),
		item: any(KEYS.item),
		swap: any(KEYS.swap),
		spells: SPELL_KEYS.map((code) => held.has(code)),
		aim: STILL,
	};
}

/** Where a stick leans, by the number of its two axes. One close to its middle is at rest. */
function readStick({ axes }: PadState, across: number, down: number): Vector {
	let x = axes[across] ?? 0;
	let y = axes[down] ?? 0;
	return Math.hypot(x, y) > DEAD_ZONE ? limit(x, y) : STILL;
}

/**
 * The controls a gamepad gives. The left stick moves and the right one aims; the arrows are for the
 * belt and the menus.
 */
export function readPad(pad: PadState): Controls {
	let any = (buttons: ReadonlyArray<number>) =>
		buttons.some((button) => pad.buttons[button]?.pressed === true);
	return {
		move: readStick(pad, 0, 1),
		right: any(PAD_BUTTONS.right),
		left: any(PAD_BUTTONS.left),
		dodge: any(PAD_BUTTONS.dodge),
		run: any(PAD_BUTTONS.run),
		item: any(PAD_BUTTONS.item),
		swap: any(PAD_BUTTONS.swap),
		spells: SPELL_BUTTONS.map((button) => any([button])),
		aim: readStick(pad, 2, 3),
	};
}

/** Whether anything is held. */
function isActive({ aim = STILL, move, spells = [], ...buttons }: Controls): boolean {
	let isLeaning = [move, aim].some(({ x, y }) => x !== 0 || y !== 0);
	return isLeaning || [...spells, ...Object.values(buttons)].some(Boolean);
}

/** Joins two devices held at once. */
function join(a: Controls, b: Controls): Controls {
	let [one, other] = [a.aim ?? STILL, b.aim ?? STILL];
	return {
		move: limit(a.move.x + b.move.x, a.move.y + b.move.y),
		right: a.right || b.right,
		left: a.left || b.left,
		dodge: a.dodge || b.dodge,
		run: a.run || b.run,
		item: a.item || b.item,
		swap: a.swap === true || b.swap === true,
		spells: SPELL_KEYS.map((_, slot) => a.spells?.[slot] === true || b.spells?.[slot] === true),
		aim: limit(one.x + other.x, one.y + other.y),
		cancel: a.cancel === true || b.cancel === true,
	};
}

/** The devices of one page. */
export class Input {
	device: Device = "keyboard";
	/** The fingers on the screen. */
	readonly touch = new TouchPad();
	#held = new Set<string>();
	/** Keys pressed since the last step, so a tap shorter than a frame still counts. */
	#tapped = new Set<string>();
	#padBefore: boolean[] = [];

	/** Notes a key going down, answering whether the game uses it. */
	press(code: string): boolean {
		let used = [...Object.values(KEYS), ...Object.values(MOVES), SPELL_KEYS].some((codes) =>
			(codes as ReadonlyArray<string>).includes(code),
		);
		if (!used) return false;
		this.device = "keyboard";
		this.#held.add(code);
		this.#tapped.add(code);
		return true;
	}

	/** Notes a key going up. */
	release(code: string): void {
		this.#held.delete(code);
	}

	/** Lets go of every key and finger, for when a menu opens or the page is left. */
	clear(): void {
		this.touch.clear();
		this.#held.clear();
		this.#tapped.clear();
	}

	/** Forgets the taps once a step of the game has seen them; until then every read repeats them. */
	consume(): void {
		this.#tapped.clear();
		this.touch.consume();
	}

	/** Reads every device, and which gamepad buttons went down since the last read. */
	read(pad: PadState | null): { controls: Controls; pressed: ReadonlySet<number> } {
		let keyboard = readKeys(new Set([...this.#held, ...this.#tapped]));
		let hands = join(keyboard, this.touch.controls);
		let pressed = new Set<number>();
		if (pad === null) return { controls: hands, pressed };
		pad.buttons.forEach((button, index) => {
			if (button.pressed && this.#padBefore[index] !== true) pressed.add(index);
			this.#padBefore[index] = button.pressed;
		});
		let gamepad = readPad(pad);
		if (isActive(gamepad) || pressed.size > 0) this.device = "gamepad";
		return { controls: join(hands, gamepad), pressed };
	}
}
