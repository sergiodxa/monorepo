/**
 * How each weapon moves: its chain with when and whom each hit touches, the heavy hits of the weapons
 * for two hands, its charged attack, and how a bow is drawn. Powers are against the starting sword's.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Swing } from "../balance";
import type { WeaponKind } from "../types";

import { SPIN, STAMINA_COST, WEAPONS } from "../balance";

/** Anything the character hits with: a weapon, or bare fists. */
export type Fighting = WeaponKind | "fists";

/** The share of a hit during which it can touch something. */
export interface Edge {
	from: number;
	to: number;
}

/** One hit of a chain. */
export interface Blow extends Swing {
	/** Stamina it spends before endurance and armor change it. */
	cost: number;
	edge: Edge;
	/** Half the width of the straight line it covers, in place of an arc. */
	lane?: number;
	/** The foes it can touch, the closest first; a missing value is everyone it passes over. */
	targets?: number;
}

/** An attack released after holding the button. */
export interface Charged extends Blow {
	/** Seconds the button is held before it is ready. */
	hold: number;
}

/** How a weapon moves. */
export interface Moves {
	/** The hits in order; the last one is the finisher. */
	chain: ReadonlyArray<Blow>;
	/** The heavy hits a weapon for two hands has on the other button, one for each step of the chain. */
	heavy: ReadonlyArray<Blow> | null;
	charged: Charged;
}

/** When most hits touch something. */
export const EDGE: Edge = { from: 0.15, to: 0.75 };

/** When a slow weapon does, late enough for its start to be a signal. */
const LATE: Edge = { from: 0.38, to: 0.8 };

/** What a heavy hit multiplies of the quick one it takes the place of. */
export const HEAVY = { time: 1.45, power: 1.55, cost: 1.5, stun: 1.4 } as const;

/** What a weapon adds to the hits of its chain, and to the one that ends it. */
interface Handling {
	each?: Partial<Blow>;
	last?: Partial<Blow>;
	charged: Omit<Charged, "edge"> & { edge?: Edge };
}

/** The boxing of the cestus, which bare fists share. */
const BOXING: Handling = {
	each: { targets: 1, lunge: 100 },
	charged: {
		hold: 0.4,
		time: 0.3,
		power: 2.2,
		reach: 22,
		arc: 1.1,
		cost: 18,
		lunge: 130,
		effects: { push: 2.5, stun: 0.3 },
	},
};

/** How each weapon is handled, besides the numbers of its chain. */
const HANDLING: Readonly<Record<Exclude<Fighting, "bow">, Handling>> = {
	dagger: {
		each: { targets: 1, lunge: 100 },
		charged: {
			hold: 0.4,
			time: 0.26,
			power: 2,
			reach: 24,
			arc: 0.8,
			cost: 17,
			targets: 1,
			lunge: 190,
			effects: { pierce: 0.8 },
		},
	},
	"short-sword": {
		charged: { hold: 0.45, time: 0.34, power: 2.1, reach: 28, arc: 0.8, cost: 21, lunge: 180 },
	},
	"long-sword": {
		charged: { ...SPIN, arc: Math.PI, cost: STAMINA_COST.spin, edge: { from: 0, to: 1 }, lunge: 0 },
	},
	"heavy-sword": {
		each: { edge: { from: 0.3, to: 0.75 } },
		last: { edge: LATE },
		charged: {
			hold: 0.8,
			time: 0.6,
			power: 4,
			reach: 42,
			arc: Math.PI,
			cost: 36,
			edge: LATE,
			lunge: 0,
			effects: { push: 0.5 },
		},
	},
	hammer: {
		each: { edge: LATE },
		charged: {
			hold: 0.8,
			time: 0.6,
			power: 3.4,
			reach: 38,
			arc: Math.PI,
			cost: 36,
			edge: LATE,
			lunge: 0,
			effects: { stun: 1.6 },
		},
	},
	spear: {
		each: { lane: 8, targets: 1 },
		last: { lane: 9, targets: Infinity },
		charged: {
			hold: 0.5,
			time: 0.4,
			power: 2.4,
			reach: 54,
			arc: 0.4,
			lane: 10,
			cost: 25,
			lunge: 150,
			effects: { pierce: 0.3 },
		},
	},
	cestus: BOXING,
	staff: {
		charged: {
			hold: 0.5,
			time: 0.45,
			power: 1.6,
			reach: 38,
			arc: Math.PI,
			cost: 24,
			lunge: 0,
			effects: { push: 2.5 },
		},
	},
	scepter: {
		charged: {
			hold: 0.45,
			time: 0.4,
			power: 1.5,
			reach: 32,
			arc: 1.7,
			cost: 21,
			lunge: 0,
			effects: { push: 1.8, stun: 0.3 },
		},
	},
	trident: {
		each: { lane: 18, targets: 3 },
		last: { lane: 19, targets: 3 },
		charged: {
			hold: 0.5,
			time: 0.42,
			power: 2,
			reach: 44,
			arc: 0.6,
			lane: 19,
			cost: 27,
			targets: 3,
			lunge: 200,
			effects: { stun: 0.8 },
		},
	},
	fists: BOXING,
};

/** The heavy version of a quick hit. */
function heavier(blow: Blow): Blow {
	let { effects } = blow;
	let harder: Blow = {
		...blow,
		time: blow.time * HEAVY.time,
		power: blow.power * HEAVY.power,
		cost: blow.cost * HEAVY.cost,
		reach: blow.reach + 2,
	};
	if (effects?.stun === undefined) return harder;
	return { ...harder, effects: { ...effects, stun: effects.stun * HEAVY.stun } };
}

/** Puts a weapon's chain and its handling together. */
function movesFor(weapon: Exclude<Fighting, "bow">): Moves {
	let stats = WEAPONS[weapon === "fists" ? "cestus" : weapon];
	let { charged, each, last } = HANDLING[weapon];
	let chain = stats.chain.map((swing, step): Blow => {
		let ends = step === stats.chain.length - 1;
		return { cost: stats.stamina, edge: EDGE, ...swing, ...each, ...(ends ? last : null) };
	});
	return {
		chain,
		heavy: stats.hands === 2 ? chain.map(heavier) : null,
		charged: { edge: EDGE, ...charged },
	};
}

/** The moves of every weapon held in the hand. */
export const MOVES: Readonly<Record<Exclude<Fighting, "bow">, Moves>> = {
	dagger: movesFor("dagger"),
	"short-sword": movesFor("short-sword"),
	"long-sword": movesFor("long-sword"),
	"heavy-sword": movesFor("heavy-sword"),
	hammer: movesFor("hammer"),
	spear: movesFor("spear"),
	cestus: movesFor("cestus"),
	staff: movesFor("staff"),
	scepter: movesFor("scepter"),
	trident: movesFor("trident"),
	fists: movesFor("fists"),
};

/** One way of shooting the bow. The arrow gains from its weakest to its strongest while it is drawn. */
export interface Draw {
	/** Seconds of the shortest draw, and of the one that gives the arrow everything. */
	time: { least: number; full: number };
	power: { least: number; full: number };
	/** Pixels per second at full draw. */
	speed: number;
	range: number;
	/** The pause after letting go. */
	rest: number;
	cost: number;
	/** The foes an arrow goes through besides the one it stops in. */
	through: number;
	effects: Swing["effects"];
}

/** How a bow is drawn: what a tap keeps of a full arrow's power and speed, and the pause after it. */
const DRAWING = { least: 0.16, power: 0.4, speed: 0.7, rest: 0.2, through: 3 } as const;

/** The arrows of the bow, whose power belongs to a full draw. */
function drawsFor(heavy: boolean): Draw[] {
	let { arrow, chain, stamina } = WEAPONS.bow;
	return chain.map(({ effects, power, reach, time }, step) => ({
		time: { least: DRAWING.least * (heavy ? 2 : 1), full: time * (heavy ? HEAVY.time : 1) },
		power: {
			least: power * DRAWING.power * (heavy ? HEAVY.power : 1),
			full: power * (heavy ? HEAVY.power : 1),
		},
		speed: arrow?.speed ?? 0,
		range: reach,
		rest: DRAWING.rest * (heavy ? HEAVY.time : 1),
		cost: stamina * (heavy ? HEAVY.cost : 1),
		through: step === chain.length - 1 ? DRAWING.through : 0,
		effects,
	}));
}

/** The bow: quick arrows on one button and heavy ones on the other, the third in a row piercing. */
export const BOW: Readonly<Record<"chain" | "heavy", ReadonlyArray<Draw>>> = {
	chain: drawsFor(false),
	heavy: drawsFor(true),
};

/** What an arrow is worth after drawing for some seconds, from a tap to a full draw. */
export function drawn(
	draw: Draw,
	seconds: number,
): { share: number; power: number; speed: number } {
	let { full, least } = draw.time;
	let share = Math.min(1, Math.max(0, (seconds - least) / (full - least)));
	return {
		share,
		power: draw.power.least + (draw.power.full - draw.power.least) * share,
		speed: draw.speed * (DRAWING.speed + (1 - DRAWING.speed) * share),
	};
}

/** Whether a weapon fills both hands, which gives it a second set of hits. */
export function isTwoHanded(weapon: Fighting): boolean {
	return weapon === "fists" || WEAPONS[weapon].hands === 2;
}
