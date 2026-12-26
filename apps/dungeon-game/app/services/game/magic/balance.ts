/**
 * The numbers of magic, gathered in one place so playtesting changes them here. Times are seconds,
 * distances are art pixels, and power is measured like the sword's, whose first cut has 1.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SpellId, SpellRank } from "./spells";

/** The spells a character can hold at once. */
export const SLOTS = 3;

/** Mana without training, its recovery each second, and the pause before it returns after a spell. */
export const MANA = { full: 40, perSecond: 2, delay: 1 } as const;

/**
 * What each point of the magic attribute adds: mana, and a share of its recovery. Past the first level
 * both come closer to the most they can be, with every level the character gains.
 */
export const MAGIC_POINTS = {
	mana: { each: 0.09, most: 260 },
	recovery: { each: 1 / 1000, most: 3.5 },
} as const;

/**
 * What a basic attack spell costs besides its own mana: this share of it for each time the bar of
 * {@link MANA} fits again in the character's. A bar as it is at the start pays the spell alone.
 */
export const DEEP_BAR = { each: 0.45 } as const;

/** Seconds between a spell and its echo, for a character whose spells sometimes repeat. */
export const ECHO_DELAY = 0.3;

/** How long the character stays slow after a spell leaves, and their speed then and while chanting. */
export const CASTING = { time: 0.22, speed: 34, chantSpeed: 24 } as const;

/** How long a press waits for the current action to end. */
export const SPELL_BUFFER = 0.18;

/** Seconds a button is held before it aims; one let go sooner is a tap, which leaves straight ahead. */
export const TAP = 0.15;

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
};

/** Magic experience for each foe a cast reaches, once per foe and cast. */
export const SPELL_EARNS: Readonly<Record<SpellRank, number>> = {
	basic: 4,
	advanced: 4,
	superior: 5,
};

/** What damage gains past the last effect: a share of it, and the levels that set how soon it slows. */
export const PAST_LAST = { gain: 0.25, pace: 5 } as const;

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

/**
 * Every spell. The ones that hit again and again take a little life each time, and the power and the bite
 * of one that calls an ally are those of the ally's hits.
 */
export const SPELL_NUMBERS: Readonly<Record<SpellId, SpellNumbers>> = {
	fireball: {
		power: { from: 2, to: 3.6 },
		mana: { from: 10, to: 7 },
		cooldown: { from: 1.3, to: 0.85 },
		chant: 0,
		bite: 1,
		range: 190,
	},
	"wall-of-flames": {
		power: { from: 1.8, to: 4.4 },
		mana: { from: 22, to: 15 },
		cooldown: { from: 8, to: 5.5 },
		chant: 0,
		bite: 0.5,
		range: 90,
	},
	meteor: {
		power: { from: 5, to: 13 },
		mana: { from: 38, to: 26 },
		cooldown: { from: 16, to: 10 },
		chant: 1.4,
		bite: 2,
		range: 130,
	},
	shard: {
		power: { from: 1.75, to: 3.2 },
		mana: { from: 8, to: 5.5 },
		cooldown: { from: 1, to: 0.65 },
		chant: 0,
		bite: 1,
		range: 210,
	},
	blizzard: {
		power: { from: 1.4, to: 3.5 },
		mana: { from: 24, to: 16 },
		cooldown: { from: 9, to: 6 },
		chant: 0,
		bite: 0.34,
		range: 110,
	},
	"ice-prison": {
		power: { from: 4.6, to: 12 },
		mana: { from: 34, to: 23 },
		cooldown: { from: 14, to: 9 },
		chant: 1.1,
		bite: 2,
		range: 130,
	},
	spark: {
		power: { from: 1.2, to: 2.3 },
		mana: { from: 5.5, to: 4 },
		cooldown: { from: 0.75, to: 0.55 },
		chant: 0,
		bite: 0.6,
		range: 96,
	},
	"chain-lightning": {
		power: { from: 2.6, to: 5.4 },
		mana: { from: 18, to: 13 },
		cooldown: { from: 4, to: 2.6 },
		chant: 0,
		bite: 1,
		range: 120,
	},
	storm: {
		power: { from: 3, to: 7.8 },
		mana: { from: 40, to: 28 },
		cooldown: { from: 18, to: 12 },
		chant: 1.6,
		bite: 0.8,
		range: 0,
	},
	gust: {
		power: { from: 1.7, to: 3.1 },
		mana: { from: 8, to: 5.5 },
		cooldown: { from: 1, to: 0.65 },
		chant: 0,
		bite: 1,
		range: 150,
	},
	whirlwind: {
		power: { from: 1.3, to: 3.2 },
		mana: { from: 22, to: 15 },
		cooldown: { from: 8.5, to: 5.5 },
		chant: 0,
		bite: 0.34,
		range: 110,
	},
	hurricane: {
		power: { from: 2.2, to: 5.6 },
		mana: { from: 38, to: 26 },
		cooldown: { from: 17, to: 11 },
		chant: 1.4,
		bite: 0.6,
		range: 0,
	},
	rock: {
		power: { from: 2.4, to: 4.2 },
		mana: { from: 11, to: 8 },
		cooldown: { from: 1.5, to: 1 },
		chant: 0,
		bite: 1,
		range: 140,
	},
	spikes: {
		power: { from: 3, to: 6.6 },
		mana: { from: 19, to: 13 },
		cooldown: { from: 4.8, to: 3.1 },
		chant: 0,
		bite: 1.5,
		range: 100,
	},
	"ray-of-light": {
		power: { from: 1.5, to: 2.8 },
		mana: { from: 7, to: 5 },
		cooldown: { from: 0.9, to: 0.6 },
		chant: 0,
		bite: 0.7,
		range: 200,
	},
	sanctuary: {
		power: { from: 1.3, to: 3.2 },
		mana: { from: 23, to: 15 },
		cooldown: { from: 9.5, to: 6.5 },
		chant: 0,
		bite: 0.34,
		range: 0,
	},
	healing: {
		power: { from: 4, to: 10 },
		mana: { from: 38, to: 26 },
		cooldown: { from: 18, to: 12 },
		chant: 1.5,
		bite: 1.5,
		range: 0,
	},
	"venom-dart": {
		power: { from: 1.3, to: 2.4 },
		mana: { from: 7.5, to: 5 },
		cooldown: { from: 1.1, to: 0.75 },
		chant: 0,
		bite: 0.5,
		range: 180,
	},
	mist: {
		power: { from: 0.9, to: 2.2 },
		mana: { from: 23, to: 15 },
		cooldown: { from: 9.5, to: 6.5 },
		chant: 0,
		bite: 0.2,
		range: 110,
	},
	eclipse: {
		power: { from: 2, to: 5.2 },
		mana: { from: 40, to: 28 },
		cooldown: { from: 19, to: 12 },
		chant: 1.6,
		bite: 0.5,
		range: 0,
	},
	golem: {
		power: { from: 2.4, to: 2.9 },
		mana: { from: 40, to: 36 },
		cooldown: { from: 42, to: 36 },
		chant: 1.5,
		bite: 1.5,
		range: 80,
	},
	"skeleton-warrior": {
		power: { from: 1.25, to: 1.45 },
		mana: { from: 18, to: 16 },
		cooldown: { from: 15, to: 13 },
		chant: 0,
		bite: 1,
		range: 80,
	},
	"skeleton-guard": {
		power: { from: 0.75, to: 0.9 },
		mana: { from: 26, to: 23 },
		cooldown: { from: 30, to: 26 },
		chant: 0,
		bite: 1,
		range: 80,
	},
	"skeleton-mage": {
		power: { from: 1.25, to: 1.45 },
		mana: { from: 38, to: 34 },
		cooldown: { from: 34, to: 30 },
		chant: 1.3,
		bite: 1,
		range: 80,
	},
};

/** The spells that fly: their speed, the size of what they touch, and how many leave once multiplied. */
export const BOLTS = {
	fireball: { speed: 175, radius: 4, count: 1, spread: 0 },
	shard: { speed: 260, radius: 3, count: 1, spread: 0 },
	spark: { speed: 320, radius: 3, count: 3, spread: 0.3 },
	gust: { speed: 230, radius: 7, count: 1, spread: 0 },
	rock: { speed: 150, radius: 6, count: 1, spread: 0 },
	"ray-of-light": { speed: 460, radius: 3, count: 1, spread: 0 },
	"venom-dart": { speed: 240, radius: 3, count: 3, spread: 0.24 },
} as const;

/** What bounces: how many times, and how far away it finds another foe to go to. */
export const BOUNCE = { times: 1, reach: 90 } as const;

/** A bolt that explodes: how far it reaches, and its share of the damage and of the life around. */
export const EXPLOSION = { radius: 30, share: 0.7, bite: 0.5 } as const;

/** The splinters of a rock that bursts, which reach less and hurt less than fire. */
export const SPLINTERS = { radius: 28, share: 0.5, bite: 0.25 } as const;

/**
 * The wall of flames: how far ahead it rises without a foe to rise on, half of its length before and after it grows, half of its
 * thickness, how long it burns, and the time between two hits on the same foe.
 */
export const WALL = { ahead: 38, half: 26, longer: 42, thick: 9, time: 4.5, every: 0.5 } as const;

/** The blizzard: its radius before and after it grows, its time, its rhythm, and how fast it follows a foe. */
export const BLIZZARD = {
	radius: 36,
	wider: 50,
	time: 4.5,
	every: 0.45,
	chase: 40,
	ahead: 60,
} as const;

/** The meteor: the time it takes to fall, its explosion, and where and when the other two land. */
export const METEOR = {
	fall: 0.7,
	radius: 42,
	ahead: 70,
	count: 3,
	apart: 46,
	between: 0.25,
} as const;

/**
 * The ice prison: how close a foe has to be to its center, how long it holds, how far the ice breaks
 * before and after it explodes, and how many foes it closes on, and how far apart, once multiplied.
 */
export const PRISON = {
	radius: 18,
	hold: 2,
	closing: 0.5,
	explodes: 40,
	ahead: 60,
	count: 3,
	apart: 90,
} as const;

/** Chain lightning: the foes it reaches before and after it grows, the longest jump, and what each keeps. */
export const CHAIN = { foes: 4, more: 7, jump: 62, kept: 0.88, restores: 1.5 } as const;

/** The storm: how long it lasts, the time between bolts, how each lands, and the bolts once multiplied. */
export const STORM = { time: 4, every: 0.4, fall: 0.22, radius: 14, count: 2 } as const;

/**
 * The whirlwind: its radius before and after it grows, its time, its rhythm, how fast it follows a foe,
 * how fast it drags whoever is inside to its middle, and how close it leaves them.
 */
export const WHIRLWIND = {
	radius: 42,
	wider: 58,
	time: 4,
	every: 0.5,
	chase: 40,
	ahead: 60,
	drags: 90,
	eye: 8,
} as const;

/** The hurricane: how far around the character it turns, its time, and its rhythm. */
export const HURRICANE = { radius: 46, time: 6, every: 0.6 } as const;

/** The two gales that leave a hurricane: the size, the speed and the share of its hits of each. */
export const GALE = { count: 2, apart: 40, radius: 24, time: 4, chase: 70, share: 0.6 } as const;

/**
 * The share of a push of the wind each kind of foe gives in to. One fixed to the floor never moves, and
 * the ones that fight alone, the giants and the strong ones are heavier than the rest.
 */
export const SWAY = { common: 1, strong: 0.6, giant: 0.3, lone: 0.15 } as const;

/**
 * The spikes: how many rise before and after the line grows, the distance between two, the size of each,
 * and the seconds from one to the next.
 */
export const SPIKES = {
	count: 4,
	more: 6,
	apart: 21,
	radius: 14,
	rise: 0.12,
	between: 0.07,
} as const;

/**
 * The sanctuary: its radius before and after it grows, its time, its rhythm, and the stamina and the mana
 * it gives each second to the character inside.
 */
export const SANCTUARY = {
	radius: 46,
	wider: 60,
	time: 6,
	every: 0.5,
	stamina: 14,
	more: 28,
	mana: 1.4,
} as const;

/** Healing: how far its light reaches before and after it grows, its wounds, and the stamina it returns. */
export const HEALING = { radius: 50, wider: 68, wounds: 1, more: 2, stamina: 45 } as const;

/** The mist: its radius before and after it grows, its time, its rhythm, and how fast it follows a foe. */
export const MIST = {
	radius: 40,
	wider: 54,
	time: 6,
	every: 0.8,
	chase: 36,
	ahead: 60,
	/** Seconds a foe goes on without seeing the character once it is out. */
	blinds: 0.35,
} as const;

/**
 * The eclipse: its time, its rhythm, what is left of the power of the foes' hits, and the shares of
 * damage and life of the burst it ends with.
 */
export const ECLIPSE = {
	time: 6,
	every: 1,
	dims: { common: 0.65, boss: 0.85 },
	burst: { power: 1.5, bite: 1.5 },
} as const;

/** What the hits of a spell give back: for each one, and the most in a cast. */
export const RETURNS = {
	hurricane: { gives: "mana", each: 0.6, most: 10 },
	eclipse: { gives: "stamina", each: 4, most: 40 },
} as const;

/** What a spell leaves on the floor: its radius, its time, its rhythm and its shares of damage and life. */
export const LEFTOVER = { radius: 30, time: 3, every: 0.5, power: 0.35, bite: 0.25 } as const;

/** The charge the storm leaves is one for each bolt, so it is smaller and shorter. */
export const CHARGE_LEFT = { radius: 14, time: 1 } as const;

/** The zone a weapon leaves under a foe: its radius, its rhythm, and its shares of the hit and of life. */
export const GEAR_ZONE = { radius: 18, every: 0.5, power: 0.25, bite: 0.15 } as const;

/** Seconds a foe burns after a spell that burns touches it. */
export const BURN = 2.5;

/** Seconds a foe is slowed after a spell that slows touches it. */
export const SLOWED = 2;

/** Seconds a foe is poisoned after each spell that poisons touches it. */
export const POISONED: Readonly<Partial<Record<SpellId, number>>> = {
	"venom-dart": 3,
	mist: 2,
	eclipse: 2.5,
};

/** Seconds a hit leaves a foe open: a plain one, one that repeats, and the ones that stun. */
export const OPENING = { plain: 0.3, repeated: 0.12 } as const;

/** Seconds each spell that stuns leaves a foe unable to act. */
export const STUN: Readonly<Partial<Record<SpellId, number>>> = {
	meteor: 1.4,
	spark: 0.55,
	"chain-lightning": 1,
	storm: 1,
	hurricane: 0.9,
	rock: 0.8,
	"ray-of-light": 0.5,
	healing: 1.2,
};

/** How fast a push starts, in pixels each second: of a plain hit, and of a spell that pushes. */
export const SPELL_PUSH = { plain: 60, strong: 260 } as const;

/** The same for the spells whose own nature is to push. */
export const OWN_PUSH: Readonly<Partial<Record<SpellId, { plain: number; strong: number }>>> = {
	gust: { plain: 180, strong: 340 },
	hurricane: { plain: 240, strong: 380 },
};

/**
 * Kagutsuchi's blessing: how close a foe has to be for fire to pass to it, the share of the time left
 * that it burns, and the shortest fire that still passes.
 */
export const FIRE_SPREAD = { reach: 30, share: 0.7, least: 0.5 } as const;

/** How far ahead an ally rises with nobody in front, how far short of a foe, and the ring that shows it. */
export const RISING = { ahead: 34, short: 20, radius: 10 } as const;
