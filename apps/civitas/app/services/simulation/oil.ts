/**
 * The world oil price: a seeded monthly process that reverts to a base level, with noise and
 * occasional supply cuts and gluts that decay over months. The city is a price taker, so only
 * the seed and the market setting move it, and the same seed gives the same price history.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Random } from "@sdxc/random";

/** How much the world price moves: a per-game setting. */
export type OilMarket = "steady" | "normal" | "volatile";

/** Currency units per barrel the price reverts to. */
export const OIL_BASE_PRICE = 75;

/** Litres in a barrel, for turning the world price into a price per litre. */
export const LITRES_PER_BARREL = 159;

/** Share of the gap to the base level the log price closes each month: a two-year half-life. */
const MEAN_REVERSION = 1 - 0.5 ** (1 / 24);

/** Each month's shock to the share of the shock still in force; a shock fades over about a year. */
const SHOCK_DECAY = 0.85;

/** The price never falls below this, in currency units per barrel. */
const PRICE_FLOOR = 10;

/** Noise and shock rate for each market. */
export const MARKETS: Readonly<Record<OilMarket, { noise: number; shockChance: number }>> = {
	steady: { noise: 0, shockChance: 0 },
	normal: { noise: 0.04, shockChance: 1 / 48 },
	volatile: { noise: 0.08, shockChance: 3 / 48 },
};

/** A supply cut lifts the price; a glut lowers it. */
export type OilShockKind = "supply-cut" | "glut";

/** A shock in progress. */
export interface OilShock {
	kind: OilShockKind;
	/** The log-price offset it adds now, shrinking by `SHOCK_DECAY` each month. */
	offset: number;
	/** Minutes since the founding when it began. */
	startedAt: number;
}

/** The world oil market as the save holds it. */
export interface OilState {
	/** Log of the price without the shock in force, which reverts to the base. */
	level: number;
	shock: OilShock | null;
	/** Currency units per barrel this month. */
	price: number;
}

/** What one month of the market did. */
export interface OilMonth {
	state: OilState;
	/** The shock that began this month, for the news. */
	started: OilShock | null;
}

/** The market at the base price with no shock, as a new world or a migrated save starts. */
export function initialOil(): OilState {
	return { level: Math.log(OIL_BASE_PRICE), shock: null, price: OIL_BASE_PRICE };
}

/**
 * Moves the market one month at minute `now`: the level reverts toward the base and takes this
 * month's noise, the shock in force decays, and a new shock may begin. A steady market draws
 * nothing and returns to the base, so switching to it settles the price.
 */
export function nextOilMonth(
	state: OilState,
	random: Random,
	market: OilMarket,
	now: number,
): OilMonth {
	let { noise, shockChance } = MARKETS[market];
	if (noise === 0 && shockChance === 0) return { state: initialOil(), started: null };
	let base = Math.log(OIL_BASE_PRICE);
	let level = state.level + MEAN_REVERSION * (base - state.level) + noise * normal(random);
	let shock: OilShock | null =
		state.shock === null || Math.abs(state.shock.offset * SHOCK_DECAY) < 0.01
			? null
			: { ...state.shock, offset: state.shock.offset * SHOCK_DECAY };
	let started: OilShock | null = null;
	if (random.bool(shockChance)) {
		started = random.bool(0.5)
			? { kind: "supply-cut", offset: Math.log(random.float(1.3, 1.8)), startedAt: now }
			: { kind: "glut", offset: Math.log(random.float(0.55, 0.75)), startedAt: now };
		shock = started;
	}
	let price = Math.max(PRICE_FLOOR, Math.exp(level + (shock?.offset ?? 0)));
	return { state: { level, shock, price }, started };
}

/** A standard normal draw from two uniform draws. */
function normal(random: Random): number {
	let u = Math.max(random.next(), Number.MIN_VALUE);
	let v = random.next();
	return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
