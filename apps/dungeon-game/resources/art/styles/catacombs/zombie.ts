/**
 * The Zombie: a miner who died long ago and still walks, with a dead lamp strapped to his brow and a sleeve lost
 * somewhere. He attacks by falling on whoever is before him with his whole weight.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point, Shape } from "../../creatures/figure";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { ball, choose, Figure, flat, limb, pixels, reach, shaped } from "../../creatures/figure";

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

/** The middle between two joints, where a muscle swells. */
function halfway([fromX, fromY]: Point, [toX, toY]: Point): Point {
	return [(fromX + toX) / 2, (fromY + toY) / 2];
}

/** A limp hand, wider than its wrist: a block with the thumb to one side and fingers of different lengths. */
function drawHand(figure: Figure, wrist: Point, angle: number, thumb: number): void {
	let at = (along: number, across: number): Point =>
		reach(reach(wrist, angle, along), angle + 90, across * thumb);
	figure.draw(
		flat(
			[
				at(-1, -1.2),
				at(-1, 1.4),
				at(1, 3.4),
				at(2.4, 2.8),
				at(2, 1.4),
				at(5, 1),
				at(4.4, -2.4),
				at(1, -2.4),
			],
			"a",
		),
	);
	figure.mark(
		flat([at(0.8, 0.4), at(1, 3.4), at(2.4, 2.8), at(2, 1.4), at(5, 1), at(4.8, 0)], "b"),
	);
}

/** An arm that bends where it should not, bare to the shoulder or in a sleeve that opens at its torn end. */
function drawArm(
	figure: Figure,
	from: Point,
	wrist: Point,
	{
		angle,
		bend,
		hasSleeve,
		thumb,
	}: { angle: number; bend: Point; hasSleeve: boolean; thumb: number },
): void {
	let middle = halfway(from, wrist);
	let elbow: Point = [middle[0] + bend[0], middle[1] + bend[1]];
	let low = halfway(elbow, wrist);
	drawHand(figure, wrist, angle, thumb);
	figure.draw(
		shaped([from, halfway(from, elbow), elbow, low, wrist], [2.4, 1.8, 1.2, 2, 1], "abc"),
	);
	if (!hasSleeve) return;
	let along = (Math.atan2(low[1] - elbow[1], low[0] - elbow[0]) * 180) / Math.PI + 90;
	let hem = (far: number, across: number): Point =>
		reach(reach(low, along, far), along + 90, across);
	figure.draw(
		flat(
			[
				hem(-2, -1.6),
				hem(-2, 1.6),
				hem(1.8, 3.6),
				hem(0.6, 1.2),
				hem(2.4, 0),
				hem(0.6, -1.4),
				hem(1.6, -3.4),
			],
			"e",
		),
		shaped([from, halfway(from, elbow), elbow, low], [2.8, 2.1, 1.5, 2], "de"),
	);
}

/** A leg in worn trousers, tucked into a miner's boot with a wide top, a heel and a sole that goes past the toe. */
function drawLeg(figure: Figure, hip: Point, [x, y]: Point, isSide: boolean): void {
	let knee: Point = [(hip[0] + x) / 2 + (isSide ? 1 : 0), (hip[1] + y) / 2 - 1];
	let [heel, toe] = isSide ? [-2.4, 4.2] : [-2.8, 2.8];
	let boot = (corners: ReadonlyArray<Point>): Point[] =>
		corners.map(([across, up]) => [x + across, y - up]);
	figure.draw(shaped([hip, knee, [x, y - 3]], [2.9, 2.2, 1.4], "f"));
	figure.draw(
		flat(
			boot([
				[-2.4, 5],
				[2.4, 5],
				[1.6, 2.8],
				[toe, 2],
				[toe + 0.4, -0.6],
				[heel, -0.6],
				[-1.6, 2.8],
			]),
			"k",
		),
		flat(
			boot([
				[heel, 0.6],
				[toe + 0.4, 0.6],
				[toe + 0.4, -0.6],
				[heel, -0.6],
			]),
			"K",
		),
	);
}

/** Where his wrists are from his shoulders, the left of the picture first, or the far one. */
function wristsOf({ isHurt, isTired, step, thrust, view }: Moment): readonly [Point, Point] {
	let both = (across: number, down: number): readonly [Point, Point] => [
		[-across, down],
		[across, down],
	];
	if (view === "side")
		return choose<readonly [Point, Point]>(
			[
				[6.4 - step, 3],
				[2.6 + step * 1.4, 6.4],
			],
			[
				isHurt,
				[
					[4, 0],
					[1, 4],
				],
			],
			[
				isTired,
				[
					[4.4, 6.4],
					[2.6, 7.4],
				],
			],
			[
				thrust < 0,
				[
					[1, -9.6],
					[-3.6, -9],
				],
			],
			[
				thrust > 0,
				[
					[8.6, 0.4 + thrust],
					[6.4, 2.6 + thrust],
				],
			],
		);
	if (view === "up" && thrust > 0) return both(4.4 - thrust * 2, -9);
	return choose<readonly [Point, Point]>(
		[
			[-2.4, 6 + step],
			[2.8, 7 - step],
		],
		[isHurt, both(5.4, 2)],
		[isTired, both(1.2, 7.6)],
		[thrust < 0, both(5.4, -7)],
		[thrust > 0, both(3.4 - thrust * 2.4, 3.4 + thrust * 4.6)],
	);
}

/** His arms. The sleeve he still has is on his right one, so it changes sides when he turns around. */
function drawArms(figure: Figure, [x, y]: Point, moment: Moment): (index: 0 | 1) => void {
	let { isHurt, thrust, view } = moment;
	let isSide = view === "side";
	let wrists = wristsOf(moment);
	let isRaised = !isHurt && (thrust < 0 || (view === "up" && thrust > 0));
	return (index) => {
		let side = index === 0 ? -1 : 1;
		let from: Point = [x + (isSide ? 0.6 - index : side * 5.4), y];
		let [across, down] = wrists[index];
		drawArm(figure, from, [from[0] + across, from[1] + down], {
			angle: choose(180 - side * 8, [isRaised, side * 24], [isSide, thrust > 0 ? 110 : 160]),
			bend: isSide ? [isRaised ? 2.4 : -2, 1.6] : [side * 2.4, isRaised ? 1.6 : -0.6],
			hasSleeve: isSide || (view === "up" ? index === 1 : index === 0),
			thumb: choose(side, [isSide, 1], [isRaised, -side]),
		});
	};
}

/** How far his head goes as he falls on somebody: from the front it comes down before his shoulders. */
function neckOf({ isTired, thrust, view }: Moment): number {
	if (thrust > 0) return { down: 7 - thrust * 4.6, side: 6.4, up: 7 + thrust * 2.4 }[view];
	return isTired ? 5.6 : 7;
}

/** Draws his pieces in the order that they cover each other from where he is seen. */
function drawBody(figure: Figure, moment: Moment): Figure {
	let { isHurt, sink, step, thrust, view } = moment;
	let isSide = view === "side";
	let push = isSide ? choose(Math.round(thrust * 2), [isHurt, -2]) : 0;
	let middle: Point = [FEET[0] + push, FEET[1] - 11 + sink];
	let shoulder = middle[1] - 3.4;
	let arm = drawArms(figure, [middle[0], shoulder], moment);
	let isRaised = thrust < 0 && !isHurt;
	let isAway = view === "up" && thrust > 0;
	let showArms = (): void => {
		if (!isSide) arm(0);
		arm(1);
	};
	if (isAway) showArms();
	if (isSide) arm(0);
	for (let side of [-1, 1]) {
		let stride = step * side;
		let apart = isSide ? side * 1.2 + stride * 3 : side * 3.2 + (thrust > 0 || isHurt ? side : 0);
		drawLeg(
			figure,
			[middle[0] + side * (isSide ? 0.6 : 2.6), middle[1] + 4.6],
			[FEET[0] + apart, FEET[1] - Math.max(0, stride) * 1.6],
			isSide,
		);
	}
	figure.draw(ball(...middle, isSide ? 5 : 5.8, 5.6, "def"));
	drawShirt(figure, middle, moment);
	if (isRaised || (view === "up" && !isAway)) showArms();
	let head: Point = [
		middle[0] + choose(0, [isSide && isHurt, -1], [isSide, 1]),
		shoulder - neckOf(moment) + (thrust > 0 && view !== "up" ? 1 : 0),
	];
	figure.head([head[0], shoulder], () => drawFace(figure, head, moment));
	if (!isRaised && view !== "up") showArms();
	return figure;
}

/** Draws him in a moment: he rears back with both arms up, and falls as a plank would. */
function drawZombie(moment: Moment): Figure {
	let { thrust, view } = moment;
	let sink = moment.sink + (thrust > 0 && view === "down" ? thrust * 2.4 : 0);
	let lean = view === "side" ? choose(0, [thrust < 0, thrust * 12], [thrust > 0, thrust * 42]) : 0;
	let figure = lean === 0 ? new Figure(FRAME.width, FRAME.height) : new Leaning(lean);
	return drawBody(figure, { ...moment, sink });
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
