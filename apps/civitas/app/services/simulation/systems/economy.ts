/**
 * The monthly economy: wages, exports, rent, spending, taxes, utility bills, imports and upkeep,
 * each one a transfer between accounts. Nothing is paid out of thin air, so the money in the
 * world only changes where the external market buys from or sells to the city. A river intake's
 * upkeep rises with the treatment its water needs. Every amount is
 * priced in currency units and charged in whole centavos, rounded once at its transfer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EconomyReport, Flow } from "../diagnostics";
import type { System } from "../system";
import type { PropertyBand } from "../types";
import type { World } from "../world";

import { MONTH } from "../calendar";
import { serviceCredit } from "../developer-credit";
import { payDividends } from "../dividends";
import { commutingLitres, dieselPrice, freightLitres, gasPrice } from "../fuel";
import { buyFuel, residentCarKm } from "../fuel-purchases";
import { wellQuality } from "../groundwater";
import { nextExportJobs } from "../growth";
import { householdSpending } from "../households";
import { monthlyRent } from "../indicators";
import { dwellingRentPerSquareMeter } from "../land-value";
import { roundCentavos, toCentavos, toUnits } from "../money";
import { pension, retirees } from "../pensions";
import { utilityTariff } from "../policies";
import { intakeTreatment } from "../river-quality";
import { localShare } from "../shopping";
import {
	CLASS_BAND,
	collectTax,
	homeBand,
	levyRate,
	PROPERTY_BANDS,
	propertyPhase,
} from "../taxes";
import { buildingCashShare } from "../tenure";
import { nextLevel, regionalLevel, START_LEVEL, targetLevel, workdaysLost } from "../wage-level";
import { basicWage, typeWage, wageRates } from "../wages";

/**
 * Runs monthly, last, so it bills the month every other system shaped. Payments run in the order
 * money reaches each party: households are paid before they pay rent, taxes and bills, and
 * businesses are taxed on what they earned this month.
 */
export const economy: System = {
	name: "economy",
	interval: MONTH,
	owns: [
		"ledger",
		"exportMarket",
		"wageLevel",
		"stats.wageLevel",
		"stats.paidRentShare",
		"buildings.*.taxBand",
	],
	phases: {
		settle({ world }) {
			growExportMarket(world);
			moveWageLevel(world);
			let { businesses, external, households, municipality } = world.data.city;
			let { prices } = world.data.config;
			let revenue = 0;

			let wages = 0;
			let { employed, inboundCommuters } = world.data.stats;
			let inboundShare =
				inboundCommuters === 0 ? 0 : inboundCommuters / (employed + inboundCommuters);
			let rates = wageRates(world);
			let basic = basicWage(world) * (1 - workdaysLost(world));
			for (let building of world.buildings()) {
				if (building.workers === 0) continue;
				let pay = toCentavos(building.workers * basic * typeWage(rates, building.type));
				let inbound = roundCentavos(pay * inboundShare);
				world.transfer(building.owner, external, inbound, "commuter-wages");
				wages += world.transfer(building.owner, households, pay - inbound, "wages");
				let perWorker = world.content.buildings[building.type]?.capabilities.exportsPerWorker ?? 0;
				let exports = toCentavos(building.workers * perWorker);
				revenue += world.transfer(external, businesses, exports, "exports");
			}
			wages += world.transfer(
				external,
				households,
				toCentavos(world.data.stats.commuters * prices.wage * regionalLevel(world)),
				"regional-wages",
			);
			let pensions = world.transfer(
				external,
				households,
				toCentavos(retirees(world) * pension(world)),
				"pensions",
			);

			let { listed, owed, rentalValue } = rentRoll(world);
			let rentPaid = world.transfer(households, businesses, toCentavos(owed), "rent");
			revenue += rentPaid;
			world.data.stats.paidRentShare = listed > 0 ? owed / listed : undefined;
			let taxPaid = collectTax(world, households, wages, "income");
			let phase = propertyPhase(world);
			for (let band of PROPERTY_BANDS) {
				if (phase === 0) break;
				taxPaid += collectTax(world, households, toCentavos(phase * rentalValue[band]), band);
			}
			let before = world.balance(households);
			bill(world, municipality);
			let billsPaid = before - world.balance(households);
			let fuelPaid = payCommutingFuel(world);
			let disposable = wages + pensions - rentPaid - taxPaid - billsPaid - fuelPaid;
			let spending = roundCentavos(householdSpending(disposable, world.balance(households)));
			let local = localShare(world);
			let sales = world.transfer(
				households,
				businesses,
				roundCentavos(spending * local),
				"consumption",
			);
			let away = world.transfer(households, external, spending - sales, "regional-shopping");
			revenue += sales;
			payFreightFuel(world, sales);
			collectTax(world, businesses, revenue, "business");
			serviceCredit(world);

			for (let building of world.buildings()) {
				let upkeep =
					(world.content.buildings[building.type]?.monthlyUpkeep ?? 0) *
					intakeTreatment(world, building) *
					(wellQuality(world, building)?.treatment ?? 1);
				world.transfer(building.owner, external, toCentavos(upkeep), "upkeep");
			}
			payDividends(world);

			world.data.ledger.previous = world.data.ledger.current;
			world.data.ledger.current = {};
			world.report("economy", {
				...largestFlows(world),
				wages: {
					average: rates.average,
					basic: toCentavos(basic),
					unused: rates.unused,
					posts: rates.posts,
				},
				shopping: { local, away },
			});
			world.changes.push({ type: "ledger", ledger: structuredClone(world.data.ledger) });
		},
	},
};

/**
 * The month's rents in units: `listed`, what the developers' occupied homes would rent for at
 * list price; `owed`, the cash their households pay, which owners and households sharing a home
 * keep below list; and `rentalValue`, every occupied home at list price split by its families'
 * property tax bands, each band's base.
 */
function rentRoll(world: World): {
	listed: number;
	owed: number;
	rentalValue: Record<PropertyBand, number>;
} {
	let { businesses } = world.data.city;
	let listed = 0;
	let owed = 0;
	let rentalValue = { property1: 0, property2: 0, property3: 0, property4: 0, property5: 0 };
	let levied = PROPERTY_BANDS.some((band) => levyRate(world.data, world.municipality, band) > 0);
	for (let building of world.buildings()) {
		let rent = monthlyRent(building, dwellingRentPerSquareMeter(world, building), world.content);
		let band = levied ? homeBand(building.classes, building.taxBand) : undefined;
		if (band === undefined) delete building.taxBand;
		else building.taxBand = band;
		if (rent > 0 && building.residents > 0) {
			for (let [index, count] of (building.classes ?? []).entries()) {
				let band = CLASS_BAND[index] ?? "property3";
				rentalValue[band] += (rent * count) / building.residents;
			}
		}
		if (building.owner !== businesses) continue;
		listed += rent;
		owed += rent * buildingCashShare(world, building.classes);
	}
	return { listed, owed, rentalValue };
}

/**
 * Bills each consumer for the electricity and water metered in the month utilities just closed,
 * at the tariff the policy in force sets for that consumer, and pays the external suppliers for
 * what was imported. The utility's own buildings are its own consumption and go unbilled.
 */
function bill(world: World, utility: string) {
	let meter = world.data.meter.closed;
	let { prices } = world.data.config;
	let { external } = world.data.city;
	let tariff = (account: string, kind: "electricity" | "water") =>
		utilityTariff(world.data, world.municipality, account, kind);
	for (let [account, kWh] of Object.entries(meter.electricityByAccount)) {
		if (account !== utility)
			world.transfer(
				account,
				utility,
				toCentavos(kWh * tariff(account, "electricity")),
				"electricity",
			);
	}
	for (let [account, cubicMeters] of Object.entries(meter.waterByAccount)) {
		if (account !== utility)
			world.transfer(account, utility, toCentavos(cubicMeters * tariff(account, "water")), "water");
	}
	world.transfer(
		utility,
		external,
		toCentavos(meter.importedKWh * prices.electricityImport),
		"electricity-imports",
	);
	let waterImports = toCentavos(meter.importedWater * prices.waterImport);
	world.transfer(utility, external, waterImports, "water-imports");
	for (let [account, charge] of Object.entries(meter.contractCharges ?? {})) {
		world.transfer(account, external, toCentavos(charge), "electricity-contracts");
	}
	let wholesale = world.data.fuel?.wholesale;
	let gas = gasPrice(wholesale);
	for (let [account, cubicMeters] of Object.entries(meter.gasBurned ?? {})) {
		world.transfer(account, external, toCentavos(cubicMeters * gas), "generation-gas");
	}
	if (world.data.config.settings.generationFuel === "free") return;
	let diesel = dieselPrice(wholesale);
	for (let [account, litres] of Object.entries(meter.dieselLitres ?? {})) {
		world.transfer(account, external, toCentavos(litres * diesel), "generation-fuel");
	}
}

/**
 * Households pay for the fuel residents' cars burned on last month's commutes, at the pump price.
 * @returns Centavos paid.
 */
function payCommutingFuel(world: World): number {
	if (world.data.config.settings.vehicleFuel !== "bought") return 0;
	let { fuel, city } = world.data;
	let litres = commutingLitres(residentCarKm(world), fuel?.electricShare ?? 0);
	return buyFuel(world, city.households, litres, "commuting-fuel");
}

/** Shops pay for the fuel their freight burned delivering `sales` centavos of goods. */
function payFreightFuel(world: World, sales: number) {
	if (world.data.config.settings.vehicleFuel !== "bought") return;
	buyFuel(world, world.data.city.businesses, freightLitres(toUnits(sales)), "freight-fuel");
}

/** Flows the monthly economy record lists in each direction. */
export const REPORTED_FLOWS = 5;

/**
 * The month's largest inflows and outflows of the treasury, households and businesses, each a
 * ledger line, largest first; ties keep the accounts' and reasons' order.
 */
function largestFlows(world: World): EconomyReport {
	let { city, ledger } = world.data;
	let accounts = [
		["treasury", city.municipality],
		["households", city.households],
		["businesses", city.businesses],
	] as const;
	let lines: Flow[] = [];
	for (let [account, id] of accounts) {
		for (let [reason, amount] of Object.entries(ledger.previous[id] ?? {})) {
			lines.push({ account, reason, amount });
		}
	}
	let largest = (sign: 1 | -1) =>
		lines
			.filter((line) => line.amount * sign > 0)
			.map((line) => ({ ...line, amount: Math.abs(line.amount) }))
			.sort((a, b) => b.amount - a.amount)
			.slice(0, REPORTED_FLOWS);
	return { inflows: largest(1), outflows: largest(-1) };
}

/**
 * Moves the outside market a month towards the size the city's residents support, at the pace
 * the game was created with, before the month's exports are paid.
 */
function growExportMarket(world: World) {
	let { config, exportMarket, stats } = world.data;
	let jobs = nextExportJobs(exportMarket.jobs, {
		pace: config.settings.growthPace,
		residents: stats.population,
		base: config.connections.industrialMarket,
	});
	world.data.exportMarket = { jobs };
}

/**
 * Moves a town's wage level a month toward what its labour market calls for, before anyone is
 * paid, so this month's wages follow the posts and workers the census found.
 */
function moveWageLevel(world: World) {
	if (world.data.config.settings.wageLevel !== "town") return;
	let { jobs, employed, inboundCommuters } = world.data.stats;
	let target = targetLevel({ postPay: wageRates(world).average, jobs, employed, inboundCommuters });
	world.data.wageLevel = nextLevel(world.data.wageLevel ?? START_LEVEL, target);
	world.data.stats.wageLevel = world.data.wageLevel;
}
