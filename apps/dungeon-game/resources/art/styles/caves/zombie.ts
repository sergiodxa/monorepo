/**
 * The Zombie: a miner who died long ago and still walks, with a dead lamp strapped to his brow and a sleeve lost
 * somewhere. He attacks by falling on whoever is before him with his whole weight.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Biped } from "../../creatures/biped";
import type { Moment } from "../../creatures/creature";
import type { Point, Shape } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { drawBiped } from "../../creatures/biped";
import { coatsOf } from "../../creatures/creature";
import { ball, choose, Figure, flat, limb, pixels } from "../../creatures/figure";

/** The room it is drawn in. */
const FRAME = { width: 60, height: 50 } as const;
const FEET: Point = [28, 42];

/** A figure that leans as one piece over its feet, by an angle in degrees to the right. */
class Leaning extends Figure {
	#sine: number;
	#cosine: number;

	/** Starts empty, with its lean. */
	constructor(angle: number) {
		super(FRAME.width, FRAME.height);
		this.#sine = Math.sin((angle * Math.PI) / 180);
		this.#cosine = Math.cos((angle * Math.PI) / 180);
	}

	/** Where a place of the upright figure goes once it leans, or the other way around. */
	#turn([x, y]: Point, way: 1 | -1): Point {
		let [across, down] = [x - FEET[0], y - FEET[1]];
		return [
			FEET[0] + across * this.#cosine - down * this.#sine * way,
			FEET[1] + down * this.#cosine + across * this.#sine * way,
		];
	}

	/** Draws shapes where the lean takes them. */
	override draw(...shapes: ReadonlyArray<Shape>): this {
		return super.draw(...shapes.map((shape) => this.#lean(shape)));
	}

	/** Marks shapes where the lean takes them. */
	override mark(...shapes: ReadonlyArray<Shape>): this {
		return super.mark(...shapes.map((shape) => this.#lean(shape)));
	}

	/** Grows the head from where the lean takes its neck. */
	override head(neck: Point, draw: () => void): this {
		return super.head(this.#turn(neck, 1), draw);
	}

	/** Asks a shape for the place each pixel had before the lean. */
	#lean(shape: Shape): Shape {
		let leant: Shape = (x, y) => shape(...this.#turn([x, y], -1));
		if (shape.box === undefined) return leant;
		let { bottom, left, right, top } = shape.box;
		let corners = [
			this.#turn([left, top], 1),
			this.#turn([right, top], 1),
			this.#turn([left, bottom], 1),
			this.#turn([right, bottom], 1),
		];
		let [columns, rows] = [corners.map(([x]) => x), corners.map(([, y]) => y)];
		return Object.assign(leant, {
			box: {
				left: Math.min(...columns),
				top: Math.min(...rows),
				right: Math.max(...columns),
				bottom: Math.max(...rows),
			},
		});
	}
}

/** The strap of the lamp around the brow, with the glass that no longer lights. */
function drawLamp(figure: Figure, [x, y]: Point, { view }: Moment): void {
	let way = view === "side" ? 1 : 0;
	figure.mark(
		limb(
			[
				[x - 5.6, y - 3.4],
				[x + 5.6, y - 3.4],
			],
			0.9,
			0.9,
			"K",
		),
	);
	if (view === "up") return;
	let glass: Point = [x + (way === 1 ? 4.6 : -1), y - 4.4];
	figure.draw(ball(...glass, 2.1, 2.1, "nm"));
	figure.mark(ball(glass[0] + 0.2, glass[1] + 0.2, 1.3, 1.3, "M"));
}

/** What is left of his hair: a thin cap with a few locks that stand up, longer on his nape. */
function drawHair(figure: Figure, [x, y]: Point, { view }: Moment): void {
	for (let [across, lean, tall] of [
		[-3.4, -3, 2],
		[0.4, 1.6, 2.6],
	] as const)
		figure.draw(
			flat(
				[
					[x + across - 1.8, y - 4.4],
					[x + across + lean, y - 5 - tall],
					[x + across + 1.8, y - 4.4],
				],
				"h",
			),
		);
	let fall: Record<Moment["view"], Point[]> = {
		down: [
			[x + 5, y - 1.6],
			[x + 1, y - 3.4],
			[x - 2, y - 2.6],
			[x - 5, y - 1.6],
		],
		side: [
			[x + 4, y - 3.4],
			[x - 1, y - 2.6],
			[x - 2, y + 1.4],
			[x - 5, y + 2.6],
		],
		up: [
			[x + 5.6, y + 1],
			[x + 2.6, y + 4],
			[x + 0.6, y + 1.6],
			[x - 2, y + 4.4],
			[x - 5.6, y + 1],
		],
	};
	let crown: Point[] = [
		[x - 5.8, y - 2.4],
		[x - 3.4, y - 5.6],
		[x + 1, y - 6.2],
		[x + 4.6, y - 4.4],
	];
	figure.mark(flat([...crown, ...fall[view]], "h"));
}

/** The head, tilted: a long jaw that hangs open, and two sunken eyes with a point of light in each. */
function drawFace(figure: Figure, [headX, headY]: Point, moment: Moment): void {
	let { isHurt, isTired, thrust, view } = moment;
	let isSide = view === "side";
	let [x, y] = [headX + (isSide ? 2 : 1), headY + 0.6];
	let gape = choose(2, [thrust !== 0, 3.4], [isTired, 3]);
	if (view !== "up") {
		let front = isSide ? 2.6 : 0;
		figure.draw(ball(x + front, y + 4 + gape * 0.6, 3.8, 2.6 + gape * 0.3, "bc"));
		figure.mark(ball(x + front + 0.4, y + 4.6 + gape * 0.2, 2.4, gape * 0.6, "o"));
	}
	figure.draw(ball(x, y, 6.2, 6, "abc"));
	drawHair(figure, [x, y], moment);
	drawLamp(figure, [x, y], moment);
	if (view === "up") return;
	if (isSide) figure.draw(ball(x + 6.2, y + 2.4, 1.2, 1.3, "ab"));
	let left = Math.round(x + (isSide ? 2 : -4));
	let eye = isHurt || isTired ? ["ccc", "ooo"] : ["ooo", "oxo", "ooo"];
	figure.mark(pixels(eye, left, Math.round(y - 1)));
	if (isSide) return;
	figure.mark(pixels(eye, left + 5, Math.round(y)));
	figure.mark(pixels(["ww.w"], Math.round(x - 2), Math.round(y + 4)));
}

/** The shirt over his body, with an end torn off at its hem, and the braces of his trade. */
function drawShirt(figure: Figure, [x, y]: Point, { view }: Moment): void {
	figure.draw(
		flat(
			[
				[x - 5.6, y - 1],
				[x + 5.6, y - 1],
				[x + 6.4, y + 5.4],
				[x + 3.6, y + 4],
				[x + 1.6, y + 7],
				[x - 1, y + 4.4],
				[x - 3.4, y + 6.4],
				[x - 6, y + 4],
			],
			"e",
		),
	);
	figure.mark(ball(x, y - 0.6, 5.2, 4.4, "de"));
	let braces = view === "side" ? [0] : [-2.6, 2.6];
	for (let across of braces)
		figure.mark(
			limb(
				[
					[x + across, y - 5],
					[x + across * (view === "up" ? 0.3 : 1), y + 3],
				],
				0.7,
				0.7,
				"K",
			),
		);
	figure.mark(pixels(["fff", "f.f"], Math.round(x + 1), Math.round(y + 1)));
}

/** The sleeve he still has, from the shoulder of that arm to its torn end over the wrist. */
function drawSleeve(figure: Figure, hand: Point, { sink, thrust, view }: Moment): void {
	let isSide = view === "side";
	let { arm, feet, leg, torso, x } = BUILD;
	let shoulder: Point = [
		x + (isSide ? thrust * 2 : (torso.width - 1) * (view === "up" ? 1 : -1)),
		feet - leg.length + sink - torso.height * 2 + arm.width + 1.6,
	];
	let at = (share: number): Point => [
		shoulder[0] + (hand[0] - shoulder[0]) * share,
		shoulder[1] + (hand[1] - shoulder[1]) * share,
	];
	figure.draw(limb([at(0), at(0.62)], 2.2, 2.4, "de"));
	figure.mark(pixels(["f.f"], Math.round(at(0.7)[0] - 1), Math.round(at(0.7)[1])));
}

const BUILD: Biped = {
	x: FEET[0],
	feet: FEET[1],
	leg: { length: 6.4, width: 2.2, apart: 2.9, tones: "kK", foot: "KK" },
	torso: { width: 5.8, height: 5.6, tones: "def" },
	arm: { length: 8.4, width: 1.7, tones: "abc", hand: "ab" },
	neck: 7,
	style: "claw",
	clothes: drawShirt,
	head: drawFace,
	held: (figure, hand, _angle, moment) => drawSleeve(figure, hand, moment),
};

/** The body as it falls on somebody: from the front it comes down with its head before its shoulders. */
function buildOf({ thrust, view }: Moment): Biped {
	if (thrust < 0 && view === "side") return { ...BUILD, arm: { ...BUILD.arm, length: 14.5 } };
	if (thrust <= 0) return BUILD;
	if (view === "side") return { ...BUILD, neck: 6.4, arm: { ...BUILD.arm, length: 9.4 } };
	if (view === "up") return { ...BUILD, neck: 7 + thrust * 2.4, arm: { ...BUILD.arm, length: 13 } };
	return { ...BUILD, neck: 7 - thrust * 4.6, arm: { ...BUILD.arm, length: 9 + thrust * 2 } };
}

/** Draws him in a moment: he rears back with both arms up, and falls as a plank would. */
function drawZombie(moment: Moment): Figure {
	let { thrust, view } = moment;
	let sink = moment.sink + (thrust > 0 && view === "down" ? thrust * 2.4 : 0);
	let lean = view === "side" ? choose(0, [thrust < 0, thrust * 12], [thrust > 0, thrust * 42]) : 0;
	let figure = lean === 0 ? new Figure(FRAME.width, FRAME.height) : new Leaning(lean);
	return drawBiped(figure, buildOf(moment), { ...moment, sink });
}

/** The Zombie. */
export const ZOMBIE: StyleCreature = {
	head: 32,
	drawing: {
		...FRAME,
		feet: FEET,
		shadow: 1,
		rest: "side",
		draw: drawZombie,
		palettes: coatsOf({
			a: "#b8c8a0",
			b: "#7c9478",
			c: "#4c6058",
			d: "#a8a0b8",
			e: "#706888",
			f: "#443c5c",
			h: "#54443c",
			k: "#8c6848",
			K: "#4c3428",
			n: "#c8c8d0",
			m: "#80808c",
			M: "#34303c",
			x: "#f0f8b0",
		}),
	},
};
