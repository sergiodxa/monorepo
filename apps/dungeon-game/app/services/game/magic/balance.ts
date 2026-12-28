/**
 * The numbers of magic, gathered in one place so playtesting changes them here. Times are seconds,
 * distances are art pixels, and power is measured like the sword's, whose first cut has 1.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SpellRank } from "./spells";

/** The spells a character can hold at once. */
export const SLOTS = 3;

/** Mana without training, its recovery each second, and the pause before it returns after a spell. */
export const MANA = { full: 40, perSecond: 2.2, delay: 1 } as const;

/**
 * What each point of the magic attribute adds: mana, and a share of its recovery. Past the first level
 * both come closer to the most they can be, with every level the character gains.
 */
export const MAGIC_POINTS = {
	mana: { each: 0.09, most: 260 },
	recovery: { each: 1 / 1000, most: 3.5 },
} as const;

/** Seconds between a spell and its echo, for a character whose spells sometimes repeat. */
export const ECHO_DELAY = 0.3;

/** How long the character stays slow after a spell leaves, and their speed then and while chanting. */
export const CASTING = { time: 0.22, speed: 34, chantSpeed: 24 } as const;

/** How long a press waits for the current action to end. */
export const SPELL_BUFFER = 0.18;

/** Seconds a button is held before it aims; one let go sooner is a tap, which leaves straight ahead. */
export const TAP = 0.15;

/** Seconds pointing the same way that send what lands on the floor as far as it can go. */
export const AIM_GROWS = 0.9;

/** How long the aim stays after the right stick is let go, so the same thumb can press a button. */
export const AIM_LINGER = 0.4;

/** Seconds one arrow key can stay down after the other of a diagonal, for a thumb that lifts both. */
export const KEYS_LIFT = 0.08;

/**
 * Half of the angle, in radians, where the aim finds a foe: narrow with the right stick or a finger,
 * where the player already chose, enough for the eight ways of the arrow keys to meet, and wide with
 * the character's front, for its four sides to meet.
 */
export const AIM_ASSIST = { front: 0.8, move: 0.4, stick: 0.18 } as const;

/** The casts that reach a foe a spell needs to leave a level: a base, and more for each level it has. */
export const PRACTICE: Readonly<Record<SpellRank, { base: number; perLevel: number }>> = {
	basic: { base: 4, perLevel: 1 },
	advanced: { base: 3, perLevel: 0.5 },
	superior: { base: 2, perLevel: 0.25 },
	ancestral: { base: 2, perLevel: 0.25 },
};

/** Magic experience for each foe a cast reaches, once per foe and cast. */
export const SPELL_EARNS: Readonly<Record<SpellRank, number>> = {
	basic: 4,
	advanced: 4,
	superior: 5,
	ancestral: 5,
};

/**
 * What a spell gains past its last effect: a share of its power, a smaller one of its price, and the levels
 * that set how soon both slow down.
 */
export const PAST_LAST = { gain: 0.25, costs: 0.15, pace: 5 } as const;

/** A number at level 1, and the one it reaches at the level of the last effect. */
export interface Growth {
	from: number;
	to: number;
}

/** What every spell has. */
export interface SpellNumbers {
	power: Growth;
	mana: Growth;
	/** Seconds before it can be cast again. */
	cooldown: Growth;
	/** Seconds its button is held before it leaves; zero for one that leaves at once. */
	chant: number;
	/** The life each of its hits takes once it is through the armor; a common foe has 1. */
	bite: number;
	/** How far away it reaches, or finds a foe to land on. */
	range: number;
}

/** What bounces: how many times, and how far away it finds another foe to go to. */
export const BOUNCE = { times: 1, reach: 90 } as const;

/** How far to a side of its way, in radians, a bolt that flies after foes still finds one. */
export const SEEKS = { arc: 1.6 } as const;

/** A bolt that explodes: how far it reaches, and its share of the damage and of the life around. */
export const EXPLOSION = { radius: 30, share: 0.7, bite: 0.5 } as const;

/**
 * The share of a push of the wind each kind of foe gives in to. One fixed to the floor never moves, and
 * the ones that fight alone, the giants and the strong ones are heavier than the rest.
 */
export const SWAY = { common: 1, strong: 0.6, giant: 0.3, lone: 0.15 } as const;

/** What a spell leaves on the floor: its radius, its time, its rhythm and its shares of damage and life. */
export const LEFTOVER = { radius: 30, time: 3, every: 0.5, power: 0.35, bite: 0.25 } as const;

/** The zone a weapon leaves under a foe: its radius, its rhythm, and its shares of the hit and of life. */
export const GEAR_ZONE = { radius: 18, every: 0.5, power: 0.25, bite: 0.15 } as const;

/** Seconds a foe burns after a spell that burns touches it. */
export const BURN = 2.5;

/** Seconds a foe is slowed after a spell that slows touches it. */
export const SLOWED = 2;

/** Seconds a foe stays soaked after a spell of water touches it, and once that spell soaks for longer. */
export const SOAKED = { brief: 3, long: 6 } as const;

/** Seconds a hit leaves a foe open: a plain one, one that repeats, and the ones that stun. */
export const OPENING = { plain: 0.3, repeated: 0.12 } as const;

/** How fast a push starts, in pixels each second: of a plain hit, and of a spell that pushes. */
export const SPELL_PUSH = { plain: 60, strong: 260 } as const;

/**
 * Kagutsuchi's blessing: how close a foe has to be for fire to pass to it, the share of the time left
 * that it burns, and the shortest fire that still passes.
 */
export const FIRE_SPREAD = { reach: 30, share: 0.7, least: 0.5 } as const;

/** How far ahead an ally rises with nobody in front, how far short of a foe, and the ring that shows it. */
export const RISING = { ahead: 34, short: 20, radius: 10 } as const;

/** The share of a staff's or a scepter's strength that goes to a spell that works with the weapon in the hands. */
export const WIELDED = { rod: 0.6 } as const;
