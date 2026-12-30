/**
 * The body of whatever walks on two legs: a large head over a small body, as the character has, with
 * arms that rest, gather and strike. Each creature gives its sizes, its head and what it holds.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "./creature";
import type { Figure, Point, Shape, Tones } from "./figure";

import { ball, choose, limb, reach } from "./figure";

/**
 * How the arms attack: a weapon swung from above, a bow, a staff raised, both hands, a fist while the other guards, or a
 * spear drawn back.
 */
export type Style = "swing" | "shoot" | "cast" | "claw" | "box" | "thrust";

/** Something in a hand, at an angle in degrees from the top, drawn as far as `thrust` says. */
export type Held = (figure: Figure, hand: Point, angle: number, moment: Moment) => void;

/** The measures and the pieces of a creature on two legs. */
export interface Biped {
	/** The middle of the figure and the line of its feet. */
	x: number;
	feet: number;
	/** The length and thickness of its legs, and how far apart they stand. One that floats has a length of zero. */
	leg: { length: number; width: number; apart: number; tones: Tones; foot: Tones };
	/** Half of the torso's width and height. */
	torso: { width: number; height: number; tones: Tones };
	arm: { length: number; width: number; tones: Tones; hand: Tones };
	/** How far from its middle each arm starts, for one whose face is on its torso. */
	shoulders?: number;
	/** How far the middle of the head is over the shoulders. */
	neck: number;
	style: Style;
	/** Whether it lifts a foot as it gathers a blow of its first phase, for one that stamps. */
	stamps?: boolean;
	/** The phase whose blow it strikes from the air, with its legs behind it. */
	trails?: number;
	/** Draws the head around its middle. */
	head: (figure: Figure, at: Point, moment: Moment) => void;
	/** Draws over the torso, around its middle: a belt, a loincloth, a beard of roots. */
	clothes?: (figure: Figure, at: Point, moment: Moment) => void;
	/** Draws behind everything, around the middle of the torso: wings, a cape, a tail. */
	back?: (figure: Figure, at: Point, moment: Moment) => void;
	/** What it holds in the hand it strikes with, and in the other. */
	held?: Held;
	other?: Held;
	/** Where its other arm bends and ends in a moment it holds something up, in pixels out and down from its shoulder. */
	lifts?: (moment: Moment) => { elbow: Point; hand: Point } | null;
}

/** Where a hand is from its shoulder, and the angle of what it holds. */
interface Grip {
	at: Point;
	angle: number;
}

/** Joins two grips by a share from 0 to 1. */
function between(from: Grip, to: Grip, share: number): Grip {
	let mix = (start: number, end: number): number => start + (end - start) * share;
	return {
		at: [mix(from.at[0], to.at[0]), mix(from.at[1], to.at[1])],
		angle: mix(from.angle, to.angle),
	};
}

/** The grips of the striking hand for each view: at rest, gathered, halfway and struck. */
const GRIPS: Readonly<Record<Style, Readonly<Record<Moment["view"], readonly Grip[]>>>> = {
	swing: {
		down: [
			{ at: [-0.5, 0.85], angle: -32 },
			{ at: [-0.75, -0.85], angle: 28 },
			{ at: [-0.9, 0.2], angle: -75 },
			{ at: [0.1, 1], angle: -165 },
		],
		side: [
			{ at: [0.35, 0.95], angle: 118 },
			{ at: [-0.7, -0.8], angle: -48 },
			{ at: [0.9, -0.3], angle: 42 },
			{ at: [1, 0.4], angle: 100 },
		],
		up: [
			{ at: [0.5, 0.85], angle: 32 },
			{ at: [0.75, -0.85], angle: -28 },
			{ at: [0.9, 0], angle: 62 },
			{ at: [0.35, -0.75], angle: 8 },
		],
	},
	shoot: {
		down: [
			{ at: [-1.35, 0.45], angle: 270 },
			{ at: [0.6, 1.15], angle: 180 },
			{ at: [0.6, 1.25], angle: 180 },
			{ at: [0.6, 1.25], angle: 180 },
		],
		side: [
			{ at: [1.35, 0.5], angle: 90 },
			{ at: [1.35, 0.15], angle: 90 },
			{ at: [1.4, 0.15], angle: 90 },
			{ at: [1.4, 0.15], angle: 90 },
		],
		up: [
			{ at: [1.35, 0.45], angle: 90 },
			{ at: [-0.65, -2.1], angle: 0 },
			{ at: [-0.65, -2.25], angle: 0 },
			{ at: [-0.65, -2.25], angle: 0 },
		],
	},
	cast: {
		down: [
			{ at: [-0.55, 0.7], angle: 0 },
			{ at: [-0.75, -0.7], angle: 0 },
			{ at: [-0.6, 0.2], angle: -12 },
			{ at: [-0.3, 0.8], angle: -24 },
		],
		side: [
			{ at: [1.1, 0.5], angle: 14 },
			{ at: [1, -0.6], angle: 4 },
			{ at: [1.15, 0], angle: 26 },
			{ at: [1.2, 0.3], angle: 48 },
		],
		up: [
			{ at: [0.55, 0.7], angle: 0 },
			{ at: [0.75, -0.7], angle: 0 },
			{ at: [0.7, -0.2], angle: 4 },
			{ at: [0.6, -0.5], angle: 6 },
		],
	},
	thrust: {
		down: [
			{ at: [-0.75, 0.55], angle: 0 },
			{ at: [-0.55, -0.35], angle: 180 },
			{ at: [-0.4, 0.6], angle: 180 },
			{ at: [-0.1, 1.15], angle: 180 },
		],
		side: [
			{ at: [1.15, 0.45], angle: 0 },
			{ at: [-0.85, 0.1], angle: 90 },
			{ at: [0.6, 0.15], angle: 90 },
			{ at: [1.25, 0.2], angle: 90 },
		],
		up: [
			{ at: [0.75, 0.55], angle: 0 },
			{ at: [0.6, 0.5], angle: 0 },
			{ at: [0.4, -0.5], angle: 0 },
			{ at: [0.15, -1.25], angle: 0 },
		],
	},
	claw: {
		down: [
			{ at: [-0.4, 0.9], angle: 190 },
			{ at: [-0.85, -0.75], angle: -20 },
			{ at: [-0.6, 0.4], angle: 200 },
			{ at: [-0.05, 1], angle: 180 },
		],
		side: [
			{ at: [0.5, 0.8], angle: 120 },
			{ at: [-0.1, -1], angle: 0 },
			{ at: [1, 0.1], angle: 80 },
			{ at: [1.2, 0.4], angle: 100 },
		],
		up: [
			{ at: [0.4, 0.9], angle: 170 },
			{ at: [0.85, -0.75], angle: 20 },
			{ at: [0.7, -0.6], angle: 10 },
			{ at: [0.3, -0.9], angle: 0 },
		],
	},
	box: {
		down: [
			{ at: [-0.25, 0.2], angle: 0 },
			{ at: [0.35, 0.05], angle: 0 },
			{ at: [-0.2, 0.7], angle: 0 },
			{ at: [-0.5, 1.35], angle: 0 },
		],
		side: [
			{ at: [0.8, 0], angle: 90 },
			{ at: [-0.55, 0.2], angle: 90 },
			{ at: [1.2, 0.05], angle: 90 },
			{ at: [1.9, 0], angle: 90 },
		],
		up: [
			{ at: [0.3, 0.1], angle: 0 },
			{ at: [0.5, 0.5], angle: 0 },
			{ at: [0.1, -0.8], angle: 0 },
			{ at: [-0.2, -1.7], angle: 0 },
		],
	},
};

/** How far an attack is as the hand passes halfway. */
const HALFWAY = 0.6;

/** Where the striking hand is in a moment, as shares of the arm's length. */
function gripOf({ eased, isHurt, thrust, view }: Moment, style: Style): Grip {
	let [rest, gathered, half, struck] = GRIPS[style][view] as [Grip, Grip, Grip, Grip];
	if (isHurt) return style === "shoot" ? rest : between(rest, gathered, 0.3);
	if (thrust < 0) return between(rest, gathered, -thrust);
	if (thrust === 0) return rest;
	if (eased > 0) return between(struck, rest, eased);
	if (thrust < HALFWAY) return between(gathered, half, thrust / HALFWAY);
	return thrust < 1 ? half : struck;
}

/** Draws a creature on two legs in a moment. */
export function drawBiped(figure: Figure, build: Biped, moment: Moment): Figure {
	let { arm, feet, leg, neck, style, torso, x } = build;
	let { isHurt, isTired, phase, sink, step, thrust, view } = moment;
	let isSide = view === "side";
	/** A blow carries the body with it: back while it gathers and forward as it lands. */
	let push = isSide ? Math.round(isHurt ? -2 : thrust * 2) : 0;
	let hip = feet - leg.length + sink;
	let middle: Point = [x + push, hip - torso.height + 1];
	let shoulder = middle[1] - torso.height + arm.width + 0.5;
	let head: Point = [
		x + push + choose(0, [isSide && isHurt, -1], [isSide, 1]),
		shoulder - neck * (isTired ? 0.8 : 1) + (thrust > 0 && view !== "up" ? 1 : 0),
	];
	let hand = gripOf(moment, style);
	let turn = view === "up" ? 1 : -1;
	let spread = isSide ? 0 : (build.shoulders ?? torso.width - arm.width * 0.4);
	let shoulderAt = (side: number): Point => [middle[0] + spread * side, shoulder];
	let handAt = (side: number, { at }: Grip): Point => {
		let [startX, startY] = shoulderAt(side);
		let across = isSide || side === turn ? at[0] : -at[0];
		return [startX + across * arm.length, startY + at[1] * arm.length];
	};

	let drawArm = (side: number, grip: Grip, tones: Tones): Point => {
		let from = shoulderAt(side);
		let to = handAt(side, grip);
		let bend = isSide ? -1 : side;
		let hangsLow = style === "box" && isSide && thrust <= 0 ? 2.6 : 0;
		let elbow: Point = [(from[0] + to[0]) / 2 + bend, (from[1] + to[1]) / 2 + hangsLow];
		figure.draw(
			limb([from, elbow, to], arm.width, arm.width * 0.9, tones),
			ball(to[0], to[1], arm.width + 0.35, arm.width + 0.35, arm.hand),
		);
		return to;
	};
	/** A bow at rest hangs behind the body, which leaves the face in sight. */
	let hangs = style === "shoot" && (thrust === 0 || isHurt);
	let strike = (): void => {
		let at = handAt(isSide ? 0 : turn, hand);
		if (style !== "claw" && !hangs) build.held?.(figure, at, hand.angle, moment);
		drawArm(isSide ? 0 : turn, hand, arm.tones);
		if (style === "claw") build.held?.(figure, at, hand.angle, moment);
	};
	/** The other arm swings against the legs, or goes with the first when both attack. */
	let follow = (): void => {
		let lifted = build.lifts?.(moment) ?? null;
		if (lifted !== null) {
			let from = shoulderAt(isSide ? 0 : -turn);
			let way = isSide ? 1 : -turn;
			let placed = ([out, down]: Point): Point => [from[0] + out * way, from[1] + down];
			let [elbow, at] = [placed(lifted.elbow), placed(lifted.hand)];
			figure.draw(
				limb([from, elbow, at], arm.width, arm.width * 0.9, arm.tones),
				ball(at[0], at[1], arm.width + 0.35, arm.width + 0.35, arm.hand),
			);
			return;
		}
		let rest = GRIPS.claw[view][0]!;
		let grip: Grip = { ...rest, at: [rest.at[0] - (isSide ? 0.6 + step * 0.5 : 0), rest.at[1]] };
		if (style === "claw") grip = { ...hand, at: [hand.at[0] - (isSide ? 0.35 : 0), hand.at[1]] };
		if (style === "box") {
			let guard = GRIPS.box[view][0]!;
			grip = isSide ? { ...guard, at: [thrust === 0 ? 1.25 : 0.9, -0.2] } : guard;
		}
		if (style === "shoot" && thrust !== 0) {
			let drawn = thrust < 0 ? -thrust : 0.2;
			if (isSide) grip = { at: [0.6 - drawn * 0.8, 0.1], angle: 0 };
			else grip = { at: [0.5, view === "up" ? -0.2 : 0.75 - drawn * 0.5], angle: 0 };
		}
		let at = drawArm(isSide ? 0 : -turn, grip, arm.tones);
		build.other?.(figure, at, -hand.angle, moment);
	};
	let drawLegs = (): void => {
		if (leg.length === 0) return;
		for (let side of [-1, 1]) {
			let stride = step * side;
			let isStamping = build.stamps === true && phase === 0 && thrust < 0 && side > 0;
			let isTrailing = build.trails === phase && thrust > 0;
			let lifted = isStamping
				? leg.length * -0.6 * thrust
				: choose(0, [isTrailing, side > 0 ? 4 : 1.5], [stride > 0, 1.5]);
			let apart = isSide ? leg.apart * 0.35 * side + stride * leg.apart * 0.9 : leg.apart * side;
			let wide = thrust > 0 || isHurt ? side * (isSide ? 1.5 : 0.7) : 0;
			let back = isTrailing && isSide ? leg.length * 0.55 : 0;
			let foot: Point = [
				x + apart + wide - back,
				feet - leg.width - lifted + (isSide ? 0 : stride * 0.5),
			];
			let start: Point = [middle[0] + (isSide ? side * 0.5 : leg.apart * side), hip - 0.5];
			let toe = isSide ? 0.8 : 0;
			let sole: Shape = ball(foot[0] + toe, feet - 1.3 - lifted, leg.width + 0.8, 1.4, leg.foot);
			figure.draw(limb([start, foot], leg.width, leg.width, leg.tones), sole);
		}
	};
	let drawTorso = (): void => {
		figure.draw(
			ball(
				middle[0],
				middle[1],
				isSide ? torso.width * 0.85 : torso.width,
				torso.height,
				torso.tones,
			),
		);
		build.clothes?.(figure, middle, moment);
	};

	let isBehind = view === "up" && thrust > 0;
	let isRaised = thrust < 0 && style !== "shoot";
	if (view !== "up") build.back?.(figure, middle, moment);
	if (hangs) build.held?.(figure, handAt(isSide ? 0 : turn, hand), hand.angle, moment);
	if (isBehind || (view === "up" && style === "shoot" && thrust !== 0)) strike();
	if (isSide) follow();
	drawLegs();
	drawTorso();
	if (!isSide && !(isBehind || (view === "up" && style === "shoot" && thrust !== 0)) && isRaised) {
		strike();
	}
	if (isSide && isRaised) strike();
	if (!isSide && (view === "up" || style !== "shoot")) follow();
	if (view === "up") build.back?.(figure, middle, moment);
	figure.head([head[0], shoulder], () => build.head(figure, head, moment));
	if (!isSide && view === "down" && style === "shoot") {
		follow();
		strike();
	} else if (!isBehind && !isRaised && !(view === "up" && style === "shoot" && thrust !== 0)) {
		strike();
	}
	return figure;
}

/** A bow by the hand that holds it, which bends as the string is drawn. */
export function drawBow(
	figure: Figure,
	hand: Point,
	angle: number,
	drawn: number,
	size: number,
	{ arrow, string, wood }: { wood: Tones; string: string; arrow: Tones },
): void {
	let tip = (side: number, out: number, away: number): Point => {
		let along = reach(hand, angle + 90 * side, size * out);
		return reach(along, angle + 180, away);
	};
	let bend = size * (0.35 + drawn * 0.2);
	let pull = reach(hand, angle + 180, bend + drawn * size * 0.45);
	let ends = [tip(-1, 1, bend), tip(1, 1, bend)] as const;
	figure.mark(limb([ends[0], pull, ends[1]], 0.6, 0.6, string));
	figure.draw(
		limb(
			[ends[0], tip(-1, 0.55, bend * 0.25), hand, tip(1, 0.55, bend * 0.25), ends[1]],
			1.1,
			1.1,
			wood,
		),
	);
	if (drawn > 0.3) {
		figure.mark(limb([pull, reach(hand, angle, 4)], 0.6, 0.6, arrow));
	}
}
