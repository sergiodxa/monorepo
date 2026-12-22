/**
 * Fuel prices and the electric share of the fleet, as pure functions of prices and policies.
 * The pump price follows the world price over a few months; the electric share follows what a
 * household pays per km at the pump against the electricity tariff, as the fleet turns over.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { OilState } from "./oil";

import { initialOil, LITRES_PER_BARREL, OIL_BASE_PRICE } from "./oil";

/** Litres of diesel a generator burns per kWh it makes. */
export const GENERATOR_LITRES_PER_KWH = 0.27;

/** Litres a combustion car burns per km. */
export const LITRES_PER_KM = 0.08;

/** kWh an electric car draws per km. */
export const KWH_PER_KM = 0.18;

/** Refining, transport and margin, in currency units per litre on top of the crude cost. */
export const FUEL_MARKUP_PER_LITRE = 0.35;

/** Share of the gap to the current wholesale level the local price closes each month. */
export const PASS_THROUGH_PER_MONTH = 1 / 3;

/** Share of the fleet replaced each month: a car lasts about twelve years. */
export const FLEET_TURNOVER_PER_MONTH = 1 / 144;

/** Share of construction costs that follows the pump price. */
export const MATERIALS_FUEL_SHARE = 0.1;

/**
 * Share of new-car buyers with an electric car that suits them, by era: models, range and
 * chargers improve with time. An era not listed has none.
 */
export const ELECTRIC_AVAILABILITY: Readonly<Record<string, number>> = {
	present: 0.35,
	near: 0.8,
	late: 1,
};

/** How sharply buyers respond to the saving per km. */
const ADOPTION_STEEPNESS = 6;

/** The saving per km, as a share of the combustion cost, at which half of buyers go electric. */
const ADOPTION_MIDPOINT = 0.3;

/** The wholesale price per litre the world price implies once fully passed through. */
export function wholesaleTarget(worldPricePerBarrel: number): number {
	return worldPricePerBarrel / LITRES_PER_BARREL + FUEL_MARKUP_PER_LITRE;
}

/** Next month's local wholesale price, a third of the way from `local` to the world level. */
export function nextWholesale(local: number, worldPricePerBarrel: number): number {
	return local + PASS_THROUGH_PER_MONTH * (wholesaleTarget(worldPricePerBarrel) - local);
}

/** The price per litre a buyer pays: wholesale, plus every fuel tax, minus every subsidy. */
export function pumpPrice(wholesale: number, tax: number, subsidy: number): number {
	return Math.max(0, wholesale + tax - subsidy);
}

/**
 * The share of new cars that are electric: the era's availability, times a logistic of the
 * saving per km an electric car gives at the pump price and household tariff buyers pay.
 * @param pump Currency units per litre, after fuel tax and subsidy.
 * @param tariff Currency units per kWh a household pays, after its own subsidies.
 */
export function electricTarget(pump: number, tariff: number, availability: number): number {
	let combustion = pump * LITRES_PER_KM;
	let electric = tariff * KWH_PER_KM;
	let saving = combustion <= 0 ? -1 : 1 - electric / combustion;
	return availability / (1 + Math.exp(-ADOPTION_STEEPNESS * (saving - ADOPTION_MIDPOINT)));
}

/** Next month's electric share: the turnover replaces old cars with new ones at the target. */
export function nextElectricShare(share: number, target: number): number {
	return Math.min(1, Math.max(0, share + FLEET_TURNOVER_PER_MONTH * (target - share)));
}

/**
 * How many points of new-car electric share a fuel subsidy costs: the target without it, minus
 * the target with it. The Why? panel names the subsidy when this exceeds 0.05.
 */
export function subsidyDrag(
	pump: number,
	subsidy: number,
	tariff: number,
	availability: number,
): number {
	return (
		electricTarget(pump + subsidy, tariff, availability) -
		electricTarget(pump, tariff, availability)
	);
}

/** The energy a car costs per km at the fleet's electric share. */
export function energyCostPerKm(pump: number, tariff: number, electricShare: number): number {
	return (1 - electricShare) * pump * LITRES_PER_KM + electricShare * tariff * KWH_PER_KM;
}

/** What a m³ of gas costs a plant at the world oil price of 75 a barrel, its supply included. */
export const GAS_PRICE_AT_BASE_OIL = 0.3;

/** The local wholesale price per litre at the base world price, fully passed through. */
export const BASE_WHOLESALE = wholesaleTarget(OIL_BASE_PRICE);

/** The share of shops' sales their freight's fuel costs at the base fuel price. */
export const FREIGHT_FUEL_SHARE = 0.02;

/** The world oil market and the local wholesale fuel price that follows it, as the save holds them. */
export interface FuelState {
	oil: OilState;
	/** Currency units per litre before tax and subsidy, moving toward the world level each month. */
	wholesale: number;
	/** The share of residents' cars that are electric, from 0 to 1; absent is none. */
	electricShare?: number;
	/** kW each resident's share of electric cars draws charging at home, through the month; absent is none. */
	chargingPerResident?: number;
}

/** Litres residents' cars burn driving `carKm`, the electric share of them burning none. */
export function commutingLitres(carKm: number, electricShare: number): number {
	return carKm * (1 - electricShare) * LITRES_PER_KM;
}

/** Litres shops' freight burns delivering `sales` worth of goods, at the base share of their cost. */
export function freightLitres(sales: number): number {
	return (sales * FREIGHT_FUEL_SHARE) / BASE_WHOLESALE;
}

/** The market at the base price, fully passed through, as a new world or an older save starts. */
export function initialFuel(): FuelState {
	return { oil: initialOil(), wholesale: BASE_WHOLESALE };
}

/**
 * What a m³ of gas costs a power plant's owner, in proportion to the local wholesale fuel price,
 * so gas follows the world oil price with the same lag as diesel.
 */
export function gasPrice(wholesale = BASE_WHOLESALE): number {
	return (GAS_PRICE_AT_BASE_OIL * wholesale) / BASE_WHOLESALE;
}

/** What a litre of diesel costs a generator's owner: the local wholesale price, untaxed. */
export function dieselPrice(wholesale = BASE_WHOLESALE): number {
	return wholesale;
}
