/**
 * The numbers of the town's economy, gathered so playtesting changes them here. Costs are in
 * expeditions, what a typical trip earns at a depth, so the balance holds however deep the player goes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/**
 * What a trip earns, in coins: it grows from the first floor's as a power of the depth, and from `steady`
 * on in step with it, because a trip crosses more or less the same rooms however deep they are.
 */
export const EXPEDITION = { firstFloor: 75, growth: 1.4, steady: 15 } as const;

/** The days between two installments of a loan. */
export const WEEK = 7;

/** The share of an item's worth the bank pays for it, whatever it is. */
export const BANK_PAYS = 0.2;

/**
 * Loans: what is paid back for each coin lent, the expeditions one installment aims for, the most weeks a
 * loan lasts, the payments missed in a row before the bank acts, and the reputation each one costs.
 */
export const LOAN = { cost: 1.2, pace: 1.5, weeks: 30, patience: 3, missed: -6 } as const;

/**
 * The banks: the one in town, those of the floor cities, and the bankers of the safe zones. `fee` is the
 * share each keeps of the coins left or taken out, and `cost` what is paid back for each coin it lends,
 * which grows with the danger of the place.
 */
export const BANKS = {
	town: { fee: 0, cost: LOAN.cost },
	city: { fee: 0, cost: 1.3 },
	zone: { fee: 0.1, cost: 1.4 },
} as const;

/** What the bank lends by standing: expeditions for equipment, and the share of the price of a home. */
export const LOAN_LIMITS = {
	bad: { equipment: 5, home: 0.5 },
	neutral: { equipment: 5, home: 0.5 },
	good: { equipment: 7, home: 0.6 },
	excellent: { equipment: 9, home: 0.7 },
} as const;

/** The largest installment the bank accepts for a home, in expeditions; it bounds what it lends for one. */
export const HEAVIEST_INSTALLMENT = 3;

/** The share of crystal income the Guild keeps from a player who is behind. */
export const GUILD_KEEPS = 0.5;

/** The rescue: its fee, and the most a player can owe for rescues, in expeditions to the floor of the fall. */
export const RESCUE = { fee: 0.5, most: 1.5 } as const;

/** Paid trips, in expeditions: home from a floor, and down to a floor city. */
export const TRAVEL = { home: 0.3, down: 0.25 } as const;

/**
 * The homes. Prices are fixed, worked out from 10, 25, 50 and 100 expeditions to floors 5, 15, 30 and 60.
 * `rest` is the share added to stamina and mana, `blessings` how many the statue offers each day
 * `strength` how much of its effect each one has, and `showcase` whether it has a place for the Collection.
 */
export const HOMES = {
	room: {
		price: 0,
		chest: 24,
		rest: 0,
		blessings: 1,
		strength: 0.05,
		yard: false,
		showcase: false,
	},
	cottage: {
		price: 7000,
		chest: 36,
		rest: 0.1,
		blessings: 2,
		strength: 0.07,
		yard: true,
		showcase: false,
	},
	house: {
		price: 83_000,
		chest: 54,
		rest: 0.15,
		blessings: 3,
		strength: 0.09,
		yard: true,
		showcase: false,
	},
	"large-house": {
		price: 330_000,
		chest: 80,
		rest: 0.2,
		blessings: 4,
		strength: 0.12,
		yard: true,
		showcase: true,
	},
	mansion: {
		price: 1_300_000,
		chest: 120,
		rest: 0.25,
		blessings: 5,
		strength: 0.15,
		yard: true,
		showcase: true,
	},
} as const;

/** Minutes of a trip the bonus of a good rest lasts. */
export const REST_MINUTES = 5;

/**
 * What stirs in the dungeon. Each day either kind may begin, from a first day on, on a floor from `above`
 * the deepest reached to `below` it. After `least` days it may end any day, so nobody can tell when.
 */
export const STIRRINGS = {
	first: 3,
	above: 5,
	below: 1,
	atOnce: 2,
	outbreak: { begins: 0.18, ends: 0.25 },
	rare: { begins: 0.12, ends: 0.25 },
	least: 2,
} as const;

/**
 * An outbreak's groups: how many more foes than usual, the most in one room, and how many times what a
 * species ever comes in, so the heavy ones that fight alone come in twos.
 */
export const OUTBREAK_GROUP = { more: 2, most: 6, times: 2 } as const;

/**
 * The wanderers: one stands somewhere on every seventh day, from the deepest floor reached to `above` it.
 */
export const WANDERING = { every: 7, above: 2 } as const;

/**
 * The floors kings take: the first day one can, the chance of each day while none is taken, the days that go by
 * after one falls, and how far above the deepest floor reached it can be.
 */
export const TAKING = { first: 5, begins: 0.3, rests: 4, above: 5 } as const;

/** The Guild's job against a king that took a floor: its pay in expeditions. Its days are those of an outbreak's. */
export const BOUNTY = { pay: 0.8 } as const;

/** The Guild's job against an outbreak: its foes, one more every few floors, its pay in expeditions and its days. */
export const CONTAINMENT = { count: 10, moreEvery: 6, pay: 0.5, days: 3 } as const;

/** The letters kept, few enough to be read at a glance; the oldest one makes room for a new one. */
export const LETTERS_KEPT = 4;

/** Coins are rounded to this many significant steps: prices under 100 to one coin, the rest to five. */
export const ROUNDING = { from: 100, step: 5 } as const;

/** The quality of the properties of a piece made to measure against what a floor usually gives, in hundredths. */
export const WORKMANSHIP = { from: 100, to: 120 } as const;
