/**
 * The numbers of the allies a spell calls. Times are seconds, distances are art pixels, life is measured
 * by the power of the hits it takes to end it, and power like the sword's, whose first cut has 1.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DamageType } from "../damage";
import type { SpellId } from "../magic/spells";

/** The allies, each called by its own spell. */
export const ALLY_KINDS = ["warrior", "archer", "mage", "golem"] as const;

/** One of the allies. */
export type AllyKind = (typeof ALLY_KINDS)[number];

/** What every ally is. */
export interface AllyNumbers {
	spell: SpellId;
	damage: DamageType;
	/** Whether it is a being of its element: only one of all of them comes with the character. */
	isElemental: boolean;
	/** Pixels each second between attacks. */
	speed: number;
	/** The power of the hits that end it at level 1 of its spell, and at the level of its last effect. */
	life: { from: number; to: number };
	/**
	 * The share of a hit that reaches it from the front, and from anywhere else. Under 1 at the front is a
	 * shield, and a hit on it leaves what the ally is doing as it was.
	 */
	guards: { front: number; rest: number };
	/** Whether a hit from any side leaves what it is doing as it was. */
	isFirm: boolean;
	/** What foes multiply their distance to it by when they choose whom to attack: under 1 calls them. */
	draws: number;
	/** The distance it attacks from, and half of the arc its blow covers, in radians. */
	reach: number;
	arc: number;
	/** Pixels each second it keeps coming at a foe that steps back during its signal. */
	presses: number;
	/** The signal before each strike, the moment of the strike, and the pause after it. */
	windup: number;
	strike: number;
	rest: number;
}

/** The four allies. */
export const ALLIES: Readonly<Record<AllyKind, AllyNumbers>> = {
	warrior: {
		spell: "skeleton-warrior",
		damage: "slash",
		isElemental: false,
		speed: 62,
		life: { from: 2.4, to: 2.6 },
		guards: { front: 0.7, rest: 1 },
		isFirm: false,
		draws: 0.9,
		reach: 24,
		arc: 1,
		presses: 45,
		windup: 0.45,
		strike: 0.2,
		rest: 1.05,
	},
	archer: {
		spell: "skeleton-archer",
		damage: "pierce",
		isElemental: false,
		speed: 60,
		life: { from: 2, to: 2.2 },
		guards: { front: 1, rest: 1 },
		isFirm: false,
		draws: 1.5,
		reach: 160,
		arc: 0,
		presses: 0,
		windup: 0.5,
		strike: 0.15,
		rest: 0.6,
	},
	mage: {
		spell: "skeleton-mage",
		damage: "darkness",
		isElemental: false,
		speed: 56,
		life: { from: 2.3, to: 2.5 },
		guards: { front: 1, rest: 1 },
		isFirm: false,
		draws: 1.4,
		reach: 125,
		arc: 0,
		presses: 0,
		windup: 0.7,
		strike: 0.15,
		rest: 1.1,
	},
	golem: {
		spell: "golem",
		damage: "blunt",
		isElemental: true,
		speed: 44,
		life: { from: 10, to: 11 },
		guards: { front: 0.8, rest: 0.8 },
		isFirm: true,
		draws: 0.55,
		reach: 32,
		arc: 1.2,
		presses: 42,
		windup: 0.75,
		strike: 0.25,
		rest: 1.4,
	},
};

/** How much less than an ally's own numbers a boss heeds who calls it: 1 would only look at the distance. */
export const BOSS_HEEDS = 0.4;

/** What the one a foe already attacks is worth over the rest, so it does not turn back and forth. */
export const KEEPS_AT = 0.75;

/**
 * How much of the character's magic an ally's hits get, as an exponent of the power of their spells. An ally
 * strikes again and again for the mana of one cast, so it gets much less of it than a spell that lands once.
 */
export const GROWS = 0.1;

/**
 * What training adds to an ally's life, so a character with the magic and the practice of a floor has allies
 * that stand about as many blows there as on the first ones. `magic` is a share for the times the power of
 * their spells has doubled, raised to `bend`, so it is small at first and keeps up with the foes below.
 * `practice` is what the levels of the ally's spell add with no last one, each a little less past `pace`.
 */
export const LASTS = {
	magic: { share: 0.22, bend: 1.6 },
	practice: { gain: 0.22, pace: 5 },
} as const;

/**
 * Seconds before the armor and the shield the character wears answer the same foe again for its blows on
 * allies, all of them together, and the ones it is safe from their stun after coming out of it.
 */
export const ANSWERS = { again: 3, stun: 3 } as const;

/** Seconds an ally takes to rise, is safe after a hit, and staggers when a hit stops it. */
export const ALLY_TIMES = { rise: 0.7, safe: 0.5, stagger: 0.3, bar: 4 } as const;

/**
 * How long allies fight for a character who strikes nobody: seconds they stay whole, and seconds they would
 * last from then on with nobody hitting them. A blow or a spell that reaches a foe starts the count again.
 */
export const ALONE = { grace: 5, lasts: 10 } as const;

/** How far from the character an ally fights, and the speed it goes after them at, as a share of its own. */
export const LEASH = { fights: 300, runs: 2, far: 60 } as const;

/** How near the character a foe that has noticed nobody has to be for an ally to start the fight. */
export const STARTS = { near: 150 } as const;

/**
 * The orders to an ally: how far ahead of the character a spot can be, how near one it arrives and fights,
 * the seconds it waits there with nobody to fight, the ones without getting closer before an archer shoots
 * from where it is, and what a foe out of sight counts as further. Under
 * `renews` of its life, a spell that is ready calls it again instead of sending it.
 */
export const ORDERS = {
	far: 120,
	arrives: 10,
	around: 90,
	waits: 4,
	blocked: 0.3,
	unseen: 1000,
	renews: 0.35,
} as const;

/** How near the character an ally waits, and how near them it steps aside. */
export const COMPANY = { near: 30, aside: 15, apart: 17, beside: 24 } as const;

/** When an ally left behind appears beside the character: how far it is, or how long it has been stuck. */
export const CATCHES_UP = { far: 230, stuck: 2.5 } as const;

/** What an ally that attacks from far away shoots, and how it stands. */
export interface ShotNumbers {
	/** Pixels each second it flies, how close it passes to a foe to hit, and how far it goes. */
	speed: number;
	radius: number;
	range: number;
	/** The angle between two that leave at once, in radians. */
	spread: number;
	/** The closest to a foe the ally likes to be. */
	keeps: number;
	/** Whether it stays on the spot it was sent to and shoots from there. */
	holds: boolean;
}

/** The shots of each ally that has any. */
export const SHOTS: Readonly<Partial<Record<AllyKind, ShotNumbers>>> = {
	archer: { speed: 270, radius: 8, range: 230, spread: 0.1, keeps: 84, holds: true },
	mage: { speed: 150, radius: 9, range: 190, spread: 0.26, keeps: 64, holds: false },
};

/** How far a dart of the mage explodes, the share it does there, and the radians each second one turns. */
export const DARTS = { explodes: 26, share: 0.6, turns: 3.2 } as const;

/** What the effects of the four spells are worth on an ally's hit, and on the ally. */
export const ALLY_EFFECTS = {
	push: 1.6,
	/** The foes an arrow goes through before the one that stops it. */
	through: 1,
	/** Seconds a hit that stuns leaves a foe open, and how long the same ally waits to stun again. */
	stun: 0.7,
	stunEvery: 8,
	poison: 3,
	/** What the life of an ally that lasts longer is multiplied by. */
	endure: 1.25,
	/** What a hit given back has of the ally's own, in power and in wounds, and how near its owner is. */
	reflect: { share: 0.7, near: 46 },
	/** How far the golem's blow on the ground reaches, all around it. */
	ground: 40,
	/** What the golem does as it falls. */
	burst: { radius: 48, power: 1.2 },
} as const;

/** The magic a hit of an ally teaches the character. */
export const ALLY_EARNS = 2.5;

/** The ally a spell calls, or null for a spell that calls nobody. */
export function calledBy(spell: SpellId): AllyKind | null {
	return ALLY_KINDS.find((kind) => ALLIES[kind].spell === spell) ?? null;
}

/** Whether calling an ally sends another one away: the same one, or any elemental for an elemental. */
export function takesPlaceOf(kind: AllyKind, other: AllyKind): boolean {
	return kind === other || (ALLIES[kind].isElemental && ALLIES[other].isElemental);
}
