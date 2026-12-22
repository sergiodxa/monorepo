/**
 * The fuel system: once a month it moves the world oil price by the game's oil market setting and
 * passes a third of the gap through to the local wholesale fuel price, which diesel and gas follow.
 * It runs after the month's bills, so each month is billed at the prices it was played at; a
 * steady market leaves the state absent, which every reader takes as the base price.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { FuelReport } from "../diagnostics";
import type { FuelState } from "../fuel";
import type { OilShockKind } from "../oil";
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
	subsidyDrag,
} from "../fuel";
import { fuelPolicy, fuelSpending, residentCarKm } from "../fuel-purchases";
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
			let { state, started } = nextOilMonth(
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
			world.report(
				"fuel",
				fuelReport(
					world,
					current.oil.price,
					world.data.fuel,
					started?.kind ?? null,
					pump,
					policy.subsidy,
				),
			);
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
	let { tariff, availability } = carBuyers(world);
	return electricTarget(pump, tariff, availability);
}

/** What car buyers weigh besides the pump: the household tariff and the era's electric models. */
function carBuyers(world: World): { tariff: number; availability: number } {
	let { config, city, time } = world.data;
	let year = yearAt(config.settings.startYear, time);
	let era = BUENOS_AIRES_ERA_TABLE.filter((entry) => entry.from <= year).at(-1)?.era ?? "";
	let tariff = utilityTariff(world.data, world.municipality, city.households, "electricity");
	return { tariff, availability: ELECTRIC_AVAILABILITY[era] ?? 0 };
}

/**
 * The month's fuel report: the shock that began, the oil price's move over the month and over
 * three, the treasury's and households' fuel spending, and what a subsidy costs electric cars.
 */
function fuelReport(
	world: World,
	before: number,
	now: FuelState,
	shock: OilShockKind | null,
	pump: number,
	subsidy: number,
): FuelReport {
	let { city, history, ledger } = world.data;
	let quarter = history.at(-3)?.fuel;
	let treasuryAmount = fuelSpending(world, city.municipality);
	let expenses = -Object.values(ledger.previous[city.municipality] ?? {}).reduce(
		(sum, amount) => sum + Math.min(0, amount),
		0,
	);
	let householdsAmount = fuelSpending(world, city.households);
	let earlier = quarter?.spending.households ?? 0;
	let { tariff, availability } = carBuyers(world);
	return {
		shock,
		monthChange: now.oil.price / before - 1,
		quarterChange: quarter === undefined ? null : now.oil.price / quarter.oil - 1,
		treasuryShare: expenses > 0 ? treasuryAmount / expenses : 0,
		treasuryAmount,
		subsidyDrag: subsidy > 0 ? subsidyDrag(pump, subsidy, tariff, availability) : 0,
		householdsChange: earlier > 0 ? householdsAmount / earlier - 1 : null,
		householdsAmount,
	};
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
