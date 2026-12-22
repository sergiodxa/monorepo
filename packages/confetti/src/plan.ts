/**
 * Works out a burst before anything draws it: checks the options and answers the pieces as they
 * leave, so the page and a worker start from the same flight. A burst from an element is short
 * and close; one with no origin fires from both sides and fills the page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import type { Color } from "@sdxc/color";
import type { Random } from "@sdxc/random";

import type { Air, Cannon, Paint, Piece } from "./physics.js";
import type { Shape, ShapeName } from "./shapes.js";

import { launch } from "./physics.js";

/** The most pieces one burst may throw. */
export const MAX_COUNT = 1000;

/** How much of its color a piece's back keeps, the rest black, so one color still shows depth. */
const BACK_SHADE = "82%";

/** The colors of a burst that names none. */
const COLORS = ["#ff5f5b", "#f9bd01", "#57cb60", "#00abed", "#be6df2"];

/** A place in the viewport, in CSS pixels, as a pointer event's `clientX` and `clientY` give it. */
export interface Point {
	x: number;
	y: number;
}

/** The number a burst takes for each control, and the range that keeps it on screen and smooth. */
const RANGES = {
	count: [0, MAX_COUNT],
	spread: [0, 360],
	angle: [-360, 360],
	speed: [0, 10],
	gravity: [-10, 10],
	drag: [0, 10],
	drift: [-1000, 1000],
	size: [0, 10],
	life: [0, 10],
} as const;

/** How many pieces fly, and how. A number out of its range throws a `RangeError`. */
export interface Flight {
	/**
	 * How many pieces, a whole number from 0 to {@link MAX_COUNT}.
	 *
	 * @default 50 from an element or point, 160 over the page
	 */
	count?: number;
	/**
	 * The angle pieces fan out over, from 0 to 360 degrees.
	 *
	 * @default 110 from an element or point, 50 over the page
	 */
	spread?: number;
	/**
	 * Where the burst points, in degrees clockwise from straight up. Over the page it is the left
	 * side's angle, and the right side mirrors it.
	 *
	 * @default 0 from an element or point, toward the top of the middle over the page
	 */
	angle?: number;
	/**
	 * How hard pieces are thrown, from 0 to 10 times the usual.
	 *
	 * @default 1
	 */
	speed?: number;
	/**
	 * How strongly pieces are pulled down, up to 10 times the usual; negative lifts them.
	 *
	 * @default 1
	 */
	gravity?: number;
	/**
	 * How much the air slows pieces, from 0 to 10 times the usual.
	 *
	 * @default 1
	 */
	drag?: number;
	/**
	 * A steady wind to the right, in pixels per second up to 1000; negative blows left.
	 *
	 * @default 0
	 */
	drift?: number;
	/**
	 * How big pieces are, from 0 to 10 times the usual.
	 *
	 * @default 1
	 */
	size?: number;
	/**
	 * How long pieces last, from 0 to 10 times the usual.
	 *
	 * @default 1
	 */
	life?: number;
}

/** How a burst looks and where it comes from. */
export interface ConfettiOptions extends Flight {
	/**
	 * The element or point the pieces burst out of; the whole page when left out. An element the
	 * page is not showing throws nothing.
	 */
	from?: Element | Point;
	/**
	 * One color, or several each piece picks from: CSS colors, or `Color` values. A color that
	 * reads the page, such as `var()`, has no page to read here; pass its computed value.
	 */
	colors?: Color | string | ReadonlyArray<Color | string>;
	/**
	 * One shape, or several each piece picks from: a built-in name or a drawing function.
	 *
	 * @default ["rectangle", "circle"]
	 */
	shapes?: Shape | ShapeName | ReadonlyArray<Shape | ShapeName>;
	/** Clears the pieces at once when it aborts. */
	signal?: AbortSignal;
	/** Where the randomness comes from; a seeded stream repeats a burst exactly. */
	random?: Random;
}

/** A burst worked out and ready to fly. */
export interface Plan {
	pieces: Array<Piece<Shape | ShapeName>>;
	air: Air;
}

/** Whether the visitor asked their system for less motion, and so sees no confetti. */
export function prefersStillness(): boolean {
	return matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Works out the burst `options` ask for, checking them first, so a mistake shows even where no
 * confetti would.
 *
 * @returns The plan, or `null` when there is nothing to show: on a server, for a visitor who
 * prefers reduced motion, or from an element with no box on the page.
 */
export function plan(options: ConfettiOptions): Plan | null {
	let { from, random } = options;
	let flight = {
		count: from ? 50 : 160,
		spread: from ? 110 : 50,
		speed: 1,
		gravity: 1,
		drag: 1,
		drift: 0,
		size: 1,
		life: 1,
		...given(options),
	};
	let shapes = list(options.shapes ?? ["rectangle", "circle"], "shapes");
	let colors = list(options.colors ?? COLORS, "colors").map(String);

	if (typeof document === "undefined") return null;
	let paints = colors.map(paintOf);
	if (prefersStillness()) return null;
	let cannons = from ? burstFrom(from) : pageSides();
	if (cannons.length === 0) return null;
	let next = () => random?.next() ?? Math.random();
	return { pieces: launch({ ...flight, cannons, paints, shapes, next }), air: flight };
}

/** The controls the caller set, each checked against its range. */
function given(options: Flight): Flight {
	let set: Flight = {};
	for (let [key, [min, max]] of Object.entries(RANGES)) {
		let name = key as keyof Flight;
		let value = options[name];
		if (value === undefined) continue;
		let whole = name !== "count" || Number.isInteger(value);
		if (!whole || !(value >= min && value <= max)) {
			let kind = name === "count" ? "whole number" : "number";
			throw new RangeError(`${name} needs a ${kind} from ${min} to ${max}, received ${value}.`);
		}
		set[name] = value;
	}
	return set;
}

/** One value or several, as a list with something to pick from. */
function list<T extends Color | Shape | string>(value: T | readonly T[], name: string): T[] {
	let values = Array.isArray(value) ? (value as T[]) : [value as T];
	if (values.length === 0) throw new RangeError(`${name} needs at least one.`);
	return values;
}

/** The two sides of a piece, the back shaded by the browser's own `color-mix()`. */
function paintOf(color: string): Paint {
	if (!CSS.supports("color", color)) throw new RangeError(`"${color}" is not a CSS color.`);
	return { front: color, back: `color-mix(in oklab, ${color} ${BACK_SHADE}, black)` };
}

/** One cannon in the middle of `from`, or none when it is an element with no box on the page. */
function burstFrom(from: Element | Point): Cannon[] {
	let throwing = { aim: 0, speed: [250, 900], life: [1, 1.8] } as const;
	if (!(from instanceof Element)) return [{ x: from.x, y: from.y, width: 0, ...throwing }];
	if (from.getClientRects().length === 0) return [];
	let box = from.getBoundingClientRect();
	return [
		{
			x: box.left + box.width / 2,
			y: box.top + box.height / 2,
			width: box.width / 2,
			...throwing,
		},
	];
}

/**
 * Two cannons low on the page's sides, aimed at the top of its middle and as strong as the page
 * is tall, so a phone and a wide screen both fill.
 */
function pageSides(): Cannon[] {
	let { clientWidth: width, clientHeight } = document.documentElement;
	let height = Math.max(clientHeight, innerHeight);
	let y = height * 0.85;
	let aim = Math.atan2(width / 2, y);
	let shared = { y, width: 0, speed: [height, height * 3.8], life: [2.6, 4.2] } as const;
	return [
		{ ...shared, x: 0, aim },
		{ ...shared, x: width, aim: -aim },
	];
}
