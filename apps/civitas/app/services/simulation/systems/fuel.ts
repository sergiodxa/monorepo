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

import { HOUR, MONTH } from "../calendar";
import {
	ELECTRIC_AVAILABILITY,
	KWH_PER_KM,
	electricTarget,
	initialFuel,
	nextElectricShare,
	nextWholesale,
	pumpPrice,
} from "../fuel";
import { fuelPolicy, residentCarKm } from "../fuel-purchases";
import { nextOilMonth } from "../oil";
import { utilityTariff } from "../policies";
import { BUENOS_AIRES_ERA_TABLE, yearAt } from "../technology";

/** Moves the oil price and the local fuel price one month, from the seeded `oil` stream. */
export const fuel: System = {
	name: "fuel",
	interval: MONTH,
	owns: ["fuel"],
	phases: {
		/** Sets the month's home charging load as the month begins, before the hour's power flows. */
		allocate({ world }) {
			let fuel = world.data.fuel;
			if (fuel === undefined || world.data.config.settings.vehicleFuel !== "bought") return;
			let charging = homeCharging(world, fuel.electricShare ?? 0);
			if (charging > 0) fuel.chargingPerResident = charging;
			else delete fuel.chargingPerResident;
		},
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
			let charging = current.chargingPerResident;
			world.data.fuel = {
				oil: state,
				wholesale,
				electricShare,
				...(charging === undefined ? {} : { chargingPerResident: charging }),
			};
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

/**
 * kW each resident draws on average charging electric cars at home: the electric share of last
 * month's resident car-km at the energy an electric car uses per km, spread over every hour.
 */
function homeCharging(world: World, electricShare: number): number {
	let population = world.data.stats.population;
	if (population <= 0 || electricShare <= 0) return 0;
	let kWh = residentCarKm(world) * electricShare * KWH_PER_KM;
	return kWh / (MONTH / HOUR) / population;
}
