/**
 * What the fingers on the screen hold: the stick under the left thumb and the round buttons under the
 * right one. It knows places and fingers only, in CSS pixels from the corner of the area it is given,
 * so every rule about thumbs can be played without a screen.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Controls, Vector } from "~/app/services/game/types";
import type { TouchSize } from "~/resources/art/touch";

import { STICK_SIZES, TOUCH_SIZES } from "~/resources/art/touch";

/** Something a finger can press. */
export type TouchControl = "attack" | "block" | "dodge" | "item" | "swap" | "pause";

/** How large each button is. */
export const CONTROL_SIZES = {
	attack: "large",
	block: "medium",
	dodge: "medium",
	item: "medium",
	swap: "small",
	pause: "small",
} as const satisfies Record<TouchControl, TouchSize>;

/** The buttons for a fight, which leave the screen where the weapons are put away. */
const FIGHTING: ReadonlyArray<TouchControl> = ["attack", "block", "item", "swap"];

/** A round place on the screen. */
export interface Spot extends Vector {
	radius: number;
}

/** A rectangle that starts at the upper left corner of the screen's area. */
export interface Zone {
	left: number;
	right: number;
	bottom: number;
}

/** The area the controls can use, and what the game already shows in it. */
export interface Ground {
	width: number;
	height: number;
	/** Whether the screen is taller than wide, with the controls in an area of their own. */
	upright: boolean;
	/** Whether the weapons are put away, so there is nothing to fight with. */
	peaceful: boolean;
	/** How many CSS pixels one unit of the game takes. */
	unit: number;
}

/** Where everything a finger can touch is. */
export interface TouchLayout {
	/** The CSS pixels each pixel of the drawings takes. */
	pixel: number;
	width: number;
	height: number;
	buttons: ReadonlyMap<TouchControl, Spot>;
	/** The places kept for the three spells. */
	spells: ReadonlyArray<Spot>;
	/** The belt drawn over the game, which changes its item when touched. */
	belt: Zone | null;
	/** Where the stick waits while no thumb is on it. */
	rest: Vector;
	/** How far from its middle the edge of the stick's ring is. */
	ring: number;
}

/** From this many CSS pixels on its short side, a screen is a tablet and everything is drawn larger. */
const TABLET = 700;

/** The space between the buttons and the sides of the screen, in CSS pixels. */
const MARGIN = { side: 20, low: 14, tablet: 48 } as const;

/** How far from the middle of the attack the two arcs of buttons go, in pixels of the drawings. */
const ARCS = { near: 48, far: 84 } as const;

/** The degrees each button is at around the attack, from straight right and against the clock. */
const ANGLES = { dodge: 180, block: 135, item: 90, swap: 90, spells: [165, 140, 115] } as const;

/** The status the game draws along its top: its height, and where the belt is in it, in units. */
export const STATUS = { height: 17, belt: { left: 112, right: 156 } } as const;

/** The smallest a place to touch can be, in CSS pixels. */
const FINGER = 48;

/** The sides of the screen, in CSS pixels, where a swipe belongs to the browser. */
export const EDGE = 16;

/** How much past the edge of a button a finger still presses it, landing and once it is there. */
const SLIP = { landing: 6, holding: 24 } as const;

/** How the stick reads the thumb, as parts of the radius of its ring. */
const STICK = { still: 0.14, full: 0.6, slowsDown: 0.88, follows: 1.35 } as const;

/** How many CSS pixels each pixel of the drawings takes. */
function pixelFor(width: number, height: number): number {
	return Math.min(width, height) >= TABLET ? 2.5 : 2;
}

/** How tall the area of the controls is on a screen held upright, in CSS pixels. */
export function panelHeight(width: number, height: number): number {
	let { large, small } = TOUCH_SIZES;
	return pixelFor(width, height) * (large / 2 + ARCS.far + small / 2) + MARGIN.low * 2;
}

/** Whether there is an area for the controls below the game. */
export function isUpright(width: number, height: number): boolean {
	return height > width;
}

/** The place at some distance and angle from another one. */
function around({ x, y }: Vector, distance: number, degrees: number): Vector {
	let turn = (degrees * Math.PI) / 180;
	return { x: x + Math.cos(turn) * distance, y: y - Math.sin(turn) * distance };
}

/** Puts every control where the thumbs reach it, off the sides and off the game's status. */
export function layTouch({ height, peaceful, unit, upright, width }: Ground): TouchLayout {
	let pixel = pixelFor(width, height);
	let radiusOf = (size: TouchSize) => (TOUCH_SIZES[size] * pixel) / 2;
	let isTablet = Math.min(width, height) >= TABLET;
	let below = isTablet && !upright ? MARGIN.tablet : MARGIN.low;
	let large = radiusOf("large");
	let small = radiusOf("small");
	let attack = { x: width - MARGIN.side - large, y: height - below - large };
	let status = STATUS.height * unit;
	let top = upright ? height - panelHeight(width, height) + MARGIN.low : status + MARGIN.low;
	let places: Record<TouchControl, Vector> = {
		attack,
		dodge: around(attack, ARCS.near * pixel, ANGLES.dodge),
		block: around(attack, ARCS.near * pixel, ANGLES.block),
		item: around(attack, ARCS.near * pixel, ANGLES.item),
		swap: around(attack, ARCS.far * pixel, ANGLES.swap),
		pause: { x: MARGIN.side + small, y: top + small },
	};
	let buttons = new Map<TouchControl, Spot>();
	for (let [name, size] of Object.entries(CONTROL_SIZES) as [TouchControl, TouchSize][]) {
		if (peaceful && FIGHTING.includes(name)) continue;
		buttons.set(name, { ...places[name], radius: radiusOf(size) });
	}
	let ring = (STICK_SIZES.ring * pixel) / 2;
	return {
		pixel,
		width,
		height,
		buttons,
		spells: ANGLES.spells.map((angle) => ({
			...around(attack, ARCS.far * pixel, angle),
			radius: radiusOf("medium"),
		})),
		belt: peaceful
			? null
			: {
					left: STATUS.belt.left * unit,
					right: STATUS.belt.right * unit,
					bottom: Math.max(FINGER, status),
				},
		rest: { x: Math.max(ring + MARGIN.side, width * 0.25), y: height - below - ring - pixel * 6 },
		ring,
	};
}

/** What a finger is doing. One that slid off its button stays on the screen holding nothing. */
type Finger =
	| { kind: "stick"; origin: Vector; at: Vector; running: boolean }
	| { kind: "button"; button: TouchControl | null };

/** The stick as the thumb has it now. */
export interface Stick {
	/** The middle of its ring, and where the thumb is. */
	origin: Vector;
	at: Vector;
	running: boolean;
}

/** Every finger on the screen. Any number of them work at once, each with what it holds. */
export class TouchPad {
	#layout: TouchLayout | null = null;
	#fingers = new Map<number, Finger>();
	/** Buttons pressed since the last step, so a tap shorter than a frame still counts. */
	#tapped = new Set<TouchControl>();

	/** Where everything is now. A button that is gone lets go of the finger on it. */
	arrange(layout: TouchLayout): void {
		this.#layout = layout;
		for (let finger of this.#fingers.values()) {
			if (finger.kind !== "button" || finger.button === null) continue;
			if (!this.#has(finger.button)) finger.button = null;
		}
	}

	/** The stick, or null while no thumb is on it. */
	get stick(): Stick | null {
		return [...this.#fingers.values()].find((finger) => finger.kind === "stick") ?? null;
	}

	/** The buttons under a finger, and the ones just tapped. */
	get held(): ReadonlySet<TouchControl> {
		let held = new Set(this.#tapped);
		for (let finger of this.#fingers.values()) {
			if (finger.kind === "button" && finger.button !== null) held.add(finger.button);
		}
		return held;
	}

	/**
	 * Notes a finger that lands. A button under it is pressed at once, and the left half of the screen
	 * takes hold of the stick. Answers whether the game uses it, which it never does at the sides.
	 */
	press(id: number, at: Vector): boolean {
		let layout = this.#layout;
		if (layout === null || at.x < EDGE || at.x > layout.width - EDGE) return false;
		let button = this.#buttonAt(at, SLIP.landing);
		if (button === null && at.x < layout.width / 2 && this.stick === null) {
			this.#fingers.set(id, { kind: "stick", origin: at, at, running: false });
			return true;
		}
		this.#fingers.set(id, { kind: "button", button });
		if (button !== null) this.#tapped.add(button);
		return true;
	}

	/**
	 * Notes where a finger is now. The ring follows a thumb that goes well past its edge, and a finger
	 * that slides onto another button presses it, except for the pause.
	 */
	move(id: number, at: Vector): void {
		let finger = this.#fingers.get(id);
		let layout = this.#layout;
		if (finger === undefined || layout === null) return;
		if (finger.kind === "stick") {
			let { origin } = finger;
			let away = Math.hypot(at.x - origin.x, at.y - origin.y) / layout.ring;
			finger.at = at;
			finger.running = away > (finger.running ? STICK.slowsDown : 1);
			if (away <= STICK.follows) return;
			let pull = 1 - STICK.follows / away;
			finger.origin = {
				x: origin.x + (at.x - origin.x) * pull,
				y: origin.y + (at.y - origin.y) * pull,
			};
			return;
		}
		let over = this.#buttonAt(at, 0);
		if (over !== null && over !== "pause") {
			if (over !== finger.button) this.#tapped.add(over);
			finger.button = over;
			return;
		}
		if (finger.button !== null && !this.#isOn(finger.button, at, SLIP.holding))
			finger.button = null;
	}

	/** Notes a finger that leaves the screen. */
	lift(id: number): void {
		this.#fingers.delete(id);
	}

	/** Lets go of everything. A finger still on the screen counts again once it lands again. */
	clear(): void {
		this.#fingers.clear();
		this.#tapped.clear();
	}

	/** Forgets the taps once a step of the game has seen them. */
	consume(): void {
		this.#tapped.clear();
	}

	/** Whether the pause was pressed since the last time it was asked. */
	takePause(): boolean {
		return this.#tapped.delete("pause");
	}

	/** The controls the fingers give. Walking goes from slow to full speed inside of the ring. */
	get controls(): Controls {
		let { held, stick } = this;
		return {
			move: stick === null ? { x: 0, y: 0 } : this.#lean(stick),
			attack: held.has("attack"),
			block: held.has("block"),
			dodge: held.has("dodge"),
			run: stick?.running ?? false,
			item: held.has("item"),
			swap: held.has("swap"),
		};
	}

	/** The direction of the stick, at most one unit long. */
	#lean({ at, origin }: Stick): Vector {
		let x = at.x - origin.x;
		let y = at.y - origin.y;
		let length = Math.hypot(x, y);
		let away = length / (this.#layout?.ring ?? 1);
		if (away < STICK.still) return { x: 0, y: 0 };
		let share = Math.min(1, away / STICK.full);
		return { x: (x / length) * share, y: (y / length) * share };
	}

	/** Whether a button is on the screen; the belt over the game changes its item as the button does. */
	#has(button: TouchControl): boolean {
		return this.#layout?.buttons.has(button) === true;
	}

	/** Whether a place is on a button, or as far from its edge as a finger may slip. */
	#isOn(button: TouchControl, { x, y }: Vector, slip: number): boolean {
		let spot = this.#layout?.buttons.get(button);
		return spot !== undefined && Math.hypot(x - spot.x, y - spot.y) <= spot.radius + slip;
	}

	/** The button at a place, or null. */
	#buttonAt(at: Vector, slip: number): TouchControl | null {
		let layout = this.#layout;
		if (layout === null) return null;
		let found = [...layout.buttons.keys()].find((button) => this.#isOn(button, at, slip));
		if (found !== undefined) return found;
		let { belt } = layout;
		let isOnBelt =
			belt !== null && at.x >= belt.left && at.x <= belt.right && at.y >= 0 && at.y <= belt.bottom;
		return isOnBelt ? "swap" : null;
	}
}
