/**
 * How households and shops buy fuel: at the local wholesale price, plus the fuel tax or less the
 * fuel subsidy of the government that has one in force over the city. Every purchase moves money
 * by transfers, so the treasury shows what its fuel policy earns or costs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { World } from "./world";

import { BASE_WHOLESALE, pumpPrice } from "./fuel";
import { toCentavos } from "./money";
import { policyFor } from "./policies";
import { monthlyVehicleKm } from "./road-wear";

/** The fuel tax and subsidy per litre over the city, and the account of the government setting them. */
export interface FuelPolicy {
	tax: number;
	subsidy: number;
	/** The account taxes go to and subsidies come from; null with no policy in force. */
	account: string | null;
}

/** The fuel policy in force over the city: the innermost government's with taxation that enacted one. */
export function fuelPolicy(world: World): FuelPolicy {
	let policy = policyFor(world.data, world.municipality, "fuel-pricing");
	if (policy === null) return { tax: 0, subsidy: 0, account: null };
	let perLitre = policy.parameters.perLitre ?? 0;
	let account = world.data.governments[policy.government]?.account ?? null;
	let taxed = policy.policy === "fuel-pricing/tax";
	return { tax: taxed ? perLitre : 0, subsidy: taxed ? 0 : perLitre, account };
}

/** Ledger reasons that pay for fuel or gas, or for a fuel policy. */
const FUEL_REASONS: ReadonlyArray<string> = [
	"commuting-fuel",
	"freight-fuel",
	"generation-fuel",
	"generation-gas",
	"fuel-tax",
	"fuel-subsidy",
];

/** Centavos `account` paid last month for fuel, gas and fuel policy: positive, and 0 (never -0) for none. */
export function fuelSpending(world: World, account: string): number {
	let lines = world.data.ledger.previous[account] ?? {};
	return 0 - FUEL_REASONS.reduce((sum, reason) => sum + Math.min(0, lines[reason] ?? 0), 0);
}

/**
 * The km residents' cars drove last month on the city's roads: every car-km, less the share
 * regional commuters drove into the city's jobs.
 */
export function residentCarKm(world: World): number {
	let carKm = 0;
	for (let segment of Object.values(world.data.roads.segments)) {
		carKm += monthlyVehicleKm(world, segment);
	}
	let { employed, inboundCommuters } = world.data.stats;
	let workers = employed + inboundCommuters;
	return workers === 0 ? carKm : (carKm * employed) / workers;
}

/** What a litre costs at the pump today: the local wholesale price with the fuel policy applied. */
export function pumpPriceIn(world: World): number {
	let { tax, subsidy } = fuelPolicy(world);
	return pumpPrice(world.data.fuel?.wholesale ?? BASE_WHOLESALE, tax, subsidy);
}

/**
 * `buyer` buys `litres` at the pump: the supplier gets the wholesale price, from the buyer less
 * the subsidy and from the government the subsidy; the government gets the tax. A subsidy never
 * exceeds the wholesale price, so the pump price never falls below zero.
 * @returns Centavos the buyer paid.
 */
export function buyFuel(world: World, buyer: string, litres: number, reason: string): number {
	let { external } = world.data.city;
	let wholesale = world.data.fuel?.wholesale ?? BASE_WHOLESALE;
	let { tax, subsidy, account } = fuelPolicy(world);
	let covered = Math.min(subsidy, wholesale);
	let paid = world.transfer(buyer, external, toCentavos(litres * (wholesale - covered)), reason);
	if (account === null) return paid;
	if (tax > 0) paid += world.transfer(buyer, account, toCentavos(litres * tax), "fuel-tax");
	if (covered > 0) world.transfer(account, external, toCentavos(litres * covered), "fuel-subsidy");
	return paid;
}
