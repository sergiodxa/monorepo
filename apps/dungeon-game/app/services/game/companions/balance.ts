/**
 * Every number of the companions hired at the Guild, gathered so playtesting changes them here: what they
 * cost, when they come, how they fight and what an opening is worth.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { GuildWay, Touch } from "./cast";

/**
 * The notice board: how many offer their company each day, at least and at most, of whom one at most brings
 * the news, and the days somebody who was carried home rests before offering it again.
 */
export const BOARD = { least: 3, most: 4, news: 1, rests: 2 } as const;

/**
 * The advance, in expeditions to the deepest floor reached, by the steps of trust from the first one; and the
 * share of the value of the crystals picked up that each companion keeps. In a city below they ask for
 * `below` more of the advance of the town for each stratum over it.
 */
export const PAY = { advance: [0.13, 0.12, 0.11, 0.1], share: 0.15, below: 0.25 } as const;

/** The most companions at once, whether they were hired or asked for help. The allies of a spell never count. */
export const PLACES = { companions: 2 } as const;

/**
 * Trust: the trips finished together that bring each step after the first, and the floors walked that make
 * a trip count when it had no boss and no mission.
 */
export const TRUST = { trips: [2, 5, 10], floors: 3 } as const;

/**
 * Seconds the companions fight on after the last hit of the character or of an ally of their spells. The time spent
 * preparing the next one is not counted, up to the seconds the allies of a spell wait.
 */
export const JOINS = { grace: 3 } as const;

/** The words of the companions: seconds from one to the next, unless they cannot wait, and how long each stays. */
export const VOICE = { every: 20, lasts: 3.6 } as const;

/** Seconds from one warning of a companion about the character's things to the next, at the least. */
export const WARNINGS = { every: 60 } as const;

/**
 * How strong a companion is: what each floor of the first level they are up to adds to their hits, the wounds
 * a whole hit takes from a foe, and the share of the life they get back each second with no fight around.
 */
export const COMPANION = { grows: 0.1, bite: 0.6, heals: 0.02 } as const;

/** The power of the hits that bring somebody of each way to their knees, on the first floor. */
export const LIVES = {
	guard: 3.8,
	archer: 2.7,
	heavy: 4,
	quick: 3.5,
	mage: 2.3,
	caller: 2.5,
} as const satisfies Record<GuildWay, number>;

/**
 * The attacks of each way, in seconds, pixels and shares of a hit. `share` is what each one has of the power
 * and the wounds of a whole hit; `draws` multiplies the distance foes count to them, under 1 to call them.
 */
export const FIGHTS = {
	guard: {
		speed: 60,
		draws: 0.8,
		presses: 45,
		windup: 0.42,
		strike: 0.2,
		rest: 1.15,
		share: 0.8,
	},
	heavy: { speed: 52, draws: 0.9, presses: 40, windup: 0.75, strike: 0.24, rest: 1.35, share: 1.7 },
	quick: {
		speed: 88,
		draws: 1.15,
		presses: 70,
		windup: 0.26,
		strike: 0.16,
		rest: 0.62,
		share: 0.65,
	},
	archer: {
		speed: 62,
		draws: 1.25,
		presses: 0,
		windup: 0.55,
		strike: 0.15,
		rest: 0.95,
		share: 0.7,
		reach: 160,
		shot: { speed: 270, radius: 8, range: 230, spread: 0, keeps: 80, holds: false },
	},
	mage: {
		speed: 54,
		draws: 1.4,
		presses: 0,
		windup: 0.75,
		strike: 0.15,
		rest: 1.35,
		share: 1,
		reach: 130,
		shot: {
			speed: 160,
			radius: 9,
			range: 190,
			spread: 0,
			keeps: 70,
			holds: false,
			burst: { radius: 26, share: 0.55 },
		},
	},
	caller: {
		speed: 58,
		draws: 1.25,
		presses: 0,
		windup: 0.4,
		strike: 0.15,
		rest: 1.25,
		share: 0.7,
		reach: 120,
		shot: { speed: 200, radius: 11, range: 170, spread: 0, keeps: 60, holds: false },
	},
} as const;

/** What a shield leaves of a hit from the front, and the least half arc a blow in the hand covers, in radians. */
export const HOLDS = { shield: 0.3, arc: 0.7 } as const;

/** Seconds and strength of what a hit of each touch leaves: with any hit, and with the signature move. */
export const TOUCHES = {
	stun: { hit: 0, move: 1.1 },
	push: { hit: 0.8, move: 2.2 },
	pierce: { hit: 0.25, move: 0.8 },
	burn: { hit: 1, move: 3 },
	slow: { hit: 1.2, move: 3.5 },
	poison: { hit: 1.2, move: 3.5 },
} as const satisfies Record<Touch, { hit: number; move: number }>;

/**
 * The signature move: seconds from one to the next and before the first of a fight, its longer signal by
 * the way, how near the character its foe has to be for them to use it, and its share of a whole hit.
 */
export const SIGNATURE = {
	waits: { from: 4, to: 6.5 },
	first: { from: 0.3, to: 1 },
	windup: { guard: 0.55, archer: 0.65, heavy: 0.75, quick: 0.45, mage: 0.6, caller: 0.55 },
	within: 150,
	share: 0.7,
	around: 32,
} as const;

/**
 * An opening: the seconds a foe stays open by the trust of who opened it, the share of them a boss does, and
 * the seconds one that is no boss is left unable to act.
 */
export const OPENING = { lasts: [1.5, 1.7, 1.9, 2.1], boss: 0.7, stuns: 0.9 } as const;

/**
 * The blow of the character on an open foe: what multiplies its power and its wounds, what does on a boss,
 * and the wounds a hit needs to be worth spending the opening. One in `told` calls for some words.
 */
export const TEAM_BLOW = { power: 1.75, boss: 1.3, least: 0.3, told: 3 } as const;

/**
 * Being on their knees: the seconds somebody holds out, the ones helping them up takes, how near the
 * character has to be, the share of the life they stand up with and the seconds nothing reaches them then.
 */
export const KNEELING = { lasts: 20, helps: 1.5, near: 28, life: 0.4, safe: 1.5 } as const;

/**
 * How they look after themselves: the share of the dangers they see coming, how long before one lands they
 * roll or raise the shield, and the seconds before one that is only on the floor is worth walking away from.
 */
export const CARE = { sees: 0.8, rolls: 0.24, braces: 0.5, walks: 1.4 } as const;

/** A roll of theirs: its seconds, its pixels each second, and the seconds before the next one. */
export const ROLL = { time: 0.3, speed: 190, rests: 1.4 } as const;

/**
 * How they stand in a fight: how far from the character a foe can be for them to go for it, how far they stay
 * from them while they only defend, how near a foe they let come then, the seconds they try to get behind one,
 * and what a foe out of sight counts as further, in pixels.
 */
export const STANDS = { fights: 180, defends: 42, room: 34, flanks: 1.3, around: 60 } as const;

/**
 * What they leave to the character: the share of the life of a boss or of a foe of the mission no hit of
 * theirs goes past, and what one they finish teaches, as the share of the hits it would have taken.
 */
export const LEAVES = { life: 0.03, hits: 3, learns: 0.5 } as const;

/** What each companion in the room adds to the life of a boss, as a share of it. */
export const BOSS_LIFE = 0.4;

/** The helper of a caller: how far beside them it waits, or behind when seen from the side, and the pixels each second it comes back at. */
export const HELPER = { beside: 15, behind: 13, returns: 170 } as const;

/**
 * A neighbor being taken to a floor: the power of the foes' hits of that floor that brings them to their knees,
 * their pixels each second, how much further than they are foes count them, on their feet and crouching, how far
 * behind the character they walk and how far they let them go before they get up, how near a foe makes them back
 * off and crouch, the seconds they stay down at least, how near the character they arrive, and the seconds they
 * stay to say goodbye.
 */
export const ESCORT = {
	life: 4.5,
	speed: 74,
	draws: { up: 1.5, down: 2.6 },
	behind: 40,
	leaves: 120,
	flees: 74,
	cowers: 40,
	crouches: 0.7,
	arrives: 70,
	stays: 4,
} as const;
