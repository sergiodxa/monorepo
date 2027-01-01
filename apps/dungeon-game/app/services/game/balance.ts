/**
 * The numbers that decide how a fight feels, gathered in one place so playtesting changes them here.
 * Times are seconds, distances are art pixels, and stamina is measured in points of a full bar of
 * 100 for a character with no training.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Attribute } from "./progress";
import type {
	ArmorSlot,
	BagSize,
	EffectId,
	FirstSpecies,
	FoeSpecies,
	FocusKind,
	Material,
	PotionKind,
	Rarity,
	WeaponKind,
} from "./types";

/** The engine always advances by this much, so a fight plays the same at any frame rate. */
export const FIXED_STEP = 1 / 60;

/** Stamina each action spends before endurance lowers it; running spends it every second. */
export const STAMINA_COST = { swing: 11, spin: 26, dodge: 20, run: 14 } as const;

/** A character's stamina, before attributes: the full bar, its recovery, and the pause before it. */
export const STAMINA = { full: 100, perSecond: 34, delay: 0.45 } as const;

/** The condition the armor worn loses for each second the character is on fire. */
export const SCORCH = 0.06;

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
	/** What the hit adds, in the units of {@link EFFECT_AMOUNTS}. */
	effects?: Partial<Record<EffectId, number>>;
	/** Pixels per second the step forward moves at, for a hit that carries the character further. */
	lunge?: number;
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
 * The link after a finisher: the seconds its weapon flashes for, the share of the pause after a third
 * arrow it waits for, and the share of a chant already said by a spell that goes on from it.
 */
export const LINK = { window: 0.3, rest: 0.5, chant: 0.5 } as const;

/**
 * Seconds without control after a wound or a broken guard, seconds safe from the next hit, and how long
 * a sword leaves a foe open.
 */
export const HURT = { stagger: 0.28, broken: 0.6, safe: 0.85, foe: 0.3 } as const;

/** Seconds the character takes to go all the way a hit drags them. */
export const DRAGGED = { time: 0.24 } as const;

/** Drinking a healing potion takes this long and treats one wound; a new character has this many. */
export const POTION = { time: 1.5, count: 2 } as const;

/** Seconds a mana potion takes to drink, and the share of the full mana it gives back. */
export const MANA_POTION = { time: 1, share: 0.5 } as const;

/** Seconds a stamina potion takes to drink, and the seconds no action spends stamina after it fills the bar. */
export const STAMINA_POTION = { time: 1, lasts: 30 } as const;

/** Seconds each potion takes to drink, before the character's skills. */
export const DRINK_TIME: Readonly<Record<PotionKind, number>> = {
	potion: POTION.time,
	mana: MANA_POTION.time,
	stamina: STAMINA_POTION.time,
};

/**
 * The places of the belt for potions, shared by every kind, the ones for return stones, which are apart, and
 * the healing potions a new character has.
 */
export const BELT = { potions: 4, stones: 1, start: POTION.count } as const;

/** The potions the church leaves for whoever has none and cannot pay for one. */
export const ALMS = 2;

/** How long the character stands still for the return stone to take them out of the dungeon. */
export const STONE = { time: 3 } as const;

/**
 * Condition armor and shields lose per point of power they stop, armor per point that gets through it,
 * and a sword for each hit that connects, before the material changes it.
 */
export const WEAR = { armor: 0.12, through: 0.03, shield: 0.018, sword: 0.004 } as const;

/** The share of all the experience the character earns, whatever teaches it. */
export const EXPERIENCE = { share: 0.5 };

/** From this condition down, a piece is about to break. */
export const WORN_FROM = 0.25;

/**
 * What the material of a weapon changes: how hard it hits and how fast it wears, against the starting
 * one, and the life a hit takes once it is through a foe's armor.
 */
export const BLADE: Readonly<Record<Material, { power: number; wear: number; bite: number }>> = {
	wood: { power: 1, wear: 1, bite: 1 },
	leather: { power: 1, wear: 1, bite: 1 },
	iron: { power: 1, wear: 1, bite: 1 },
	steel: { power: 1.6, wear: 0.7, bite: 1 },
	orichalcum: { power: 3.2, wear: 0.5, bite: 2 },
};

/** What a kind of weapon is like in a fight. */
export interface WeaponStats {
	hands: 1 | 2;
	/** Whether it can be worn beside another weapon, where it parries in the first moment of its strike. */
	isShort: boolean;
	/** Its hits in order; the last one is its finisher. */
	chain: ReadonlyArray<Swing>;
	/** Stamina each hit spends. */
	stamina: number;
	/** How much of its power each attribute gives; the shares add up to one. */
	attributes: Partial<Record<Attribute, number>>;
	/** Condition a hit takes from it, against the long sword. */
	wear: number;
	/** What it costs, against the long sword. */
	price: number;
	/** What holding the button does, or null for a weapon that only chains. */
	charged: "spin" | null;
	/** What it shoots or throws, or null for one that strikes. Its hits' reach is the range of the shot. */
	arrow: { speed: number } | null;
	/** The strongest hit it guards against with nothing in the other hand. */
	guards: number;
}

/** Every kind of weapon. A full chain of any of them is worth about the same for its time. */
export const WEAPONS: Readonly<Record<WeaponKind, WeaponStats>> = {
	dagger: {
		hands: 1,
		isShort: true,
		chain: [
			{ time: 0.15, power: 0.55, reach: 22, arc: 0.8 },
			{ time: 0.15, power: 0.55, reach: 22, arc: 0.8 },
			{ time: 0.15, power: 0.55, reach: 22, arc: 0.8 },
			{ time: 0.15, power: 0.55, reach: 22, arc: 0.8 },
			{ time: 0.28, power: 1.2, reach: 24, arc: 0.6, effects: { pierce: 0.5 } },
		],
		stamina: 6,
		attributes: { dexterity: 1 },
		wear: 0.6,
		price: 0.7,
		charged: null,
		arrow: null,
		guards: 0,
	},
	"short-sword": {
		hands: 1,
		isShort: true,
		chain: [
			{ time: 0.19, power: 0.8, reach: 23, arc: 1 },
			{ time: 0.19, power: 0.8, reach: 23, arc: 1 },
			{ time: 0.19, power: 0.8, reach: 23, arc: 1 },
			{ time: 0.32, power: 1.45, reach: 28, arc: 0.7, lunge: 130 },
		],
		stamina: 8,
		attributes: { strength: 0.5, dexterity: 0.5 },
		wear: 0.8,
		price: 0.8,
		charged: null,
		arrow: null,
		guards: 0,
	},
	"long-sword": {
		hands: 1,
		isShort: false,
		chain: SWINGS,
		stamina: STAMINA_COST.swing,
		attributes: { strength: 1 },
		wear: 1,
		price: 1,
		charged: "spin",
		arrow: null,
		guards: 0,
	},
	"heavy-sword": {
		hands: 2,
		isShort: false,
		chain: [
			{ time: 0.46, power: 1.6, reach: 34, arc: 1.9 },
			{ time: 0.62, power: 2.7, reach: 36, arc: Math.PI },
		],
		stamina: 20,
		attributes: { strength: 1 },
		wear: 1.6,
		price: 1.4,
		charged: null,
		arrow: null,
		guards: 0,
	},
	hammer: {
		hands: 2,
		isShort: false,
		chain: [
			{ time: 0.46, power: 1.75, reach: 30, arc: 1.2, effects: { stun: 0.4 } },
			{ time: 0.62, power: 2.85, reach: 30, arc: 1.2, effects: { stun: 1.2 } },
		],
		stamina: 20,
		attributes: { strength: 1 },
		wear: 1.4,
		price: 1.4,
		charged: null,
		arrow: null,
		guards: 0,
	},
	spear: {
		hands: 1,
		isShort: false,
		chain: [
			{ time: 0.29, power: 1, reach: 40, arc: 0.35 },
			{ time: 0.29, power: 1, reach: 40, arc: 0.35 },
			{ time: 0.42, power: 1.7, reach: 48, arc: 0.3, effects: { pierce: 0.2 } },
		],
		stamina: 11,
		attributes: { strength: 0.5, dexterity: 0.5 },
		wear: 1,
		price: 1.1,
		charged: null,
		arrow: null,
		guards: 0,
	},
	bow: {
		hands: 2,
		isShort: false,
		chain: [
			{ time: 0.5, power: 1.25, reach: 170, arc: 0 },
			{ time: 0.5, power: 1.25, reach: 170, arc: 0 },
			{ time: 0.7, power: 2, reach: 200, arc: 0, effects: { pierce: 0.5 } },
		],
		stamina: 10,
		attributes: { dexterity: 1 },
		wear: 1,
		price: 1.2,
		charged: null,
		arrow: { speed: 240 },
		guards: 0,
	},
	cestus: {
		hands: 2,
		isShort: false,
		chain: [
			{ time: 0.13, power: 0.57, reach: 21, arc: 0.9 },
			{ time: 0.13, power: 0.57, reach: 21, arc: 0.9 },
			{ time: 0.13, power: 0.57, reach: 21, arc: 0.9 },
			{ time: 0.13, power: 0.57, reach: 21, arc: 0.9 },
			{ time: 0.13, power: 0.57, reach: 21, arc: 0.9 },
			{ time: 0.3, power: 1.75, reach: 23, arc: 0.9, effects: { push: 1.5 } },
		],
		stamina: 5,
		attributes: { strength: 0.5, agility: 0.5 },
		wear: 0.5,
		price: 0.8,
		charged: null,
		arrow: null,
		guards: 1.3,
	},
	staff: {
		hands: 2,
		isShort: false,
		chain: [
			{ time: 0.3, power: 0.65, reach: 30, arc: 1.2 },
			{ time: 0.3, power: 0.65, reach: 30, arc: 1.2 },
			{ time: 0.46, power: 1.1, reach: 32, arc: 1.5, effects: { push: 0.8 } },
		],
		stamina: 12,
		attributes: { magic: 1 },
		wear: 0.8,
		price: 1.2,
		charged: null,
		arrow: null,
		guards: 0,
	},
	scepter: {
		hands: 1,
		isShort: false,
		chain: [
			{ time: 0.24, power: 0.5, reach: 28, arc: 1.1 },
			{ time: 0.24, power: 0.5, reach: 28, arc: 1.1 },
			{ time: 0.36, power: 0.95, reach: 30, arc: 1.4, effects: { push: 0.5 } },
		],
		stamina: 10,
		attributes: { magic: 1 },
		wear: 0.8,
		price: 0.6,
		charged: null,
		arrow: null,
		guards: 0,
	},
	trident: {
		hands: 1,
		isShort: false,
		chain: [
			{ time: 0.31, power: 1, reach: 35, arc: 0.55 },
			{ time: 0.31, power: 1, reach: 35, arc: 0.55 },
			{ time: 0.46, power: 1.65, reach: 41, arc: 0.5 },
		],
		stamina: 13,
		attributes: { strength: 0.5, dexterity: 0.5 },
		wear: 1,
		price: 1.1,
		charged: null,
		arrow: null,
		guards: 0,
	},
	sling: {
		hands: 1,
		isShort: false,
		chain: [
			{ time: 0.2, power: 0.84, reach: 130, arc: 0 },
			{ time: 0.2, power: 0.84, reach: 130, arc: 0 },
			{ time: 0.2, power: 1.2, reach: 130, arc: 0, effects: { push: 0.8 } },
		],
		stamina: 7,
		attributes: { strength: 0.3, dexterity: 0.7 },
		wear: 0.8,
		price: 0.9,
		charged: null,
		arrow: { speed: 280 },
		guards: 0,
	},
	chakram: {
		hands: 1,
		isShort: false,
		chain: [
			{ time: 0.16, power: 0.54, reach: 110, arc: 0 },
			{ time: 0.16, power: 0.54, reach: 110, arc: 0 },
			{ time: 0.16, power: 0.78, reach: 110, arc: 0 },
		],
		stamina: 10,
		attributes: { dexterity: 0.7, agility: 0.3 },
		wear: 0.6,
		price: 1.1,
		charged: null,
		arrow: { speed: 250 },
		guards: 0,
	},
};

/** What a thing made for spells gives: shares of the power its material is worth, and the mana of a hit. */
interface FocusShares {
	power: number;
	mana: number;
	recovery?: number;
	darkness?: number;
	allies?: number;
	/** What it does only for the branch it is made for. */
	own?: OwnShares;
}

/** What an object does for its own branch: shares like the rest, but for the whole number that waits. */
export interface OwnShares {
	/** More power for its spells. */
	power?: number;
	/** More life and power for whoever they call, in place of what a skull does for the other allies. */
	allies?: number;
	/** More time for what they leave. */
	lasts?: number;
	/** How many more of what they set can wait at once. */
	waits?: number;
}

/**
 * What the staff, the scepter and the objects of a mage do for spells. `power` is what a material is worth,
 * as a share added to every spell, and each kind gives its part of it: a scepter and a book add up to a staff.
 * `effects` is how much of its properties a piece for one hand has, `price` what an object costs against the
 * long sword, and `wear` the condition a cast takes from it.
 */
export const FOCUS = {
	power: { wood: 0.2, leather: 0.2, iron: 0.2, steel: 0.35, orichalcum: 0.5 },
	kinds: {
		staff: { power: 1, mana: 1.5 },
		scepter: { power: 0.5, mana: 0.75 },
		book: { power: 0.5, mana: 0.75 },
		orb: { power: 0.25, mana: 0.75, recovery: 1.25 },
		skull: { power: 0.25, mana: 0, darkness: 0.6, allies: 1 },
		horn: { power: 0.25, mana: 0, own: { allies: 1 } },
		runestone: { power: 0.25, mana: 0, own: { power: 0.6, waits: 1 } },
		mask: { power: 0.25, mana: 0, own: { power: 0.6, lasts: 0.6 } },
	} satisfies Record<string, FocusShares> as Readonly<
		Record<"staff" | "scepter" | FocusKind, FocusShares>
	>,
	effects: 0.5,
	price: 0.6,
	wear: 0.003,
} as const;

/**
 * Two weapons at once: the share of its power and of its stamina each hit keeps in either hand, and how
 * far into the cut of one hand the other can already strike, from its start at 0 to its end at 1.
 */
export const PAIR = { power: 0.9, stamina: 0.8, follow: 0.7 };

/** Seconds a short weapon worn beside another one has to meet a hit and parry it; it never blocks. */
export const PAIR_PARRY = 0.14;

/** What bare fists hit for, against the starting sword. */
export const FISTS = 0.35;

/** The armors: the strongest hit body armor of each stops when whole, how fast it wears, and whether it is heavy. */
export const ARMOR = {
	leather: { protection: 3, wear: 1, heavy: false },
	iron: { protection: 4.6, wear: 0.7, heavy: true },
	steel: { protection: 7, wear: 0.5, heavy: true },
	orichalcum: { protection: 7.5, wear: 0.4, heavy: false },
} as const;

/** The shields: how fast each wears, and what a block with it costs, against the starting one. */
export const SHIELD = {
	wood: { wear: 1, cost: 1 },
	iron: { wear: 0.7, cost: 0.75 },
	steel: { wear: 0.5, cost: 0.5 },
	orichalcum: { wear: 0.4, cost: 0.4 },
} as const;

/** What a helmet and boots stop, against body armor of the same material. */
export const ARMOR_SHARE: Readonly<Record<ArmorSlot, number>> = { head: 0.2, body: 1, feet: 0.15 };

/** The pieces of heavy armor that make the character heavy. */
export const HEAVY_FROM = 2;

/** What each floor below the first adds to the power or protection of equipment made for it. */
export const LEVEL_POWER = 0.02;

/**
 * The properties of each rarity, what it multiplies a price by, and how often it is found on floor 1. Luck alone never
 * finds a trophy or a piece of a set.
 */
export const RARITY: Readonly<
	Record<Rarity, { properties: { from: number; to: number }; price: number; weight: number }>
> = {
	common: { properties: { from: 0, to: 0 }, price: 1, weight: 100 },
	uncommon: { properties: { from: 1, to: 1 }, price: 1.5, weight: 34 },
	rare: { properties: { from: 2, to: 3 }, price: 2.2, weight: 8 },
	epic: { properties: { from: 4, to: 5 }, price: 3.5, weight: 1.4 },
	legendary: { properties: { from: 4, to: 4 }, price: 6, weight: 0.15 },
	mythic: { properties: { from: 5, to: 5 }, price: 12, weight: 0.015 },
	trophy: { properties: { from: 4, to: 4 }, price: 6, weight: 0 },
	set: { properties: { from: 0, to: 2 }, price: 12, weight: 0 },
};

/**
 * How often luck picks the name of a shield for each time it picks any other of its rarity. There are many more shields
 * with a name than pieces of any other kind, and this keeps the others from getting much rarer.
 */
export const SHIELD_NAMES = 0.6;

/**
 * How much of each effect a property made for floor 1 has: seconds for burn, poison, stun and area; the
 * share of a hit that reaches those around for explode; the share of speed lost for slow; the extra push,
 * as a share; the share of armor ignored for pierce; how many more for bounce and multiply; radians per
 * second for chase; points for stamina and mana; and the share luck adds, the same for every floor.
 */
export const EFFECT_AMOUNTS: Readonly<Record<EffectId, number>> = {
	burn: 1.5,
	explode: 0.35,
	poison: 4,
	slow: 0.25,
	stun: 0.25,
	push: 0.5,
	pierce: 0.25,
	bounce: 1,
	multiply: 1,
	chase: 2,
	area: 2,
	stamina: 3,
	mana: 2,
	luck: 0.04,
};

/**
 * The luck a character has by themselves, as a share of the luck of whatever leaves a piece: what each level
 * is worth, and the most it gets to.
 */
export const LUCK = { level: 0.02, most: 0.15 } as const;

/**
 * How equipment is found: how often each type is, how much likelier each floor makes a better rarity, the
 * floor names begin on, and for each material the floor it begins on, its weight there, what it gains on
 * each floor below, and how much more that gain is with every floor. What `fades` goes away little by
 * little between two floors, and is never found from the second one on.
 */
export const LOOT = {
	types: { weapon: 45, shield: 15, armor: 30, accessory: 10, focus: 8 },
	luckier: 0.02,
	named: 6,
	/** The floor from which depth makes a legendary or a mythic piece no likelier. */
	settles: 45,
	fades: { common: { from: 15, to: 60 }, uncommon: { from: 45, to: 110 } },
	materials: {
		wood: { from: 1, weight: 10, grows: 0, quickens: 0, fades: { from: 15, to: 40 } },
		leather: { from: 1, weight: 10, grows: 0, quickens: 0, fades: { from: 15, to: 40 } },
		iron: { from: 1, weight: 10, grows: 0, quickens: 0, fades: { from: 25, to: 60 } },
		steel: { from: 5, weight: 1, grows: 0.35, quickens: 0, fades: null },
		orichalcum: { from: 12, weight: 0.3, grows: 0.1, quickens: 0.01, fades: null },
	},
} as const;

/** The condition of a piece somebody had before. */
export const FOUND = { from: 0.35, to: 0.85 } as const;

/** The magic bags: the items and the crystals each holds, and its price at the Guild. */
export const BAGS: Readonly<Record<BagSize, { slots: number; crystals: number; price: number }>> = {
	basic: { slots: 12, crystals: 200, price: 0 },
	good: { slots: 18, crystals: 400, price: 1000 },
	fine: { slots: 24, crystals: 700, price: 4000 },
	master: { slots: 32, crystals: 1200, price: 7500 },
};

/** What heavy armor multiplies: movement, the stamina of every action, and the length of the roll. */
export const WEIGHT = { speed: 0.88, cost: 1.2, roll: 0.7 } as const;

/** Coins the Guild pays for each point of a crystal's value. */
export const CRYSTAL_PRICE = 10;

/** Coins for a new piece of gear in each material, and to mend it from broken to whole. */
export const GEAR_PRICES = {
	sword: {
		iron: { buy: 100, mend: 70 },
		steel: { buy: 4000, mend: 600 },
		orichalcum: { buy: 12_000, mend: 1200 },
	},
	armor: {
		leather: { buy: 100, mend: 70 },
		iron: { buy: 500, mend: 250 },
		steel: { buy: 4000, mend: 1000 },
		orichalcum: { buy: 14_000, mend: 1750 },
	},
	shield: {
		wood: { buy: 80, mend: 50 },
		iron: { buy: 400, mend: 150 },
		steel: { buy: 3000, mend: 500 },
		orichalcum: { buy: 9000, mend: 875 },
	},
} as const;

/** The price of a helmet and boots against body armor, and what each level adds to any price. */
export const PRICE_SHARE = { head: 0.35, body: 1, feet: 0.3, level: 0.02 } as const;

/** Coins for a common accessory made for floor 1, before its rarity and level. */
export const ACCESSORY_PRICE = 200;

/** The dummy of the yard: the seconds it leans after a hit, and the ones it takes to come back. */
export const YARD = { sways: 0.12, returns: 0.14 } as const;

/**
 * Grimoires: the coins each rank costs, the floor from which the shop and the chests have one, the chance
 * that a chest does, and how that one splits among the ranks. The share of a rank the floor has yet to
 * open goes to the best one that is open. `own` is the share that teaches the branch of the character's god
 * while there is any to teach.
 *
 * Whoever worships a god of magic finds them by `follower`: the chance that a chest has one, the chance
 * instead while no chest has given them one of a rank their floor opens, which that one then is, and the
 * chests in a row without one after which the next has it for sure.
 */
export const GRIMOIRES = {
	prices: { basic: 300, advanced: 1500, superior: 5000, ancestral: 15000 },
	from: { basic: 0, advanced: 5, superior: 12, ancestral: 25 },
	chest: 0.05,
	shares: { basic: 0.6, advanced: 0.3, superior: 0.07, ancestral: 0.03 },
	own: 0.5,
	follower: { chest: 0.2, opened: 0.6, most: 4 },
} as const;

/** The grimoires in the bookcase at home from which it looks fuller, one step for each number. */
export const LIBRARY = { steps: [1, 6, 14, 28] } as const;

/** The pieces of the Collection from which its showcase looks fuller, one step for each number. */
export const COLLECTION = { steps: [1, 4, 10, 20] } as const;

/** The share of an item's real price a shop pays for it, by how the town sees the character. */
export const SHOP_PAYS = { bad: 0.25, neutral: 0.275, good: 0.31, excellent: 0.35 } as const;

/** The fewest coins an item in a poor state costs, and the fewest paid for one; a whole piece adds a coin. */
export const LEAST_PRICE = { buy: 3, sell: 1 } as const;

/** The pieces on sale each day, and the best rarity on show for each standing. */
export const STOCK = {
	smith: 4,
	shop: 2,
	best: { bad: "common", neutral: "uncommon", good: "rare", excellent: "epic" },
} as const;

/** Coins for each item of the belt, the least each potion costs among them. */
export const ITEM_PRICES = { potion: 25, mana: 20, stamina: 15, stone: 40 } as const;

/** The share of what a typical trip earns that each potion costs, once that is more than its least price. */
export const POTION_SHARE: Readonly<Record<PotionKind, number>> = {
	potion: 0.07,
	mana: 0.05,
	stamina: 0.04,
};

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
export const FOES: Readonly<Record<FirstSpecies, FoeStats>> = {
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
		windup: 0.42,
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

/**
 * What a type of damage does to who is weak to it or resists it. `weak` multiplies the power of a hit and
 * the life it takes. `resistance` is the share of the life taken away up to a floor, which grows until
 * another; against an armor it stays at `least`.
 * `reveals` are the floors where foes show more, and `said` the hits that say it with a word.
 */
export const WEAKNESS = {
	weak: 1.5,
	resistance: { least: 0.25, most: 0.75, from: 15, until: 75 },
	reveals: [16, 46],
	said: 3,
} as const;

/**
 * What the size of a den asks of the dragon in it: how far the attacks that cover the whole room begin, in pixels, more
 * than from corner to corner; how many marks the lines that cross it have; and the seconds of the runs that end in a wall.
 */
export const DEN_FIGHT = {
	reach: 540,
	marks: { cold: 8, crack: 13, root: 13, tide: 12 },
	runs: { gnaw: 0.9, slither: 1.1 },
	stun: 3,
} as const;

/**
 * The life bar of the bosses. `life` is the power of the hits past its armor that empty it on the first
 * floor, and grows with depth as the armor does. The rest are shares of the whole bar: where it roars and
 * fights another way, the most one hit takes, and what fire and poison take for each wound they would
 * cost another foe. `finer` is what each wound past the first adds to a hit, for what takes several.
 */
export const BOSS_BAR = {
	life: {
		minotaur: 9,
		arachne: 9,
		hydra: 9,
		talos: 11,
		fenrir: 9,
		fafnir: 12,
		typhon: 11.5,
		leviathan: 12,
		lindorm: 11,
		nidhogg: 12,
		ladon: 12,
	},
	turns: 0.5,
	most: 0.2,
	ailing: 0.07,
	finer: 0.25,
} as const;

/** A foe's stamina returns at this rate, and a tired one attacks again from this much. */
export const FOE_STAMINA = { perSecond: 18, ready: 62 } as const;

/** Seconds the sign over a foe that has just noticed the character lasts. */
export const NOTICE_TIME = 0.9;

/**
 * What the traits of the champions do, in seconds, pixels, and shares of a wound, of a blow of theirs or
 * of a whole life.
 */
export const TRAITS = {
	/** The floors a champion has one trait from, and two. */
	from: [5, 30],
	/** The wounds a champion takes besides those of a strong foe: with no traits, and with some. */
	wounds: { plain: 1, traits: 3 },
	/** Seconds after being thrown off balance when another hit wounds it without stopping it. */
	steady: 1.6,
	/** Seconds the names of its traits stay over a foe that has just noticed the character. */
	named: 2.4,
	/** The stamina a foe needs to begin what a trait has it do standing still. */
	breath: 35,
	/** The burst of one that fell: the seconds of warning, how far it reaches and how hard it hits. */
	burst: { delay: 1.1, radius: 40, power: 1.2 },
	/** How far a foe protects the others, the share of a hit they take meanwhile, and how many come with it. */
	ward: { radius: 60, share: 0.35, company: 2 },
	/** The flames it leaves behind, one every few pixels walked. */
	embers: { apart: 14, radius: 9, lands: 0.5, lasts: 2.2, power: 0.5, effects: { burn: 1.2 } },
	/** The share of life it calls below, how long that takes, whom it brings and the most in the room. */
	call: { below: 0.5, time: 1.1, brings: 2, crowd: 4 },
	/** How much faster it acts with no life left; each wound gives its share. */
	frenzy: 0.5,
	/** How straight at its front a shot has to come to be thrown back, as a cosine, and how it goes. */
	mirror: { front: 0.5, speed: 125, power: 0.7 },
	/** The step to the character's back: from how near and far, how often, its warning, and the pause after it. */
	shadow: { near: 30, far: 170, every: 6, time: 0.8, behind: 26, rest: 0.4 },
} as const;

/** What a crystal is worth to the Guild, from the smallest to the largest. */
export const CRYSTAL_VALUES = [1, 3, 8, 20] as const;

/**
 * What other adventurers leave in a dropped bag each day: the share kept on floor 1, what each floor
 * below adds to it and its limit, the least they take, and the chance something they take is sold in
 * the town, where only so many wait for a buyer.
 */
export const BAG_LOSS = {
	kept: 0.6,
	deeper: 0.02,
	most: 0.9,
	least: { crystals: 2, coins: 25, items: 1 },
	sold: 0.4,
	onSale: 4,
} as const;

/**
 * What foes and chests leave: the chance a foe leaves what it fights with, how much
 * likelier that is on a strong and on a rare one, and what a chest holds: always coins, and `without`
 * times as many in one with no piece of equipment.
 */
export const DROPS = {
	arms: 0.003,
	strong: 2,
	rare: 6,
	/** The best a common foe, a chest or a body can hold: pieces with a name are for whoever stands out. */
	most: "epic",
	/** A champion and a boss always leave a piece; the first time a boss falls, a much better one. */
	luck: { strong: 1.2, rare: 1.6, chest: 1.3, champion: 1.6, boss: 1.8, firstBoss: 3.5 },
	/** A wanderer always leaves a new piece, of this rarity or better. */
	wanderer: { luck: 1.8, least: "rare" },
	/** So does the guardian of a cleared floor. */
	guardian: { luck: 1.7, least: "rare" },
	chest: { equipment: 0.35, coins: { from: 10, to: 25, floor: 0.12, without: 3 } },
} as const;

/**
 * The bodies that get up when they are searched: the first floor with any, the chance of each one, and
 * the seconds it takes to stand, when no hit reaches it.
 */
export const RISEN = { from: 4, chance: 1 / 3, rise: 1 } as const;

/**
 * The gems of the dungeon: how many each rarity takes to reach and how many bring a piece that gains no
 * rarity up to the deepest floor, the properties offered at each step, and what leaves them: a boss the
 * first time it falls and every time after, a champion, a wanderer, a guardian, and the chance that a chest has one.
 */
export const GEMS = {
	cost: { uncommon: 1, rare: 2, epic: 4 },
	update: 1,
	choices: 2,
	from: { firstBoss: 3, boss: 1, champion: 1, wanderer: 1, guardian: 1, chest: 0.08 },
} as const;

/**
 * What the pieces with a name do in a fight. A `power` multiplies a hit, a `bite` is life it takes besides its
 * own, and a `share` is the part of a hit that goes on to somebody else.
 */
export const UNIQUE = {
	/** The life each hit of Gram takes besides its own. */
	gram: 1,
	/** The stamina Fenrir gives back with each foe it takes down. */
	fenrir: 45,
	/** The share of a hit of Mjolnir that reaches everyone around. */
	mjolnir: 0.8,
	/** Seconds a parry with the Aegis leaves every foe in the room open. */
	aegis: 1.2,
	/** The copies of the Ancile a well-timed block makes, and the seconds they turn for. */
	ancile: { count: 3, lasts: 8 },
	/**
	 * Seconds the Mirror of Perseus leaves of stone the foes ahead and a great one, how far in pixels, and how far to
	 * each side of the front in radians.
	 */
	mirror: { time: 2.5, great: 1, reach: 84, arc: 0.9 },
	/**
	 * How fast a foe prepares its blow before the Prophecy of Aeneas, a great one does, and a shot comes, against
	 * the usual, and how near in pixels.
	 */
	prophecy: { foes: 0.65, great: 0.82, shots: 0.6, radius: 96 },
	/**
	 * The lunge of the Charge of Hercules: its stamina, its seconds, its speed in pixels a second, how near a foe is hit,
	 * how hard it is pushed against a plain hit and the seconds it stays down.
	 */
	charge: { cost: 26, time: 0.3, speed: 230, near: 20, push: 2.4, stun: 0.9 },
	/** The share of its noise a character in Tarnhelm still makes. */
	tarnhelm: 0.5,
	/** What the horns of Asterion multiply a charged attack by. */
	asterion: 1.3,
	/** Seconds the mantle of Arachne slows whoever is hit right after a roll. */
	mantle: 2.5,
	/** Seconds each spell cast with the staff of Lerna poisons for. */
	lerna: 3,
	/** What the nail of Talos multiplies its hits from behind by. */
	nail: 1.5,
	/** The life the harpe takes besides its own from whoever has not noticed it, and from whoever is stunned. */
	harpe: { unaware: 2, open: 1 },
	/** Seconds the foes around lose sight of the character after a kill, and how far that reaches, in pixels. */
	carnwennan: { blind: 0.8, radius: 80 },
	/** The share of a finisher of the sword of Muramasa that reaches everyone around, and how much further it pushes. */
	muramasa: { share: 0.7, push: 1 },
	/** The power of each hit while the character is wounded. */
	damocles: 1.35,
	/** The power of a hit that follows one from the other hand. */
	fragarach: 1.25,
	/** The power of each hit while the character has no wound, and how far their light reaches. */
	excalibur: { power: 1.25, light: 1.25 },
	/** The share of any armor Durandal goes through. */
	durandal: 0.5,
	/** Seconds the last hit of a chain of the sword of Surt burns for, and the power of its hits on whoever is on fire already. */
	surt: { burn: 3, power: 1.2 },
	/** Seconds the foes around freeze when Tizona takes one down, and how far that reaches, in pixels. */
	tizona: { stun: 0.9, radius: 80 },
	/** The power of its hits on strong foes and bosses. */
	ascalon: 1.3,
	/** The power of its hits on whoever is stunned. */
	hercules: 1.4,
	/** The condition each piece in use recovers with a kill. */
	hephaestus: 0.01,
	/** The power of the finishers of the trident, how much further they push, and the seconds they slow for. */
	trident: { power: 1.35, push: 1.6, slow: 4 },
	/** The power of its hits on a foe about to attack. */
	lugh: 1.4,
	/** The shots of the bow of Hou Yi between the ones with more arrows, how many it adds, and the share of the power each has. */
	houyi: { every: 3, arrows: 2, share: 0.5 },
	/** The power of an arrow of Artemis on a foe nobody has wounded yet. */
	artemis: 1.6,
	/** What each hit in a row adds to the power of the next, and the most hits that count. */
	eryx: { each: 0.03, most: 12 },
	/** The stamina each finisher gives back. */
	grendel: 14,
	/** The stamina that rolling through an attack gives back. */
	melankomas: 22,
	/** How far the hits of the staff of Wukong reach, and the power of its earth spells. */
	wukong: { reach: 1.4, power: 1.25 },
	/** How long a chant takes with the staff of Gridr. */
	gridr: 0.55,
	/** The share of a spell that leaps from its foe to the closest one. */
	ayamur: 0.1,
	/** The mana each hit of an ally gives. */
	osiris: 1.5,
	/** The power of the basic spells. */
	circe: 1.3,
	/** How hard a block pushes everyone around, against a plain hit, and how far that reaches, in pixels. */
	ajax: { push: 1.2, radius: 64 },
	/** Seconds a foe freezes when it first sees the character. */
	fafnir: 0.4,
	/** How far the character's light reaches, and the power of their hits of light. */
	ra: { light: 1.5, power: 1.25 },
	/** Seconds nothing can hurt the character for after a wound. */
	achilles: 2,
	/** How fast mana returns in the golden fleece. */
	fleece: 1.5,
	/** How fast the character moves in the seven-league boots. */
	leagues: 1.08,
	/** The power of a hit right after rolling through an attack. */
	theseus: 1.4,
	/** The cast in a row that costs no mana. */
	thoth: 7,
	/** The share of the last hit that bursts out of whoever a spell takes down. */
	dead: 0.6,
	/** The power of a spell on a foe that is weak to it. */
	sibyl: 1.3,
	/** The mana each foe a spell takes down gives. */
	philosopher: 4,
	/** The power of the spells of ice and wind, and the seconds they slow for. */
	pearl: { power: 1.25, slow: 2 },
	/** Seconds a foe hit by a spell loses sight of the character. */
	eris: 1.5,
	/** The chance that a spell is cast again by itself, besides any other. */
	mimir: 0.2,
	/** Seconds the first hit a foe takes burns for, when an ally lands it. */
	yaga: 1,
	/** Seconds the foes around an ally freeze when it falls, and how far that reaches, in pixels. */
	orpheus: { stun: 1.5, radius: 90 },
	/** The hit in a row that bursts, its power, and the share that reaches everyone around. */
	draupnir: { every: 8, power: 2, share: 0.8 },
	/** Seconds every foe around loses sight of a character it has just wounded, and how far that reaches, in pixels. */
	gyges: { blind: 2.5, radius: 130 },
	/** The power of everything the character does, and what their stamina pays for it. */
	andvari: { power: 1.15, cost: 1.2 },
	/** Seconds the eye of Horus needs before it stops another wound. */
	horus: 90,
	/** The share of the time that fire, poison and slowness last on the character. */
	scarab: 0.4,
	/** The mana a block and a well-timed one give. */
	magatama: { block: 4, parry: 10 },
	/** Seconds every foe of the room that has noticed the character freezes when they call an ally. */
	gjallarhorn: 1,
	/** The share of its life each ally recovers with a foe that spells or allies take down. */
	amalthea: 0.15,
	/** The power of the hits of the allies while the character is wounded. */
	olifant: 1.35,
	/** The power of the first hit of a weapon after a spell, and the mana it gives back. */
	sigrdrifa: { power: 1.8, mana: 3 },
	/** What each hit in a row adds to the power of a spell, and the most hits that count. */
	rok: { each: 0.03, most: 10 },
	/** The power of a hit on a foe whose last one was of the other kind, a spell or a weapon. */
	jelling: 1.2,
	/** Seconds the foes around lose sight of whoever rolls through an attack, how far that reaches, and the power of their spells right after. */
	dionysus: { blind: 2, radius: 130, power: 1.3 },
	/** The power of a spell on a foe that does not see the character. */
	agamemnon: 1.5,
	/** Seconds the foes around freeze when they wound the character, and how far that reaches, in pixels. */
	tutankhamun: { stun: 1.5, radius: 90 },
	/** What each foe after the first adds to a thrust of the Trident of Amphitrite that reaches several, and the most that count. */
	amphitrite: { each: 0.25, most: 2 },
	/** Seconds the first thrust a foe takes from the trident of the Retiarius holds it in a net. */
	retiarius: 2.5,
	/** The power of the hits of Gáe Bulg on a foe with half of its life or less. */
	gaebulg: 1.6,
	/** Seconds a heavy stone of the Tathlum stuns a foe about to attack for, and the share that reaches the ones around. */
	tathlum: { stun: 1.4, share: 0.8 },
	/** The seconds the last stone of the sling of Illapa slows for, and how far around the foe its rain falls. */
	waraka: { slow: 3, radius: 60 },
	/** What the Balearic sling adds to its stones for each stretch of pixels to the foe, and the most that count. */
	balearic: { each: 0.12, most: 6, every: 20 },
	/** The seconds the disc of Hyacinthus always stays at the end, how far around the wind reaches, and how fast it pulls. */
	hyacinthus: { stays: 0.45, radius: 48, pulls: 150 },
	/** How far from its turn the disc of Perseus looks for one more foe. */
	acrisius: 120,
	/** The round the disc of Phaistos takes before the hand catches it: its distance and its seconds. */
	phaistos: { radius: 30, lasts: 0.4 },
	/** Seconds the foes around freeze when the character rolls through an attack, and how far that reaches, in pixels. */
	scale: { stun: 0.9, radius: 80 },
	/** The share of the last hit of a chain of the hammer of Etna that reaches everyone around as fire, and the seconds it burns for. */
	etna: { share: 1, burn: 2 },
	/** How hard whoever wounds the hide of Leviathan and everyone around is pushed, against a plain hit, and how far that reaches, in pixels. */
	hide: { push: 2, radius: 90 },
	/** Seconds nothing can hurt the character for after rolling through an attack in the skin Lindorm shed. */
	slough: 1.2,
	/** The power of a spell on a foe with half of its life or less, with the root Nidhogg gnawed. */
	root: 1.4,
	/** The stamina and the mana each foe the character takes down gives back with the apple of Ladon. */
	apple: { stamina: 15, mana: 3 },
	/** The power of the hits of the dagger of Medea on whoever is poisoned, on fire or slowed. */
	medea: 1.35,
	/** What each foe awake around adds to the sword of Spartacus, the most that count, and how far around, in pixels. */
	spartacus: { each: 0.08, most: 5, radius: 90 },
	/** Seconds the last hit of a chain of the sword of Nuada dazzles for, and how far around the foe, in pixels. */
	nuada: { blind: 1.6, radius: 60 },
	/** Seconds a heavy blow with Joyeuse costs no stamina for after it brings a foe down. */
	joyeuse: 5,
	/** The foes the club of the Dagda brings down, with a wound open, for each part of it that closes, and how large that part is. */
	dagda: { every: 3, share: 1 / 3 },
	/** What each stretch of a run adds to the blow it ends in with the lance of Don Quixote, in pixels, and the most that count. */
	quixote: { each: 0.12, most: 6, every: 20 },
	/** The puddle the last hit of a chain of the trident of Triton leaves: its seconds, how far it reaches, and how long it slows. */
	triton: { kind: "puddle", lasts: 4, radius: 26, every: 0.4, effects: { slow: 0.8 } },
	/** The power of the second arrow in a row of Robin Hood on the same foe. */
	robin: 2,
	/** The crack the last stone of a chain of Ayar Cachi opens ahead: its seconds, its size in pixels, and its share of the stone. */
	ayar: {
		kind: "crack",
		waits: 0.12,
		lasts: 1.2,
		radius: 13,
		length: 74,
		share: 0.55,
		every: 0.6,
		damage: "earth",
	},
	/** The seconds the disc of the Discobolus takes to gain all it can, and how much further and wider it flies by then. */
	discobolus: { seconds: 1.4, range: 0.45, wide: 0.9 },
	/** How much further the fists of Enkidu push, and what a foe does to the ones it is thrown against: its share, from how close, and for how long. */
	enkidu: { push: 0.8, flings: { share: 0.7, radius: 17, time: 0.25 } },
	/** Seconds the basic spells cost no mana for after a great one, with the staff of Merlin. */
	merlin: 4,
	/** Seconds the last hit of a chain of the scepter of Midas turns a foe into gold for, and the coins one that falls so leaves: some, and more on each floor. */
	midas: { lasts: 1.6, coins: { from: 3, each: 0.4 } },
	/** The power of the first swing after a well-timed block with the shield of Arthur, and the seconds there are for it. */
	arthur: { power: 2, time: 4 },
	/** How far Ochain hears a foe behind, in pixels, the share of its signal it lets pass, the power of the scream, the seconds it stuns for and those until the next one. */
	ochain: { radius: 100, signal: 0.55, power: 1, stun: 1.1, rests: 6 },
	/** Seconds the shield of Brynhild is up before its ring burns, how far it reaches, in pixels, and the seconds it burns for. */
	brynhild: { waits: 0.15, radius: 40, burn: 1.2 },
	/** The blow with the shield of Leonidas: seconds after a block there are for it, its power, its stamina, how far and how wide it reaches, and how it leaves whoever takes it. */
	leonidas: { time: 1, power: 2, cost: 10, reach: 36, arc: 1.1, stun: 0.6, push: 1 },
	/** The blows the shield of Atlas keeps, what a strong one counts for, and the wave that lets them go: its size, in pixels, and the power of each one kept. */
	atlas: {
		kind: "stones",
		lasts: 0.5,
		radius: 84,
		share: 0.6,
		stun: 0.5,
		damage: "earth",
		most: 5,
		strong: 2,
	},
	/** The feathers each block with the wings of Stymphalus shoots: how long and how fast they fly, how wide, in pixels, and their share of a hit. */
	stymphalus: {
		kind: "feathers",
		lasts: 0.45,
		radius: 15,
		speed: 300,
		share: 0.7,
		damage: "pierce",
	},
	/** The foes the pelta of Hippolyta goes for, how far from the character and how fast, in pixels, its share of a hit and the seconds it stuns for. */
	hippolyta: { foes: 3, reach: 130, speed: 280, share: 0.9, stun: 0.3 },
	/** Seconds the scales of the Hydra poison for, what each blow more of the same foe adds, the most, and how close the foe has to be, in pixels. */
	hydra: { from: 2, each: 1, most: 7, reach: 46 },
	/** The stamina each point of mana a spell lacks costs with the book of the nights. */
	nights: 2.5,
	/** How many foes more a bolt goes through with the orb of Morgana. */
	morgana: 1,
	/** The hit of an ally, of all of them, that has a foe dance with the horn of Oberon, and for how many seconds. */
	oberon: { every: 7, lasts: 1.8 },
	/** How far the Rosetta Stone takes the mark of a rune to one foe more, in pixels. */
	rosetta: 90,
	/** How many times faster mana returns with the iron mask while an illusion has a foe busy. */
	ironmask: 2.5,
	/** What the stamina of everything costs without wounds, under the headdress of Moctezuma. */
	moctezuma: 0.75,
	/** The power of every hit on whoever wounded the character in the mail of Beowulf, and the seconds it lasts. */
	beowulf: { power: 1.3, lasts: 6 },
	/** Seconds after a roll for the next one to cost nothing in the boots of Puss in Boots. */
	puss: 0.45,
	/** The stamina the Clipeus of Augustus gives back once lowered for each blow it stopped, and the most blows that count. */
	augustus: { each: 12, most: 4 },
	/** The mana each spell stopped with the Moon of the Lake gives. */
	lake: 8,
	/**
	 * The well-timed blocks with the Buckler of Panacea, with a wound open, for each part of it that closes, how large
	 * that part is, and the most blocks that count of each foe.
	 */
	panacea: { every: 3, share: 1 / 3, each: 3 },
	/** The share of its time a potion takes to drink with the Targe of Hebe. */
	hebe: 0.5,
	/** The mana each bolt of lightning blocked with the eye of Brontes gives. */
	brontes: { mana: 4 },
	/** The condition every piece in use recovers with each blow of earth blocked with the fragment of Troy. */
	troy: { mends: 0.02 },
} as const;

/** The share of a wound a hit takes from a wanderer or a guardian that is not resting, stunned or out of breath. */
export const BRACED = 0.2;

/**
 * What the last blow on a boss has to be for its trophy: the seconds after a roll that still count as right
 * after it, those after rolling through an attack that count as an answer to it, and how far behind a hit
 * has to come from, as the cosine between its way and where the boss looks.
 */
export const LAST_BLOW = { rolled: 1, answered: 1.2, behind: 0.5 } as const;

/** How far an explosion reaches, in pixels. */
export const BLAST = 42;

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

/** What the aids a player can turn on give: the seconds of warning they add to every attack. */
export const AIDS = { warning: 0.5 } as const;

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
 * How many adventurers fit in each place on a day, how far above and ahead of the deepest floor reached
 * they are met, in floors, how often somebody prays and somebody else comes the same day, and how much
 * room they leave around whatever is used and around each other, in pixels.
 */
export const GUILDMATES_AT = {
	guild: 4,
	below: 4,
	safeZone: 2,
	city: 4,
	near: { above: 10, ahead: 5 },
	church: { someone: 0.55, another: 0.35 },
	clear: 40,
	apart: 40,
} as const;

/**
 * The adventurer who does not come back: the deepest floor reached before it happens, with the chapters of
 * their story heard or the mornings passed that bring it, how many floors above the deepest one it may be,
 * the days they hold on, the days after those until everyone gives them up, the floors the Guild asks
 * about, and the reputation for bringing them home.
 */
export const LOST = {
	from: 6,
	chapters: 2,
	mornings: 12,
	above: 2,
	days: 8,
	mourned: 10,
	asked: 3,
	reputation: 8,
} as const;

/** The days an adventurer of the Guild lets pass between two chapters of their story. */
export const STORIES = { rest: 2 } as const;

/**
 * The time of day, in hours: the minutes of play a full day lasts, when a new day begins, when the
 * character wakes up, the hour of a new playthrough, and when light comes and goes in
 * the hours the sky shows.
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

/** What anything sold or mended below ground costs for each coin it costs in the town. */
export const PRICES_BELOW = 1.5;

/** The share of the Guild's price that whoever trades below ground pays for crystals. */
export const CRYSTALS_BELOW = 0.75;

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
 * What a job asks for: the foes of each species, or `others` for the rest, with one more every few
 * floors, and the crystals as a share of what a trip to that floor brings home.
 */
export const JOB_GOALS = {
	hunt: { skeleton: 5, archer: 3, bat: 5, guard: 3 } as Readonly<
		Partial<Record<FoeSpecies, number>>
	>,
	others: 3,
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
	power: { base: 0.5, perHundred: 0.15 },
	bite: { base: 0.75, perHundred: 0.25 },
	stun: { base: 0.8, perHundred: 0.1 },
	earns: 4,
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

/**
 * Athena's blessing on whoever holds their ground: the seconds without walking or rolling it takes, how
 * much more the armor stops, the share of the stamina a block still costs, and the endurance each earns.
 */
export const ATHENA = { after: 0.35, armor: 1.4, guard: 0.6, earns: 8 } as const;

/** Thor's blessing on a heavy hit: the seconds it leaves a foe stunned, and the strength it earns. */
export const THOR = { stun: 1.5, earns: 14 } as const;

/**
 * Hermes's blessing on the first hit after rolling through an attack: the seconds there are to land it,
 * and the power and the life it adds.
 */
export const HERMES = { time: 2.5, power: 0.7, bite: 0.6 } as const;

/** Pollux's blessing on a long combo: the hits it takes, and the stamina and the endurance of each one after. */
export const POLLUX = { from: 3, stamina: 11, earns: 12 } as const;

/**
 * Skadi's blessing against slowed foes: the power and the life each hit adds, and the seconds the ice of
 * her followers slows a foe before the spell learns to do it for longer.
 */
export const SKADI = { power: 0.35, bite: 0.25, slow: 1.6 } as const;

/**
 * Illapa's blessing on lightning and echoes: the foes they jump to from the one it strikes, how far, and the share of
 * the power and of the life it keeps.
 */
export const ILLAPA = { jumps: 2, reach: 62, kept: 0.35 } as const;

/**
 * Hecate's blessing on a spell that is not the one cast before it: what it adds to its power, the share of
 * its mana it saves, and the seconds the page shows it for.
 */
export const HECATE = { power: 0.35, saves: 0.15, shows: 0.7 } as const;

/**
 * Shu's blessing: the seconds a foe pushed against something solid is stunned, the least speed it has to
 * arrive with, in pixels each second, the seconds until the same foe can be stunned so again, and the
 * agility each one earns.
 */
export const SHU = { stun: 1.2, speed: 40, again: 9, earns: 8 } as const;

/**
 * Pachamama's blessing: the seconds a blocked hit keeps the next earth spell waiting to be stronger, what it
 * gains in power and in the life it takes, and the endurance each blocked hit earns.
 */
export const PACHAMAMA = { time: 5, power: 0.5, bite: 0.4, earns: 6 } as const;

/** Amaterasu's blessing on a foe beaten with light: the stamina and the mana it returns, and the magic it earns. */
export const AMATERASU = { stamina: 20, mana: 5, earns: 4 } as const;

/** Morrigan's blessing on a poisoned foe: what each hit gains, and the dexterity it earns. */
export const MORRIGAN = { power: 0.3, bite: 0.3, earns: 4 } as const;

/**
 * Hades' blessing: the share of its life each ally gets back when a foe falls near it, how near, in pixels,
 * and the magic it earns.
 */
export const HADES = { heals: 0.1, reach: 80, earns: 2 } as const;

/**
 * Ogún's blessing on a swing that reaches several foes: the power and the life that each foe past the first
 * adds to every hit of it, how many of them count, and the strength each hit earns.
 */
export const OGUN = { power: 0.3, bite: 0.25, most: 3, earns: 6 } as const;

/**
 * Cernunnos' blessing on a foe that an animal of the character's is fighting: what each hit of the character
 * gains, and the endurance it earns.
 */
export const CERNUNNOS = { power: 0.15, bite: 0.1, earns: 2 } as const;

/**
 * Odin's blessing: the seconds a foe stays marked by a rune that reached it, what the next hit with anything else
 * gains by reading the mark, and the magic that earns.
 */
export const ODIN = { time: 4, power: 0.6, bite: 0.5, earns: 5 } as const;

/**
 * Loki's blessing: what a hit gains on a foe that is busy with somebody else or has lost sight of the
 * character, and the agility that earns.
 */
export const LOKI = { power: 0.45, bite: 0.35, earns: 5 } as const;

/**
 * Hephaestus's blessing, while the weapon is enchanted: the share of its condition that each foe beaten gives
 * back, and the strength that earns. The weapon wears less with it, and at its full strength not at all.
 */
export const HEPHAESTUS = { mends: 0.05, earns: 12 } as const;

/**
 * Poseidon's blessing on a soaked foe: the mana each hit gives back and the dexterity it earns. It waits `again`
 * seconds between two of them, however many foes are hit, so what one soak gives back is less than the jet cost.
 */
export const POSEIDON = { mana: 2.6, again: 2, earns: 10 } as const;

/**
 * How far the character can go before the offer to wear what they just took ends, in pixels: from where
 * they stood still, and while they still hold the direction they came with.
 */
export const FINDS = { still: 2, walking: 40 } as const;

/**
 * The glow that gathers small loot: the floor whose camp it joins the character at, how fast it flies, the turns
 * it makes around them each second and how far, the seconds it waits to see something fall and blinks red
 * over what does not fit, how far behind it comes into a room, and the distance that puts what fits first.
 */
export const GLOW = {
	joins: CAMP_EVERY,
	speed: 440,
	turns: 0.45,
	orbit: { x: 16, y: 7 },
	pause: 0.12,
	refuses: 0.7,
	behind: 40,
	last: 10_000,
} as const;
