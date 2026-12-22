/**
 * The fuel system: once a month it moves the world oil price by the game's oil market setting and
 * passes a third of the gap through to the local wholesale fuel price, which diesel and gas follow.
 * It runs after the month's bills, so each month is billed at the prices it was played at; a
 * steady market leaves the state absent, which every reader takes as the base price.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { System } from "../system";
import type { World } from "../world";

import { MONTH } from "../calendar";
import {
	ELECTRIC_AVAILABILITY,
	electricTarget,
	initialFuel,
	nextElectricShare,
	nextWholesale,
	pumpPrice,
} from "../fuel";
import { fuelPolicy } from "../fuel-purchases";
import { nextOilMonth } from "../oil";
import { utilityTariff } from "../policies";
import { BUENOS_AIRES_ERA_TABLE, yearAt } from "../technology";

/** Moves the oil price and the local fuel price one month, from the seeded `oil` stream. */
export const fuel: System = {
	name: "fuel",
	interval: MONTH,
	owns: ["fuel"],
	phases: {
		publish({ world }) {
			let { settings } = world.data.config;
			let current = world.data.fuel ?? initialFuel();
			let buyers = settings.vehicleFuel === "bought";
			let policy = fuelPolicy(world);
			if (settings.oilMarket === "steady" && !buyers && world.data.fuel === undefined) return;
			let { state } = nextOilMonth(
				current.oil,
				world.random("fuel"),
				settings.oilMarket,
				world.data.time,
			);
			let wholesale = nextWholesale(current.wholesale, state.price);
			let share = current.electricShare ?? 0;
			let pump = pumpPrice(wholesale, policy.tax, policy.subsidy);
			let electricShare = buyers ? nextElectricShare(share, newCarTarget(world, pump)) : share;
			world.data.fuel = { oil: state, wholesale, electricShare };
		},
	},
	invariants: [
		{
			name: "electric-share-within-fleet",
			watch: () => (world) => {
				let share = world.data.fuel?.electricShare ?? 0;
				return share >= 0 && share <= 1 ? [] : [`electric share ${share} outside 0 to 1`];
			},
		},
		{
			name: "fuel-prices-finite",
			watch: () => (world) => {
				let { oil, wholesale } = world.data.fuel ?? initialFuel();
				let prices = [oil.price, wholesale];
				return prices.every((price) => Number.isFinite(price) && price >= 0)
					? []
					: [`fuel prices out of range: oil ${oil.price}, wholesale ${wholesale}`];
			},
		},
	],
};

/**
 * The share of new cars residents buy electric this month: what the era offers, weighed by what a
 * km costs at the pump, fuel tax and subsidy included, against the household electricity tariff.
 */
function newCarTarget(world: World, pump: number): number {
	let { config, city, time } = world.data;
	let year = yearAt(config.settings.startYear, time);
	let era = BUENOS_AIRES_ERA_TABLE.filter((entry) => entry.from <= year).at(-1)?.era ?? "";
	let tariff = utilityTariff(world.data, world.municipality, city.households, "electricity");
	return electricTarget(pump, tariff, ELECTRIC_AVAILABILITY[era] ?? 0);
}
