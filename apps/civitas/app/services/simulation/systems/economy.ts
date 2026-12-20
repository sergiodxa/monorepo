/**
 * The monthly economy: wages, exports, rent, spending, taxes, utility bills, imports and upkeep,
 * each one a transfer between accounts. Nothing is paid out of thin air, so the money in the
 * world only changes where the external market buys from or sells to the city. Every amount is
 * priced in currency units and charged in whole centavos, rounded once at its transfer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EconomyReport, Flow } from "../diagnostics";
import type { System } from "../system";
import type { World } from "../world";

import { MONTH } from "../calendar";
import { monthlyRent } from "../indicators";
import { roundCentavos, toCentavos } from "../money";
import { utilityTariff } from "../policies";

/**
 * Runs monthly, last, so it bills the month every other system shaped. Payments run in the order
 * money reaches each party: households are paid before they pay rent, taxes and bills, and
 * businesses are taxed on what they earned this month.
 */
export const economy: System = {
	name: "economy",
	interval: MONTH,
	owns: ["ledger"],
	phases: {
		settle({ world }) {
			let { businesses, external, households, municipality } = world.data.city;
			let { prices } = world.data.config;
			let government = world.data.governments[world.data.player.government];
			let rates = government?.taxRates ?? { income: 0, business: 0 };
			let revenue = 0;

			let wages = 0;
			let { employed, inboundCommuters } = world.data.stats;
			let inboundShare =
				inboundCommuters === 0 ? 0 : inboundCommuters / (employed + inboundCommuters);
			for (let building of world.buildings()) {
				if (building.workers === 0) continue;
				let pay = toCentavos(building.workers * prices.wage);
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
				toCentavos(world.data.stats.commuters * prices.wage),
				"regional-wages",
			);

			let rent = toCentavos(
				world
					.buildings()
					.filter((building) => building.owner === businesses)
					.reduce(
						(sum, building) =>
							sum + monthlyRent(building, prices.rentPerSquareMeter, world.content),
						0,
					),
			);
			let rentPaid = world.transfer(households, businesses, rent, "rent");
			revenue += rentPaid;
			let incomeTax = roundCentavos(wages * rates.income);
			let taxPaid = world.transfer(households, municipality, incomeTax, "income-tax");
			let before = world.balance(households);
			bill(world, municipality);
			let billsPaid = before - world.balance(households);
			let disposable = wages - rentPaid - taxPaid - billsPaid;
			revenue += world.transfer(
				households,
				businesses,
				roundCentavos(householdSpending(disposable, world.balance(households))),
				"consumption",
			);
			let businessTax = roundCentavos(revenue * rates.business);
			world.transfer(businesses, municipality, businessTax, "business-tax");

			for (let building of world.buildings()) {
				let upkeep = world.content.buildings[building.type]?.monthlyUpkeep ?? 0;
				world.transfer(building.owner, external, toCentavos(upkeep), "upkeep");
			}

			world.data.ledger.previous = world.data.ledger.current;
			world.data.ledger.current = {};
			world.report("economy", largestFlows(world));
			world.changes.push({ type: "ledger", ledger: structuredClone(world.data.ledger) });
		},
	},
};

/** Share of a month's disposable income households spend at local businesses. */
export const CONSUMPTION_SHARE = 0.85;

/** Share of their savings households spend each month on top of their income. */
export const SAVINGS_DRAWDOWN = 0.03;

/**
 * What households spend locally in a month: most of what their wages leave after rent, income
 * tax and bills, plus a little of their savings. Spending follows income, so households never
 * spend themselves into debt, and savings settle where the drawdown matches what they put aside.
 */
export function householdSpending(disposable: number, savings: number): number {
	let fromIncome = CONSUMPTION_SHARE * Math.max(0, disposable);
	return fromIncome + SAVINGS_DRAWDOWN * Math.max(0, savings - fromIncome);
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
