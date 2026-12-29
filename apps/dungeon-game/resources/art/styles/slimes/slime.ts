/**
 * A slime: a loaf of clear jelly with a lump on top and a dark core that floats inside. It has no face: where the
 * core drifts to is where it is about to hop, and flattening is its only warning.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { CreatureDrawing, Moment } from "../../creatures/creature";
import type { Point, Shape } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, Figure, limb } from "../../creatures/figure";

/** The room it is drawn in, and the line of the floor. */
const FRAME = { width: 44, height: 36 } as const;
const MIDDLE = 22;
const FLOOR = 31;

/** A slime of another size: the same volumes around its foot, asked for again at each pixel so every edge stays sharp. */
class Sized extends Figure {
	#size: number;
	#foot: Point;

	/** Starts empty, as large as its size asks for around the foot. */
	constructor({ feet, height, width }: Room, size: number) {
		super(width, height);
		this.#size = size;
		this.#foot = feet;
	}

	/** Draws shapes at its size, with the same thin outline at any of them. */
	override draw(...shapes: ReadonlyArray<Shape>): this {
		return super.draw(...shapes.map((shape) => this.#grow(shape)));
	}

	/** Marks shapes at its size. */
	override mark(...shapes: ReadonlyArray<Shape>): this {
		return super.mark(...shapes.map((shape) => this.#grow(shape)));
	}

	/** Grows the head from where its neck is at this size. */
	override head(neck: Point, draw: () => void): this {
		return super.head(this.#placeOf(neck), draw);
	}

	/** Where a place of the slime of size 1 goes. */
	#placeOf([x, y]: Point): Point {
		let [footX, footY] = this.#foot;
		return [footX + (x - MIDDLE) * this.#size, footY + (y - FLOOR) * this.#size];
	}

	/** A shape at this size, asked only inside of the box it grows to. */
	#grow(shape: Shape): Shape {
		let [footX, footY] = this.#foot;
		let grown: Shape = (x, y) =>
			shape(MIDDLE + (x - footX) / this.#size, FLOOR + (y - footY) / this.#size);
		if (shape.box === undefined) return grown;
		let [left, top] = this.#placeOf([shape.box.left, shape.box.top]);
		let [right, bottom] = this.#placeOf([shape.box.right, shape.box.bottom]);
		return Object.assign(grown, { box: { left, top, right, bottom } });
	}
}

/** The room a slime needs, and the place of its feet in it. */
export interface Room {
	width: number;
	height: number;
	feet: Point;
}

/** The room of a size, with more of it over a large one, whose giant head outgrows the margin. */
export function roomOf(size: number): Room {
	let over = Math.ceil((size - 1) * 10);
	return {
		width: Math.round(FRAME.width * size),
		height: Math.round(FRAME.height * size) + over,
		feet: [Math.round(MIDDLE * size), Math.round(FLOOR * size) + over],
	};
}

/** Where a slime puts what tells it apart from the others: a place inside of its jelly, by shares of it. */
export type Within = (across: number, up: number) => Point;

/** What a variant shows besides its color: under its jelly, as spikes that stick out of it, or inside. */
export interface Sign {
	behind?: (figure: Figure, at: Within, moment: Moment) => void;
	inside?: (figure: Figure, at: Within, moment: Moment) => void;
}

/** A variant: its colors, with `a`, `b` and `c` for the jelly, and its sign. */
export interface Variant extends Sign {
	palettes: CreatureDrawing["palettes"];
	/** The three keys its jelly takes now, from the lightest, for one that changes color. */
	tones?: (moment: Moment) => string;
	/** Whether its core shows; one with something else inside has none. */
	isEmpty?: boolean;
}

/** How a moment shapes it: half of its width, its height, how high its foot is and how far its top leans. */
interface Mass {
	wide: number;
	tall: number;
	foot: number;
	lean: number;
}

/** The mass keeps its volume: it widens as much as it sinks, and narrows as it stretches. */
function massOf({ frame, isHurt, isTired, pose, sink, step, thrust, view }: Moment): Mass {
	let isSide = view === "side";
	if (pose === "fall" && frame === 1) return { wide: 16, tall: 6, foot: FLOOR, lean: 0 };
	if (isTired) return { wide: 13.6 + sink * 0.3, tall: 12.6 - sink, foot: FLOOR, lean: 1 };
	if (isHurt) return { wide: 12.6, tall: 13, foot: FLOOR, lean: isSide ? -4 : 3 };
	let gather = Math.max(0, -thrust);
	let leap = Math.max(0, thrust);
	let forward = choose(-leap * 4, [view === "down", leap * 1.4]);
	return {
		wide: 11.4 + sink * 0.5 + gather * 4 - leap * 2.8,
		tall: 16.4 - sink - gather * 8.4 + leap * 3.6,
		foot: FLOOR - leap * 5 + (isSide ? 0 : forward),
		lean: step * 2.2 + (isSide ? leap * 5 - gather * 5 : gather * 4),
	};
}

/** Its jelly, in shade at its rim and lit from the upper left. */
function jelly({ foot, lean, tall, wide }: Mass, isFlying: boolean): Shape {
	let round = isFlying ? 0.34 : 0.14;
	return (x, y) => {
		let up = (foot - y) / tall;
		if (up < 0 || up > 1) return null;
		let half = up < round ? 1 - 0.3 * (1 - up / round) ** 2 : 1;
		half *= Math.sqrt(1 - Math.max(0, (up - round) / (1 - round)) ** (isFlying ? 4.4 : 3.4));
		let across = (x - MIDDLE - lean * up) / wide;
		if (Math.abs(across) > half) return null;
		if (across > half - 0.2 || up < 0.13) return "c";
		return across * 0.7 - up < -0.96 ? "a" : "b";
	};
}

/** Where its core floats, from its middle and from its foot: always toward the side it is turned to. */
const CORE: Readonly<Record<Moment["view"], Point>> = {
	down: [0.12, 0.42],
	side: [0.36, 0.4],
	up: [0.12, 0.6],
};

/** The places inside of a slime at a moment, from its middle and from its foot. */
function withinOf({ foot, lean, tall, wide }: Mass): Within {
	return (across, up) => [MIDDLE + lean * up + across * wide, foot - up * tall];
}

/** The core, a soft shape in the shade of the jelly, with a bubble that climbs beside it as it breathes. */
function drawInside(figure: Figure, mass: Mass, moment: Moment): void {
	let { frame, view } = moment;
	let { tall, wide } = mass;
	let at = withinOf(mass);
	let [across, up] = CORE[view];
	let [x, y] = at(across, up);
	let [long, high] = [wide * 0.32, Math.min(2.4, tall * 0.18)];
	figure.mark(
		ball(x, y, long, high, "c"),
		ball(x - long * 0.6, y + high * 0.4, long * 0.7, high * 0.7, "c"),
	);
	if (tall < 9) return;
	let beside = choose(0.52, [view === "side", -0.24], [view === "up", -0.3]);
	let bubble = at(beside, (view === "down" ? 0.66 : 0.3) + (frame % 2) * 0.06);
	figure.mark(ball(...bubble, 1.2, 1.2, "a"));
}

/** A shape of the jelly in the keys a variant has now, in the place of the usual three. */
function toned(shape: Shape, tones: string): Shape {
	let painted: Shape = (x, y) => {
		let key = shape(x, y);
		return key === null ? null : (tones["abc".indexOf(key)] ?? key);
	};
	return shape.box === undefined ? painted : Object.assign(painted, { box: shape.box });
}

/** Draws it in a moment: flat on the floor as it gathers, and long in the air as it hops. */
export function drawSlime(
	moment: Moment,
	size: number,
	variant: Variant,
	room: Room = roomOf(size),
): Figure {
	let figure = new Sized(room, size);
	let mass = massOf(moment);
	let { foot, lean, tall, wide } = mass;
	let isFlying = moment.thrust > 0;
	let tones = variant.tones?.(moment) ?? "abc";
	if (!isFlying)
		figure.draw(
			limb(
				[
					[MIDDLE - wide + 1, foot - 0.8],
					[MIDDLE + wide - 1, foot - 0.8],
				],
				1.3,
				1.3,
				tones[2]!,
			),
		);
	figure.head([MIDDLE, foot], () => {
		let at = withinOf(mass);
		variant.behind?.(figure, at, moment);
		let lump: Point = [MIDDLE + lean * 0.9 - wide * 0.24, foot - tall * 0.95];
		figure.draw(
			toned(ball(...lump, wide * 0.46, Math.min(2.6, tall * 0.16), "ab"), tones),
			toned(jelly(mass, isFlying), tones),
		);
		if (variant.isEmpty !== true) drawInside(figure, mass, moment);
		variant.inside?.(figure, at, moment);
		let gloss: Point = [MIDDLE + lean * 0.8 - wide * 0.46, foot - tall * 0.78];
		figure.mark(ball(...gloss, 2.4, Math.min(1.7, tall * 0.13), "w"));
	});
	return figure;
}

/** The common one, green and with nothing inside but its core. The rare one is pink, since the rare coat is the color of a common one. */
export const PLAIN: Variant = {
	palettes: coatsOf(
		{
			a: "#90ecc8",
			b: "#38aa9c",
			c: "#1a6070",
		},
		{ rare: { a: "#ffe0f0", b: "#f090c4", c: "#a4488c" } },
	),
};

/**
 * A slime of any size from 1, the common one, with its room, its feet, its head and its shadow in proportion. Every
 * size stands on its feet, so a slime that shrinks step by step stays in its place.
 *
 * @param size How many times the common slime it is, as 1.5 or 3
 * @param variant Its colors and its sign, the green one by default
 */
export function slimeOf(size: number, variant: Variant = PLAIN): StyleCreature {
	return {
		head: Math.round(18 * size),
		drawing: {
			...roomOf(size),
			shadow: 1.1 * size,
			rest: null,
			draw: (moment) => drawSlime(moment, size, variant),
			palettes: variant.palettes,
		},
	};
}
