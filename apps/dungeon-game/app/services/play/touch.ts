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

import type { Area, Status } from "./hud-layout";

/** The button of each place for a spell, from the first to the last. */
export const SPELL_CONTROLS = ["spell-1", "spell-2", "spell-3"] as const;

/** The button of a spell. */
export type SpellControl = (typeof SPELL_CONTROLS)[number];

/** The buttons drawn for a finger, and how large each one is. */
export const CONTROL_SIZES = {
	attack: "large",
	block: "medium",
	dodge: "medium",
	item: "medium",
	swap: "small",
	pause: "small",
	"spell-1": "medium",
	"spell-2": "medium",
	"spell-3": "medium",
} as const satisfies Record<string, TouchSize>;

/** A button drawn for a finger. */
export type TouchControl = keyof typeof CONTROL_SIZES;

/** Something a finger can press: a button, or the map in the status of the game. */
export type TouchTarget = TouchControl | "map";

/** What opens a screen, which only a finger that lands on it does. */
const OPENERS: ReadonlyArray<TouchTarget> = ["pause", "map"];

/** The buttons for a fight, which leave the screen where the weapons are put away. */
const FIGHTING: ReadonlyArray<TouchControl> = [
	"attack",
	"block",
	"item",
	"swap",
	...SPELL_CONTROLS,
];

/** A round place on the screen. */
export interface Spot extends Vector {
	radius: number;
}

/** The area the controls can use, and what the game already shows in it. */
export interface Ground {
	width: number;
	height: number;
	/** Whether the screen is taller than wide, with the controls in an area of their own. */
	upright: boolean;
	/** Whether the weapons are put away, so there is nothing to fight with. */
	peaceful: boolean;
	/** What a finger can touch of the status at the top. */
	status: Status;
	/** The buttons of the hands that hold something that shoots, which aim as those of the spells do. */
	aims?: ReadonlyArray<"attack" | "block"> | undefined;
	/** Which places have a spell, whose buttons are the only ones of magic on the screen. */
	spells?: ReadonlyArray<boolean>;
}

/** Where everything a finger can touch is. */
export interface TouchLayout {
	/** The CSS pixels each pixel of the drawings takes. */
	pixel: number;
	width: number;
	height: number;
	buttons: ReadonlyMap<TouchControl, Spot>;
	/** The buttons a finger drags from to aim. */
	aiming: ReadonlySet<TouchTarget>;
	/** The parts of the status that answer a finger: the belt changes its item, and the map opens. */
	zones: ReadonlyMap<TouchTarget, Area>;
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

/** The space between the spells where they go in a row, in pixels of the drawings. */
const ROW_GAP = 5.5;

/** The degrees each button is at around the attack, from straight right and against the clock. */
const ANGLES = {
	dodge: 180,
	block: 135,
	item: 90,
	swap: 90,
	spells: [165, 140, 115],
} as const;

/** The sides of the screen, in CSS pixels, where a swipe belongs to the browser. */
export const EDGE = 16;

/** How much past the edge of a button a finger still presses it, landing and once it is there. */
const SLIP = { landing: 6, holding: 24 } as const;

/** How far past the edge of its button a finger starts to aim, in CSS pixels. */
const DRAG = 6;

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

/** How a phone is held, or null for a screen as large as a tablet's. */
export function holdOf(width: number, height: number): "sideways" | "upright" | null {
	if (Math.min(width, height) >= TABLET) return null;
	return isUpright(width, height) ? "upright" : "sideways";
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

/**
 * Where the spells go: an arc outside of the other buttons, or a row above them held upright, where
 * the arc would reach the stick.
 */
function placeSpells(attack: Vector, pixel: number, upright: boolean): Vector[] {
	if (!upright) return ANGLES.spells.map((angle) => around(attack, ARCS.far * pixel, angle));
	let { medium, small } = TOUCH_SIZES;
	let first = (small + medium) / 2 + ROW_GAP;
	return ANGLES.spells.map((_, slot) => {
		let away = first + (ANGLES.spells.length - 1 - slot) * (medium + ROW_GAP);
		return {
			x: attack.x - away * pixel,
			y: attack.y - (ARCS.far - (medium - small) / 2) * pixel,
		};
	});
}

/** Puts every control where the thumbs reach it, off the sides and off the game's status. */
export function layTouch({
	aims = [],
	height,
	peaceful,
	spells = [],
	status,
	upright,
	width,
}: Ground): TouchLayout {
	let pixel = pixelFor(width, height);
	let radiusOf = (size: TouchSize) => (TOUCH_SIZES[size] * pixel) / 2;
	let isTablet = Math.min(width, height) >= TABLET;
	let below = isTablet && !upright ? MARGIN.tablet : MARGIN.low;
	let large = radiusOf("large");
	let small = radiusOf("small");
	let attack = { x: width - MARGIN.side - large, y: height - below - large };
	let top = (upright ? height - panelHeight(width, height) : status.height) + MARGIN.low;
	let pause = { x: MARGIN.side + small, y: top + small };
	let far = around(attack, ARCS.far * pixel, ANGLES.swap);
	let ceiling = upright ? 0 : Math.max(status.height, status.map?.bottom ?? 0);
	let isShort = far.y - small < ceiling;
	let [first, second, third] = placeSpells(attack, pixel, upright);
	let places: Record<TouchControl, Vector> = {
		attack,
		dodge: around(attack, ARCS.near * pixel, ANGLES.dodge),
		block: around(attack, ARCS.near * pixel, ANGLES.block),
		item: around(attack, ARCS.near * pixel, ANGLES.item),
		swap: isShort ? { x: pause.x + small * 2 + MARGIN.low, y: pause.y } : far,
		pause,
		"spell-1": first!,
		"spell-2": second!,
		"spell-3": third!,
	};
	let missing: ReadonlyArray<TouchControl> = SPELL_CONTROLS.filter((_, slot) => !spells[slot]);
	let buttons = new Map<TouchControl, Spot>();
	for (let [name, size] of Object.entries(CONTROL_SIZES) as [TouchControl, TouchSize][]) {
		if ((peaceful && FIGHTING.includes(name)) || missing.includes(name)) continue;
		buttons.set(name, { ...places[name], radius: radiusOf(size) });
	}
	let ring = (STICK_SIZES.ring * pixel) / 2;
	let zones = new Map<TouchTarget, Area>();
	if (!peaceful) zones.set("swap", status.belt);
	if (status.map !== null) zones.set("map", status.map);
	return {
		pixel,
		width,
		height,
		buttons,
		aiming: new Set([...SPELL_CONTROLS, ...aims]),
		zones,
		rest: { x: Math.max(ring + MARGIN.side, width * 0.25), y: height - below - ring - pixel * 6 },
		ring,
	};
}

/** What a finger is doing. One that slid off its button stays on the screen holding nothing. */
type Finger =
	| { kind: "stick"; origin: Vector; at: Vector; running: boolean }
	| { kind: "button"; button: TouchTarget | null }
	| { kind: "aim"; button: TouchControl; way: Vector | null; isBack: boolean };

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
	#tapped = new Set<TouchTarget>();
	/** Whether a finger was lifted back on the button it aimed from since the last step. */
	#hasCancelled = false;

	/** Where everything is now. A button that is gone lets go of the finger on it. */
	arrange(layout: TouchLayout): void {
		this.#layout = layout;
		for (let finger of this.#fingers.values()) {
			if (finger.kind === "stick" || finger.button === null || this.#has(finger.button)) continue;
			Object.assign(finger, { kind: "button", button: null });
		}
	}

	/** The stick, or null while no thumb is on it. */
	get stick(): Stick | null {
		return [...this.#fingers.values()].find((finger) => finger.kind === "stick") ?? null;
	}

	/** The buttons under a finger, and the ones just tapped. */
	get held(): ReadonlySet<TouchTarget> {
		let held = new Set(this.#tapped);
		for (let finger of this.#fingers.values()) {
			if (finger.kind !== "stick" && finger.button !== null) held.add(finger.button);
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
		this.#hold(id, button);
		if (button !== null) this.#tapped.add(button);
		return true;
	}

	/**
	 * Notes where a finger is now. The ring follows a thumb that goes well past its edge. A finger on
	 * a button that aims keeps it wherever it goes, and one that slides from any other onto a new one
	 * presses that, except for what opens a screen.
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
		if (finger.kind === "aim") {
			let { radius, x, y } = layout.buttons.get(finger.button) ?? { ...at, radius: 0 };
			let away = Math.hypot(at.x - x, at.y - y);
			let hasAimed = finger.way !== null || finger.isBack;
			let isOut = away > radius + (finger.way === null ? DRAG : 0);
			finger.way = isOut ? { x: (at.x - x) / away, y: (at.y - y) / away } : null;
			finger.isBack = hasAimed && !isOut;
			return;
		}
		let over = this.#buttonAt(at, 0);
		if (over !== null && !OPENERS.includes(over)) {
			if (over === finger.button) return;
			this.#tapped.add(over);
			this.#hold(id, over);
			return;
		}
		if (finger.button !== null && !this.#isOn(finger.button, at, SLIP.holding))
			finger.button = null;
	}

	/** Notes a finger that leaves the screen. */
	lift(id: number): void {
		let finger = this.#fingers.get(id);
		if (finger?.kind === "aim" && finger.isBack) this.#hasCancelled = true;
		this.#fingers.delete(id);
	}

	/** Lets go of everything. A finger still on the screen counts again once it lands again. */
	clear(): void {
		this.#fingers.clear();
		this.consume();
	}

	/** Forgets the taps once a step of the game has seen them. */
	consume(): void {
		this.#tapped.clear();
		this.#hasCancelled = false;
	}

	/** Whether a button was pressed since the last time it was asked. */
	take(button: TouchTarget): boolean {
		return this.#tapped.delete(button);
	}

	/** The controls the fingers give. Walking goes from slow to full speed inside of the ring. */
	get controls(): Controls {
		let { held, stick } = this;
		let aiming = [...this.#fingers.values()].filter((finger) => finger.kind === "aim");
		return {
			move: stick === null ? { x: 0, y: 0 } : this.#lean(stick),
			right: held.has("attack"),
			left: held.has("block"),
			dodge: held.has("dodge"),
			run: stick?.running ?? false,
			item: held.has("item"),
			swap: held.has("swap"),
			spells: SPELL_CONTROLS.map((button) => held.has(button)),
			aim: aiming.find(({ way }) => way !== null)?.way ?? { x: 0, y: 0 },
			cancel: this.#hasCancelled || aiming.some(({ isBack }) => isBack),
		};
	}

	/** Puts a finger on a button, or on nothing. */
	#hold(id: number, button: TouchTarget | null): void {
		let isAim = button !== null && this.#layout?.aiming.has(button) === true;
		if (button === null || button === "map" || !isAim) {
			this.#fingers.set(id, { kind: "button", button });
		} else this.#fingers.set(id, { kind: "aim", button, way: null, isBack: false });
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
	#has(button: TouchTarget): boolean {
		return button !== "map" && this.#layout?.buttons.has(button) === true;
	}

	/** Whether a place is on a button, or as far from its edge as a finger may slip. */
	#isOn(button: TouchTarget, { x, y }: Vector, slip: number): boolean {
		let spot = button === "map" ? undefined : this.#layout?.buttons.get(button);
		return spot !== undefined && Math.hypot(x - spot.x, y - spot.y) <= spot.radius + slip;
	}

	/** The button at a place, or null. */
	#buttonAt(at: Vector, slip: number): TouchTarget | null {
		let layout = this.#layout;
		if (layout === null) return null;
		let found = [...layout.buttons.keys()].find((button) => this.#isOn(button, at, slip));
		if (found !== undefined) return found;
		let zone = [...layout.zones].find(
			([, { bottom, left, right, top }]) =>
				at.x >= left && at.x <= right && at.y >= top && at.y <= bottom,
		);
		return zone?.[0] ?? null;
	}
}
