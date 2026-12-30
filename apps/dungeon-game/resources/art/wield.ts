/**
 * Where every weapon goes in the character's hands: for each weapon, movement and side, the body to
 * draw and the place, the angle and the layer of what each hand holds. Whoever draws the character
 * only asks for a moment, so a weapon never leaves the hand that holds it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Finish } from "./finish";
import type { FightPose, Pose, View } from "./hero";
import type { HeldWeapon, Pull, WeaponKind } from "./weapons";

import { finishAt } from "./finish";

/** The side the character faces. */
export type Facing = "down" | "up" | "left" | "right";

/**
 * What the character does with a weapon. `swing` is for one hand, `heave` and `slam` for two, and
 * `whirl` turns a sling over the head, once for a whole share.
 */
export type Act = "rest" | "swing" | "heave" | "slam" | "thrust" | "draw" | "punch" | "whirl";

/** What a hand holds and how. Places are in units from the point between the character's feet. */
export interface Held {
	hand: "right" | "left";
	x: number;
	y: number;
	/** The angle, in radians, clockwise from pointing up; for a bow, from aiming to the right. */
	turn: number;
	/** The point of the drawing that stays in the hand, in its own pixels. */
	from: readonly [x: number, y: number];
	/** Whether it is drawn after the body. */
	isFront: boolean;
}

/** The character at a moment of a movement. */
export interface Stance {
	pose: Pose | FightPose;
	view: View;
	/** Whether the body is drawn mirrored, as it is to the left. */
	isMirrored: boolean;
	frame: number;
	held: Held[];
	/** The middle of each hand to draw last, over the handles in front of the body. */
	fists: ReadonlyArray<{ x: number; y: number }>;
	/** How far the string of a bow is. */
	pull: Pull;
}

/** What to ask for: the weapon that moves, what the other hand holds, and the moment. */
export interface Moment {
	weapon: WeaponKind;
	/** The hand that weapon is in, the right one unless it says otherwise and for what fills both. */
	hand?: Held["hand"];
	/** The weapon for one hand that waits in the other. */
	other?: HeldWeapon | null;
	act: Act;
	facing: Facing;
	/** How far through the movement, from 0 to 1. */
	share: number;
	/** The hit of the chain, which decides the way it swings and the fist it uses. */
	step?: number;
	/** How it moves when it ends its chain, or nothing for any other hit. */
	finish?: Finish | null;
	/** The frame of the walk, while resting. */
	stride?: number;
	/** How far a thrust or a bow turns away from the way the character faces, in radians, clockwise. */
	tilt?: number;
}

/** The point of each weapon that is held, in pixels of its drawing. A bow is held by its wood. */
export const GRIPS: Readonly<Record<Exclude<WeaponKind, "cestus">, readonly [number, number]>> = {
	dagger: [2.5, 7],
	"short-sword": [3.5, 9],
	"long-sword": [3.5, 10.5],
	"heavy-sword": [4.5, 17.5],
	hammer: [5.5, 14],
	spear: [2.5, 19],
	bow: [12.5, 8.5],
	staff: [4.5, 15],
	scepter: [3.5, 8.5],
	trident: [4.5, 20],
	sling: [3.5, 10.5],
	chakram: [5.5, 9],
};

/** Where to hold a long shaft to strike with its point, further back so it reaches further. */
const THRUST_GRIPS: Readonly<Partial<Record<WeaponKind, readonly [number, number]>>> = {
	spear: [2.5, 20],
	trident: [4.5, 21],
};

/** A place in the hand, before knowing which weapon is in it. */
type Place = Pick<Held, "x" | "y" | "turn" | "isFront">;

/** The angle that points the way each view faces. */
const AIMS: Readonly<Record<View, number>> = { up: 0, side: Math.PI / 2, down: Math.PI };

/** The blades the head would hide in an attack upwards. */
const BLADES: ReadonlySet<WeaponKind> = new Set<WeaponKind>([
	"dagger",
	"short-sword",
	"long-sword",
	"scepter",
]);

/** The weapons carried over the shoulder. */
const SHOULDERED: ReadonlySet<WeaponKind> = new Set<WeaponKind>(["heavy-sword", "hammer"]);

/** The long shafts, upright at rest with their end by the feet. */
const UPRIGHT: ReadonlySet<WeaponKind> = new Set<WeaponKind>(["spear", "staff", "trident"]);

/** A light weapon at rest in the right hand. From the side, in the hand nearer to whoever looks. */
const REST: Readonly<Record<View, Place>> = {
	down: { x: -6, y: -4.5, turn: -0.5, isFront: true },
	side: { x: 0.5, y: -4.5, turn: 1.15, isFront: true },
	up: { x: 6, y: -4.5, turn: 0.5, isFront: false },
};

/** A light weapon at rest in the far hand, seen from the side: the body is before it. */
const REST_FAR: Place = { x: 5, y: -6, turn: 0.55, isFront: false };

/** Something heavy at rest, over the shoulder and behind the head. */
const REST_HEAVY: Readonly<Record<View, Place>> = {
	down: { x: -6, y: -5, turn: -0.55, isFront: false },
	side: { x: 0, y: -5, turn: -0.75, isFront: false },
	up: { x: 6, y: -5, turn: 0.55, isFront: false },
};

/** A spear at rest, upright with its end by the feet. */
const REST_SPEAR: Readonly<Record<View, Place>> = {
	down: { x: -7, y: -5, turn: -0.08, isFront: true },
	side: { x: 0.5, y: -4.5, turn: 1.2, isFront: true },
	up: { x: 7, y: -5, turn: 0.08, isFront: false },
};

/** A sling at rest, hanging from the hand. */
const REST_SLING: Readonly<Record<View, Place>> = {
	down: { x: -6.5, y: -6.5, turn: Math.PI + 0.3, isFront: true },
	side: { x: 0.5, y: -6, turn: Math.PI + 0.15, isFront: true },
	up: { x: 6.5, y: -6.5, turn: Math.PI - 0.3, isFront: false },
};

/** The hand that turns a sling, over the head. */
const WHIRL: Readonly<Record<View, Omit<Place, "turn">>> = {
	down: { x: -7.5, y: -19, isFront: true },
	side: { x: -1, y: -23, isFront: true },
	up: { x: 7.5, y: -19, isFront: true },
};

/** A bow at rest, in the other hand. */
const REST_BOW: Readonly<Record<View, Place>> = {
	down: { x: 6.5, y: -5, turn: 0.15, isFront: true },
	side: { x: 6.5, y: -5.5, turn: 0.2, isFront: false },
	up: { x: -6.5, y: -5, turn: Math.PI - 0.15, isFront: false },
};

/** The hand of a one-handed swing, for the first hit; the second one mirrors it up and down. */
const SWING: Readonly<Record<View, Place>> = {
	down: { x: 2.5, y: -5, turn: 0, isFront: true },
	side: { x: 6, y: -6.5, turn: 0, isFront: true },
	up: { x: 5.5, y: -9, turn: 0, isFront: false },
};

/**
 * A blade in an attack upwards, seen whole beside the head: it opens to the side of its hand, and the
 * next hit brings it back the same way.
 */
const BESIDE = {
	swing: { x: 7.5, y: -9.5, isFront: false },
	from: -0.15,
	arc: 1.7,
	thrust: [
		{ x: 8, y: -7, turn: 0.15, isFront: false },
		{ x: 8.5, y: -11, turn: 0.12, isFront: false },
	],
} as const;

/** Both hands with something heavy raised, halfway through its swing, and against the ground. */
const HEAVE: Readonly<Record<View, readonly [Place, Place, Place]>> = {
	down: [
		{ x: -5, y: -8.5, turn: -0.5, isFront: true },
		{ x: 0, y: -5, turn: 0, isFront: true },
		{ x: 0, y: -4, turn: 0, isFront: true },
	],
	side: [
		{ x: 5, y: -8, turn: 0.25, isFront: false },
		{ x: 5.5, y: -7, turn: 0, isFront: true },
		{ x: 5, y: -4.5, turn: 0.18, isFront: true },
	],
	up: [
		{ x: 6, y: -9.5, turn: 0.45, isFront: false },
		{ x: 0, y: -14, turn: 0, isFront: false },
		{ x: 0, y: -13, turn: 0, isFront: false },
	],
};

/** The hand held back, and at the end of a thrust. */
const THRUST: Readonly<Record<View, readonly [Place, Place]>> = {
	down: [
		{ x: -6, y: -6, turn: 0, isFront: true },
		{ x: -4, y: -4.5, turn: 0, isFront: true },
	],
	side: [
		{ x: -3, y: -5, turn: -0.06, isFront: true },
		{ x: 6, y: -7, turn: 0, isFront: true },
	],
	up: [
		{ x: 6, y: -6, turn: 0, isFront: false },
		{ x: 6, y: -9.5, turn: 0, isFront: false },
	],
};

/** The wood of a bow being drawn. Up and down it is seen shorter, so its string never goes all the way. */
const DRAW: Readonly<Record<View, Place & { fullest: Pull }>> = {
	down: { x: 0, y: -3.5, turn: Math.PI / 2, isFront: true, fullest: "half" },
	side: { x: 7.5, y: -7, turn: 0, isFront: true, fullest: "full" },
	up: { x: 0, y: -25, turn: -Math.PI / 2, isFront: false, fullest: "half" },
};

/** How much further a hand on the far side of the body is, seen from the side. */
const FAR = { x: 1, y: -1 } as const;

/** The left hand while the right one swings across the body: out of the way of its blade. */
const APART: Readonly<Record<View, Place>> = {
	down: { x: 7.5, y: -6.5, turn: 0.95, isFront: true },
	side: { x: -4.5, y: -5.5, turn: -1.3, isFront: false },
	up: { x: -7.5, y: -6.5, turn: -0.95, isFront: false },
};

/** How far apart two hands hold the handle of a heavy weapon, from its point in the main hand. */
const SPREAD = 3;

/** How wide each kind of swing is, in radians. */
const ARCS = { swing: 2.5, heave: 3.4 } as const;

/** The shares of a movement at which its body changes. */
export const HEAVE_FROM = 0.3;
export const SLAM_AT = { fall: 0.4, ground: 0.58 } as const;
const THRUST_FROM = 0.35;
const DRAW_AT = { half: 0.2, full: 0.45, loose: 0.85 } as const;

/** Gives a hand its weapon. */
function hold(hand: Held["hand"], weapon: Exclude<WeaponKind, "cestus">, place: Place): Held {
	let { isFront, turn, x, y } = place;
	return { hand, x, y, turn, isFront, from: GRIPS[weapon] };
}

/** A place on the other side of the body. */
function across(place: Place): Place {
	return { ...place, x: -place.x, turn: -place.turn };
}

/** The part of a movement after a moment of it, from 0 to 1. */
function after(share: number, from: number): number {
	return Math.min(1, Math.max(0, (share - from) / (1 - from)));
}

/** A stance before it is mirrored for the left. */
type Body = Omit<Stance, "view" | "isMirrored" | "pull" | "fists"> & { pull?: Pull };

/** What the left hand holds while the right one rests or strikes. The near one is before the body. */
function waiting({ act, facing, other }: Moment, view: View): Held[] {
	if (!other) return [];
	let isNear = facing === "left";
	if (act !== "rest" && act !== "punch") {
		return [hold("left", other, { ...APART[view], isFront: isNear || APART[view].isFront })];
	}
	if (view !== "side") return [hold("left", other, across(REST[view]))];
	return [hold("left", other, isNear ? REST.side : REST_FAR)];
}

/** The hands to draw over what they hold: one on each handle, and a second one on a heavy weapon. */
export function fistsOf(held: Held[], weapon: WeaponKind): Stance["fists"] {
	return held
		.filter(({ isFront }) => isFront)
		.flatMap(({ turn, x, y }) => {
			if (!SHOULDERED.has(weapon)) return [{ x, y }];
			let along = { x: x + Math.sin(turn) * SPREAD, y: y - Math.cos(turn) * SPREAD };
			return [{ x, y }, along];
		});
}

/** The character walking or standing. */
function rest(moment: Moment, view: View): Body {
	let { stride = 0, weapon } = moment;
	let bob = stride % 2 === 1 ? 1 : 0;
	let place = REST[view];
	if (SHOULDERED.has(weapon)) place = REST_HEAVY[view];
	else if (weapon === "sling") place = REST_SLING[view];
	else if (UPRIGHT.has(weapon) && moment.facing !== "left") place = REST_SPEAR[view];
	else if (weapon === "bow") {
		place = { ...REST_BOW[view], isFront: REST_BOW[view].isFront || moment.facing === "left" };
	} else if (moment.facing === "left") place = REST_FAR;
	let held = weapon === "cestus" ? [] : [hold(weapon === "bow" ? "left" : "right", weapon, place)];
	return {
		pose: "walk",
		frame: stride,
		held: [...held, ...waiting(moment, view)].map((one) => ({ ...one, y: one.y + bob })),
	};
}

/** The character through a movement of its weapon. */
function move(moment: Moment, view: View): Body {
	let { act, finish = null, share, step = 0, weapon } = moment;
	let side = step % 2 === 1 ? -1 : 1;
	let aim = AIMS[view];
	if (finish !== null && weapon !== "cestus") {
		let { body, turn, ...place } = finishAt(finish, view, share);
		let held = hold("right", weapon, { ...place, turn: aim + turn });
		return { pose: body[0], frame: body[1], held: [held, ...waiting(moment, view)] };
	}
	if (act === "punch" || weapon === "cestus") {
		return { pose: "jab", frame: Math.min(2, step), held: waiting(moment, view) };
	}
	switch (act) {
		case "swing": {
			let place = side === -1 && view !== "side" ? across(SWING[view]) : SWING[view];
			let turn = aim + (share - 0.5) * ARCS.swing * side;
			let held = hold("right", weapon, { ...place, turn });
			if (view === "up" && BLADES.has(weapon)) {
				let opened = BESIDE.from + (side === 1 ? share : 1 - share) * BESIDE.arc;
				held = hold("right", weapon, { ...BESIDE.swing, turn: opened });
				return { pose: "strike", frame: 0, held: [held, ...waiting(moment, view)] };
			}
			return { pose: "strike", frame: side === 1 ? 0 : 1, held: [held, ...waiting(moment, view)] };
		}
		case "heave": {
			let [raised, swung] = HEAVE[view];
			if (share < HEAVE_FROM)
				return { pose: "heave", frame: 0, held: [hold("right", weapon, raised)] };
			let turn =
				aim + (after(share, HEAVE_FROM) - 0.5) * ARCS.heave * (view === "down" ? -side : side);
			return { pose: "heave", frame: 1, held: [hold("right", weapon, { ...swung, turn })] };
		}
		case "slam": {
			let frame = Object.values(SLAM_AT).filter((from) => share >= from).length;
			let place = HEAVE[view][frame]!;
			let turn = frame === 0 ? place.turn : aim + place.turn - (frame === 1 ? 0.8 : 0);
			return { pose: "heave", frame, held: [hold("right", weapon, { ...place, turn })] };
		}
		case "thrust": {
			let frame = share < THRUST_FROM ? 0 : 1;
			let places = view === "up" && BLADES.has(weapon) ? BESIDE.thrust : THRUST[view];
			let place = places[frame]!;
			let held = hold("right", weapon, { ...place, turn: aim + place.turn });
			held.from = THRUST_GRIPS[weapon] ?? held.from;
			return { pose: "thrust", frame, held: [held, ...waiting(moment, view)] };
		}
		case "whirl": {
			let held = hold("right", weapon, { ...WHIRL[view], turn: aim + share * Math.PI * 2 });
			return { pose: "heave", frame: 0, held: [held, ...waiting(moment, view)] };
		}
		case "draw": {
			let place = DRAW[view];
			let isLoose = share >= DRAW_AT.loose;
			let pull: Pull = "rest";
			if (!isLoose && share >= DRAW_AT.half) pull = share >= DRAW_AT.full ? place.fullest : "half";
			return { pose: "draw", frame: isLoose ? 1 : 0, held: [hold("left", weapon, place)], pull };
		}
		default:
			return rest(moment, view);
	}
}

/** The movements that point somewhere, so they follow the aim. */
const POINTS: ReadonlySet<Act> = new Set<Act>(["thrust", "draw"]);

/** The weapons that fill both hands, which look the same from either side. */
const FILLS_BOTH: ReadonlySet<WeaponKind> = new Set<WeaponKind>([
	...SHOULDERED,
	"bow",
	"cestus",
	"staff",
]);

/** The other side of the character, and its other hand. */
const MIRRORED = {
	facings: { down: "down", up: "up", left: "right", right: "left" },
	hands: { right: "left", left: "right" },
} as const;

/** A stance as a mirror shows it, with each thing in the other hand. */
function mirror(stance: Stance): Stance {
	let isSwing = stance.pose === "strike" && stance.view !== "side";
	let isPlain = isSwing || (stance.pose === "walk" && stance.view !== "side");
	return {
		...stance,
		frame: isSwing ? 1 - stance.frame : stance.frame,
		isMirrored: isPlain ? stance.isMirrored : !stance.isMirrored,
		held: stance.held.map((one) => ({
			...one,
			hand: MIRRORED.hands[one.hand],
			x: -one.x,
			turn: -one.turn,
		})),
		fists: stance.fists.map(({ x, y }) => ({ x: -x, y })),
	};
}

/** Moves what the right hand strikes with to the far side of the body, seen from its left. */
function reachFar(held: Held[], act: Act): Held[] {
	if (act === "rest") return held;
	return held.map((one) =>
		one.hand === "right" ? { ...one, x: one.x + FAR.x, y: one.y + FAR.y, isFront: false } : one,
	);
}

/**
 * The character at a moment of a movement. The left hand does as the right one in a mirror. From the
 * side, the near hand is before the body and the far one behind it.
 */
export function stanceOf(moment: Moment): Stance {
	let { act, facing, hand = "right", tilt = 0, weapon } = moment;
	if (hand === "left" && !FILLS_BOTH.has(weapon)) {
		let other: Moment = { ...moment, hand: "right", facing: MIRRORED.facings[facing], tilt: -tilt };
		return mirror(stanceOf(other));
	}
	let isLeft = facing === "left";
	let view: View = facing === "left" || facing === "right" ? "side" : facing;
	let body = act === "rest" ? rest(moment, view) : move(moment, view);
	let isFar = isLeft && !FILLS_BOTH.has(weapon);
	let striking = weapon === "bow" ? "left" : "right";
	let held = (isFar ? reachFar(body.held, act) : body.held).map((one) => {
		let lean = POINTS.has(act) && one.hand === striking ? tilt : 0;
		if (!isLeft) return { ...one, turn: one.turn + lean };
		let turn = (weapon === "bow" ? Math.PI - one.turn : -one.turn) + lean;
		return { ...one, x: -one.x, turn };
	});
	let fists = fistsOf(held, weapon);
	let reaching = isFar && act !== "rest" ? held.filter((one) => one.hand === "right") : [];
	fists = [...fists, ...reaching.map(({ x, y }) => ({ x, y }))];
	return { pull: "rest", ...body, held, fists, view, isMirrored: isLeft };
}
