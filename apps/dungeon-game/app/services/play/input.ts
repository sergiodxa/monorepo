/**
 * What the player holds, from a keyboard, a gamepad or the screen, as the controls the game
 * understands. All of them work at any moment, and the last one used decides which names the page
 * shows for the buttons, and whether the ones on the screen are there.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Controls } from "~/app/services/game/types";

import { TouchPad } from "./touch";

/** The kind of device the player used last. */
export type Device = "keyboard" | "gamepad" | "touch";

/** The buttons of the game, besides moving. */
type Button = "attack" | "block" | "dodge" | "run" | "item" | "swap";

/**
 * The keys of each button, by their place on the keyboard so any layout works. The right hand
 * moves with the arrows and the left one rests on A, S, D and F, with R within reach above F.
 */
const KEYS: Readonly<Record<Button, ReadonlyArray<string>>> = {
	attack: ["KeyS"],
	block: ["KeyA"],
	dodge: ["KeyD"],
	run: ["ShiftLeft", "ShiftRight"],
	item: ["KeyF"],
	swap: ["KeyR"],
};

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
	l1: 4,
	r1: 5,
	l2: 6,
	r2: 7,
	options: 9,
	up: 12,
	down: 13,
	left: 14,
	right: 15,
} as const;

/**
 * Which gamepad buttons are each button of the game. The belt holds two items, so the previous one
 * and the next one are the same, and either arrow changes to it.
 */
const PAD_BUTTONS: Readonly<Record<Button, ReadonlyArray<number>>> = {
	attack: [PAD.r1],
	block: [PAD.l1],
	dodge: [PAD.cross],
	run: [PAD.l2],
	item: [PAD.r2],
	swap: [PAD.left, PAD.right],
};

/** How far the stick has to lean to count. */
const DEAD_ZONE = 0.28;

/** The part of a gamepad the game reads. */
export interface PadState {
	axes: ReadonlyArray<number>;
	buttons: ReadonlyArray<{ readonly pressed: boolean }>;
}

/** Shortens a direction to at most one unit, so diagonals are no faster. */
function limit(x: number, y: number): Controls["move"] {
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
		attack: any(KEYS.attack),
		block: any(KEYS.block),
		dodge: any(KEYS.dodge),
		run: any(KEYS.run),
		item: any(KEYS.item),
		swap: any(KEYS.swap),
	};
}

/** The controls a gamepad gives. Only the left stick moves; the arrows are for the belt and the menus. */
export function readPad(pad: PadState): Controls {
	let any = (buttons: ReadonlyArray<number>) =>
		buttons.some((button) => pad.buttons[button]?.pressed === true);
	let x = pad.axes[0] ?? 0;
	let y = pad.axes[1] ?? 0;
	let leaning = Math.hypot(x, y) > DEAD_ZONE;
	return {
		move: leaning ? limit(x, y) : { x: 0, y: 0 },
		attack: any(PAD_BUTTONS.attack),
		block: any(PAD_BUTTONS.block),
		dodge: any(PAD_BUTTONS.dodge),
		run: any(PAD_BUTTONS.run),
		item: any(PAD_BUTTONS.item),
		swap: any(PAD_BUTTONS.swap),
	};
}

/** Whether anything is held. */
function isActive({ move, ...buttons }: Controls): boolean {
	return move.x !== 0 || move.y !== 0 || Object.values(buttons).some(Boolean);
}

/** Joins two devices held at once. */
function join(a: Controls, b: Controls): Controls {
	return {
		move: limit(a.move.x + b.move.x, a.move.y + b.move.y),
		attack: a.attack || b.attack,
		block: a.block || b.block,
		dodge: a.dodge || b.dodge,
		run: a.run || b.run,
		item: a.item || b.item,
		swap: a.swap === true || b.swap === true,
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
		let used = [...Object.values(KEYS), ...Object.values(MOVES)].some((codes) =>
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
