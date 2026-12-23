/**
 * A household's month in the city as it would weigh it before moving: wages less rent, income
 * tax and the bills it pays, less what missing school seats and clinic care cost it, plus what
 * the parks within reach are worth to it. Migration compares it with the region's income.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ContentSet } from "~/app/services/content/load";

import type { Building } from "./types";
import type { World } from "./world";

import { DAY, HOUR, MONTH } from "./calendar";
import { careAccess } from "./care-kinds";
import { healthcareNeed, MIGRANT_PROFILE, participation, students } from "./demography";
import { homeRent, rentBurden } from "./housing";
import { efficiency, households } from "./indicators";
import { dwellingRentPerSquareMeter } from "./land-value";
import { parkRiverFactor } from "./river-quality";
import { AFFORDABLE_BURDEN, classIncome } from "./social-classes";
import { levyRate, propertyRate } from "./taxes";
import { capabilitiesOf } from "./technology";
import { burdenRentShare } from "./tenure";
import { basicWage, wageRates } from "./wages";

/** One household's month in currency units, with the figures it follows from. */
export interface HouseholdBudget {
	/** People in the household: the average household of the dwellings it could live in. */
	size: number;
	/** Workers among them. */
	workers: number;
	/** Dwellings the household could take: vacant ones for a newcomer, occupied ones for a resident. */
	dwellings: number;
	wages: number;
	rent: number;
	incomeTax: number;
	/** The home's list rent, whether or not the household pays it: the property tax's base. */
	rentalValue: number;
	/** The city's property tax on the home's rental value, at its band's rate, owners included. */
	propertyTax: number;
	/** Electricity and water billed to the household itself; a landlord's bills are in the rent. */
	bills: number;
	/** What its children without a school seat cost it. */
	schooling: number;
	/** What its healthcare need no clinic serves costs it. */
	healthcare: number;
	/** What the open space parks give its members is worth to them. */
	recreation: number;
	/** What the household keeps: wages less every cost, plus recreation. */
	value: number;
}

/**
 * The budget of a household moving into one of the city's vacant dwellings, with the age mix of
 * migrants and a job for each of its workers, or null when no dwelling is vacant. Its children
 * and patients join the queue for seats and care before shortfalls are measured.
 */
export function arrivingHousehold(world: World): HouseholdBudget | null {
	let vacant = (building: Building) => vacantDwellings(building, world.content);
	return budget(world, vacant, MIGRANT_PROFILE, 1, true);
}

/**
 * The budget of a working household already living in the city, the kind that weighs a move for
 * income: the migrants' age mix in the city's occupied dwellings, its workers employed at the
 * city's rate, local and regional jobs together. Null when nobody lives in the city.
 */
export function residentHousehold(world: World): HouseholdBudget | null {
	if (world.data.stats.population === 0) return null;
	let { laborForce, employed, commuters } = world.data.stats;
	let employment = laborForce === 0 ? 0 : (employed + commuters) / laborForce;
	return budget(
		world,
		(building) => households(building, world.content),
		MIGRANT_PROFILE,
		employment,
		false,
	);
}

/**
 * The budget of a household of social class `index` (poorest first): its class's income, the
 * rent of the homes its class lives in, or for a newcomer the vacant homes it can afford under
 * 30% of that income, and the city's bills and service shortfalls. Null with no such home.
 */
export function householdBudget(
	world: World,
	index: number,
	arriving: boolean,
): HouseholdBudget | null {
	let income = classIncome(world.data.config.prices.wage, index);
	let count = (building: Building): number => {
		if (!arriving)
			return Math.ceil(classShare(building, index) * households(building, world.content));
		let vacant = vacantDwellings(building, world.content);
		if (vacant === 0) return 0;
		return rentBurden(world, homeRent(world, building), index) <= AFFORDABLE_BURDEN ? vacant : 0;
	};
	let employment = 1;
	if (!arriving) {
		let { laborForce, employed, commuters } = world.data.stats;
		employment = laborForce === 0 ? 0 : (employed + commuters) / laborForce;
	}
	let shared = budget(
		world,
		count,
		MIGRANT_PROFILE,
		employment,
		arriving,
		burdenRentShare(world, index),
		propertyRate(world, index),
	);
	if (shared === null) return null;
	let rate = levyRate(world.data, world.municipality, "income");
	let incomeTax = income * rate;
	let { rent, propertyTax, bills, schooling, healthcare, recreation } = shared;
	let value = income - incomeTax - rent - propertyTax - bills - schooling - healthcare + recreation;
	return { ...shared, wages: income, incomeTax, value };
}

/** The share of a building's residents in class `index`. */
function classShare(building: Building, index: number): number {
	if (building.residents === 0) return 0;
	return (building.classes?.[index] ?? 0) / building.residents;
}

/**
 * The share of the households able to move who choose the city: a logistic in the log of what
 * they keep in the city over the region's income, so at parity half choose each, a household
 * keeping nothing never comes, and `elasticity` sets how fast the share turns.
 */
export function cityShare(city: number, region: number, elasticity: number): number {
	if (city <= 0) return 0;
	if (region <= 0) return 1;
	let pull = (city / region) ** elasticity;
	return pull / (1 + pull);
}

/** How far households' moving costs spread either side of the configured cost, as a share of it. */
export const MOVING_COST_SPREAD = 0.5;

/**
 * The share of households the region's lead pays to move: those whose moving cost, spread evenly
 * `MOVING_COST_SPREAD` either side of `movingCost`, the lead earns back within `paybackMonths`.
 * Half leave where the lead exactly repays the configured cost, so departures rise smoothly with
 * the lead and a city settles at a size instead of emptying and refilling.
 */
export function regionDepartureShare(
	regionLead: number,
	paybackMonths: number,
	movingCost: number,
): number {
	if (regionLead <= 0 || movingCost <= 0) return regionLead > 0 ? 1 : 0;
	let repaid = (regionLead * paybackMonths) / movingCost;
	let share = (repaid - (1 - MOVING_COST_SPREAD)) / (2 * MOVING_COST_SPREAD);
	return Math.min(1, Math.max(0, share));
}

/** Dwellings a building could let today: its homes not yet taken, once it operates connected. */
export function vacantDwellings(building: Building, content: ContentSet): number {
	if (building.status !== "operating" || !building.connected) return 0;
	let dwellings = capabilitiesOf(building, content).dwellings ?? 0;
	return Math.max(0, dwellings - households(building, content));
}

/**
 * The average household over the dwellings `count` picks in each building, with members in the
 * `mix` age shares and `employment` of its workers in work. `joining` counts the household's own
 * members in the service queues, as a newcomer adds to them and a resident is already in them,
 * and `rentShare` is the part of each home's rent the household carries.
 */
function budget(
	world: World,
	count: (building: Building) => number,
	mix: ReadonlyArray<number>,
	employment: number,
	joining: boolean,
	rentShare = 1,
	taxRate = propertyRate(world),
): HouseholdBudget | null {
	let { prices } = world.data.config;
	let dwellings = 0;
	let size = 0;
	let rent = 0;
	let rentalValue = 0;
	let bills = 0;
	for (let building of world.buildings()) {
		let taken = count(building);
		if (taken === 0) continue;
		let capabilities = capabilitiesOf(building, world.content);
		dwellings += taken;
		size += taken * ((capabilities.housing ?? 0) / (capabilities.dwellings ?? 1));
		let listRent = (capabilities.dwellingArea ?? 0) * dwellingRentPerSquareMeter(world, building);
		rent += taken * listRent * rentShare;
		rentalValue += taken * listRent;
		bills += taken * dwellingBills(world, building);
	}
	if (dwellings === 0) return null;
	size /= dwellings;
	rent /= dwellings;
	bills /= dwellings;
	rentalValue /= dwellings;
	let propertyTax = rentalValue * taxRate;

	let workers = size * participation(mix);
	let wages = workers * employment * basicWage(world) * wageRates(world).average;
	let rate = levyRate(world.data, world.municipality, "income");
	let incomeTax = wages * rate;
	let pupils = size * students(mix);
	let need = size * healthcareNeed(mix);
	let { education, healthcare: care, population } = world.data.stats;
	let unschooled = unserved(education.capacity, education.students + (joining ? pupils : 0));
	let untreated = 1 - careAccess(care);
	let open = recreationCapacity(world);
	let served = population + (joining ? size : 0);
	let covered = served === 0 ? 0 : Math.min(1, open / served);

	let schooling = pupils * unschooled * prices.schoolShortfall;
	let healthcare = need * untreated * prices.healthcareShortfall;
	let recreation = size * covered * prices.recreationValue;
	let value = wages - rent - incomeTax - propertyTax - bills - schooling - healthcare + recreation;
	return {
		size,
		workers,
		dwellings,
		wages,
		rent,
		incomeTax,
		rentalValue,
		propertyTax,
		bills,
		schooling,
		healthcare,
		recreation,
		value,
	};
}

/** The share of `demand` that `capacity` leaves unserved. */
function unserved(capacity: number, demand: number): number {
	if (demand <= 0) return 0;
	return Math.max(0, 1 - capacity / demand);
}

/**
 * Residents the city's operating parks give open space to; a park on the bank of a clean river
 * counts up to twice.
 */
function recreationCapacity(world: World): number {
	let total = 0;
	for (let building of world.buildings()) {
		let recreation = capabilitiesOf(building, world.content).recreation ?? 0;
		if (recreation === 0) continue;
		let factor = parkRiverFactor(world, building);
		total += recreation * efficiency(building, world.content) * factor;
	}
	return total;
}

/**
 * A month of one dwelling's share of its building's electricity and water at the utility's
 * tariffs, when the households account is billed for it; a landlord's building bills its owner,
 * and the household pays that through its rent.
 */
function dwellingBills(world: World, building: Building): number {
	if (building.owner !== world.data.city.households) return 0;
	let capabilities = capabilitiesOf(building, world.content);
	let dwellings = capabilities.dwellings ?? 0;
	if (dwellings === 0) return 0;
	let { electricityTariff, waterTariff } = world.data.config.prices;
	let electricity = (capabilities.electricityDemand ?? 0) * (MONTH / HOUR) * electricityTariff;
	let water = (capabilities.waterDemand ?? 0) * (MONTH / DAY) * waterTariff;
	return (electricity + water) / dwellings;
}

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
