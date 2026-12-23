/**
 * The numbers that decide how a fight feels, gathered in one place so playtesting changes them here.
 * Times are seconds, distances are art pixels, and stamina is measured in points of a full bar of
 * 100 for a character with no training.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { FoeSpecies } from "./types";

/** The engine always advances by this much, so a fight plays the same at any frame rate. */
export const FIXED_STEP = 1 / 60;

/** Stamina each action spends before endurance lowers it; running spends it every second. */
export const STAMINA_COST = { swing: 11, spin: 26, dodge: 20, run: 14 } as const;

/** A character's stamina, before attributes: the full bar, its recovery, and the pause before it. */
export const STAMINA = { full: 100, perSecond: 34, delay: 0.45 } as const;

/** Points of stamina a held shield spends for each point of power it stops. */
export const BLOCK_COST = 13;

/** Movement in pixels per second, by what the character is doing. */
export const SPEED = { walk: 76, run: 116, block: 34, charge: 42, swing: 20, drink: 26 } as const;

/** One hit of the long sword's chain. */
export interface Swing {
	/** How long the hit lasts, from the press to the next one. */
	time: number;
	/** Damage before the combo and strength raise it. */
	power: number;
	/** How far the blade reaches past the character's middle. */
	reach: number;
	/** Half of the arc the blade covers, in radians. */
	arc: number;
}

/** The long sword's chain: two quick cuts and a wide slash that ends it. */
export const SWINGS: ReadonlyArray<Swing> = [
	{ time: 0.24, power: 1, reach: 26, arc: 1.15 },
	{ time: 0.24, power: 1, reach: 26, arc: 1.15 },
	{ time: 0.36, power: 1.6, reach: 30, arc: 1.75 },
];

/**
 * The step forward that goes with each hit, which keeps a pushed foe within reach. It ends this close to
 * one in front, so a combo on a shield never carries the character through it.
 */
export const LUNGE = { speed: 46, share: 0.5, stop: 17 } as const;

/** How hard each point of power pushes a foe back, in pixels per second. */
export const PUSH = 72;

/** The charged attack: how long to hold the button, and the turn that hits all around. */
export const SPIN = { hold: 0.55, time: 0.42, power: 2.4, reach: 30 } as const;

/** How long a finished hit waits for the next press before the chain starts over. */
export const CHAIN_WINDOW = 0.32;

/** Hits that connect in a row: extra power for each, its limit, and the pause that ends the combo. */
export const COMBO = { bonus: 0.2, limit: 5, window: 1.6 } as const;

/** The roll: how long it lasts and how fast it moves. Nothing hits the character during it. */
export const DODGE = { time: 0.27, speed: 212 } as const;

/** Raising the shield this close to a hit returns the damage and costs no stamina. */
export const PARRY = { window: 0.17, power: 1.6, stun: 1.3 } as const;

/** How long a press is remembered, so one made just before an action ends still counts. */
export const BUFFER = 0.18;

/**
 * Seconds without control after a wound or a broken guard, seconds safe from the next hit, and how long
 * a sword leaves a foe open.
 */
export const HURT = { stagger: 0.28, broken: 0.6, safe: 0.85, foe: 0.3 } as const;

/** Drinking a potion takes this long and treats one wound; a new character has this many. */
export const POTION = { time: 1.5, count: 2 } as const;

/** The potions and return stones that fit on the belt, and the potions a new character has. */
export const BELT = { potions: 4, stones: 1, start: POTION.count } as const;

/** How long the character stands still for the return stone to take them out of the dungeon. */
export const STONE = { time: 3 } as const;

/**
 * Condition armor and shields lose per point of power they stop, armor per point that gets through it,
 * and a sword for each hit that connects, before the material changes it.
 */
export const WEAR = { armor: 0.12, through: 0.03, shield: 0.018, sword: 0.004 } as const;

/** From this condition down, a piece is about to break. */
export const WORN_FROM = 0.25;

/**
 * The swords: how hard each one hits and how fast it wears, against the starting one, and the life a hit
 * takes once it is through a foe's armor.
 */
export const SWORD = {
	iron: { power: 1, wear: 1, bite: 1 },
	steel: { power: 1.6, wear: 0.7, bite: 1 },
	orichalcum: { power: 3.2, wear: 0.5, bite: 2 },
} as const;

/** What bare fists hit for, against the starting sword. */
export const FISTS = 0.35;

/** The armors: the strongest hit each stops when whole, how fast it wears, and whether it is heavy. */
export const ARMOR = {
	leather: { protection: 3, wear: 1, heavy: false },
	iron: { protection: 4.6, wear: 0.7, heavy: true },
	steel: { protection: 7, wear: 0.5, heavy: true },
} as const;

/** The shields: how fast each wears, and what a block with it costs, against the starting one. */
export const SHIELD = {
	wood: { wear: 1, cost: 1 },
	iron: { wear: 0.7, cost: 0.75 },
	steel: { wear: 0.5, cost: 0.5 },
} as const;

/** What heavy armor multiplies: movement, the stamina of every action, and the length of the roll. */
export const WEIGHT = { speed: 0.88, cost: 1.2, roll: 0.7 } as const;

/** Coins the Guild pays for each point of a crystal's value. */
export const CRYSTAL_PRICE = 10;

/** Coins for a new piece of gear in each material, and to mend it from broken to whole. */
export const GEAR_PRICES = {
	sword: {
		iron: { buy: 100, mend: 35 },
		steel: { buy: 4000, mend: 240 },
		orichalcum: { buy: 12_000, mend: 480 },
	},
	armor: {
		leather: { buy: 100, mend: 35 },
		iron: { buy: 500, mend: 100 },
		steel: { buy: 4000, mend: 400 },
	},
	shield: {
		wood: { buy: 80, mend: 25 },
		iron: { buy: 400, mend: 60 },
		steel: { buy: 3000, mend: 200 },
	},
} as const;

/** Coins for each item of the belt. */
export const ITEM_PRICES = { potion: 15, stone: 40 } as const;

/** Coins to paint the armor. */
export const PAINT_PRICE = 25;

/** A used piece: the share of its price the smith gives for it, and the condition of a free one. */
export const USED = { value: 0.5, condition: 0.6 } as const;

/** Wounds a character can take: wounded, badly wounded, fallen. */
export const WOUNDS = 3;

/** How long the character lies on the floor before waking up at home. */
export const FALL_TIME = 2.2;

/** How a species moves, attacks and resists. */
export interface FoeStats {
	speed: number;
	/** How far away it notices the character it is facing. */
	sight: number;
	power: number;
	/** The strongest hit its armor stops when whole. */
	protection: number;
	/** The signal before an attack lands. */
	windup: number;
	/** The pause after an attack. */
	rest: number;
	/** Stamina an attack spends; it waits, tired, when the next one is out of reach. */
	cost: number;
	/** The distance it attacks from. */
	range: number;
	/** The run its attack is, or null for one that shoots. */
	charge: { time: number; speed: number } | null;
}

/** The species: one that charges, one that shoots, one that swarms and one behind a shield. */
export const FOES: Readonly<Record<FoeSpecies, FoeStats>> = {
	skeleton: {
		speed: 54,
		sight: 124,
		power: 1.6,
		protection: 1.7,
		windup: 0.4,
		rest: 0.65,
		cost: 38,
		range: 72,
		charge: { time: 0.4, speed: 225 },
	},
	archer: {
		speed: 46,
		sight: 150,
		power: 1.1,
		protection: 0.6,
		windup: 0.65,
		rest: 0.8,
		cost: 30,
		range: 140,
		charge: null,
	},
	bat: {
		speed: 78,
		sight: 110,
		power: 1.2,
		protection: 0,
		windup: 0.36,
		rest: 0.75,
		cost: 34,
		range: 62,
		charge: { time: 0.42, speed: 190 },
	},
	guard: {
		speed: 40,
		sight: 124,
		power: 1.8,
		protection: 1.7,
		windup: 0.55,
		rest: 0.95,
		cost: 30,
		range: 40,
		charge: { time: 0.24, speed: 190 },
	},
};

/** The archer's arrow, and the distance the archer tries to keep. */
export const ARROW = { speed: 140, near: 66, far: 112 } as const;

/** What a foe's bones and rags lose from any hit they stop, besides normal wear. */
export const FOE_ARMOR_LOSS = 0.15;

/** What a stronger version multiplies, and the wounds it takes to fall. */
export const STRONG = { power: 1.6, protection: 1.7, wounds: 2 } as const;

/** A foe's stamina returns at this rate, and a tired one attacks again from this much. */
export const FOE_STAMINA = { perSecond: 18, ready: 62 } as const;

/** Seconds the sign over a foe that has just noticed the character lasts. */
export const NOTICE_TIME = 0.9;

/** What a crystal is worth to the Guild, from the smallest to the largest. */
export const CRYSTAL_VALUES = [1, 3, 8, 20] as const;

/** The share of a dropped bag's crystals still there after each day. */
export const BAG_KEPT_PER_DAY = 0.6;

/**
 * A shield bearer: how long it takes to turn around with its shield and without it, and the opening it
 * leaves when its guard or its shield breaks.
 */
export const SHIELD_BEARER = { turn: 0.6, bareTurn: 0, broken: 1.1 } as const;

/**
 * The condition a foe's shield loses for each point of power it stops, and how much longer it lasts on
 * each floor below the first, on a strong foe and on a rare one, up to a limit for all of them together.
 */
export const FOE_SHIELD = { wear: 0.2, floor: 0.04, strong: 1.25, rare: 1.25, most: 2 } as const;

/** What each floor below the first adds to the foes' power, protection and chance of a strong one. */
export const DEPTH = { power: 0.06, protection: 0.12, strong: 0.01 } as const;

/** Floors between two camps. */
export const CAMP_EVERY = 3;

/** What a rest at a camp gives: wounds treated, and condition mended on armor and shield. */
export const CAMP = { wounds: 1, mended: 0.5 } as const;

/** From this floor on, every crystal is one size larger. */
export const LARGER_CRYSTALS_FROM = 6;

/**
 * The town's people: how fast they stroll and how far from their post, the pause between two walks, how
 * close the character has to be to talk and how far ends the talk, and how each keeps out of the way.
 */
export const PEOPLE = {
	speed: 26,
	stroll: 72,
	pause: { from: 1.2, to: 5 },
	reach: 26,
	leave: 44,
	lines: 3,
	space: 15,
	aside: 110,
} as const;

/**
 * The time of day, in hours: the minutes of play a full day lasts, when a new day begins, when the
 * character wakes up, the hour of a new playthrough, and when light comes and goes.
 */
export const DAY = {
	minutes: 24,
	begins: 6,
	wakes: 7,
	first: 8,
	dawn: { from: 5, to: 7 },
	dusk: { from: 18, to: 20 },
} as const;

/**
 * How the town sees a new character, on a scale from 0 to 100, and the points a job moves it: handed in,
 * a basic one handed in, missed, and given up.
 */
export const REPUTATION = { start: 30, job: 5, basic: 3, missed: -6, givenUp: -3 } as const;

/** From how many points of reputation each standing begins. */
export const STANDINGS = { bad: 0, neutral: 20, good: 60, excellent: 85 } as const;

/** What a standing multiplies every price by; a neutral one pays the prices as they are listed. */
export const SURCHARGE = {
	bad: 160 / 130,
	neutral: 1,
	good: 110 / 130,
	excellent: 100 / 130,
} as const;

/**
 * The Guild's board: the days after today a job lasts, a basic one always the shortest. A
 * basic one is for this level at most, whatever the character has reached.
 */
export const BOARD = { days: { from: 2, to: 3 }, basicLevel: 2 } as const;

/**
 * The coins of a job: a share of what a trip to a floor brings home, which grows from the first floor's
 * coins as a power of the depth.
 */
export const JOB_PAY = { share: 0.25, firstFloor: 75, growth: 1.4, step: 5 } as const;

/**
 * What a job asks for: the foes of each species, with one more every few floors, and the crystals as a
 * share of what a trip to that floor brings home.
 */
export const JOB_GOALS = {
	hunt: { skeleton: 5, archer: 3, bat: 5, guard: 3 },
	moreEvery: 4,
	crystals: 0.6,
} as const;

/** What the prayer multiplies the experience of the god's own attribute by. */
export const AFFINITY = 1.3;

/** Tyr's blessing on a well-timed block: what it multiplies its power by, and the life it takes. */
export const TYR = { power: 1.5, bite: 2 } as const;

/**
 * Neith's blessing on a hit nobody saw coming: the power and the life it adds, the seconds the foe is
 * left open, how much each grows for every hundred points of dexterity, and the dexterity it earns.
 */
export const NEITH = {
	power: { base: 0.5, perHundred: 0.2 },
	bite: { base: 0.75, perHundred: 0.25 },
	stun: { base: 0.8, perHundred: 0.2 },
	earns: 6,
} as const;

/**
 * Kagutsuchi's blessing on the charged turn: the seconds a foe burns, the life and the condition of its
 * armor that burn each second, how much both grow for every hundred points of magic, and the magic each
 * second earns.
 */
export const KAGUTSUCHI = {
	time: 3,
	life: 0.2,
	armor: 0.15,
	perHundred: 0.2,
	earns: 3,
} as const;
