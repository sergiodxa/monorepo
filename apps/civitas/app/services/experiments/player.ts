/**
 * A scripted player that keeps up with the city's demand: it zones a new street block when a
 * market has no lot left, adds water and power before development stalls on them, and opens
 * schools and clinics as residents go unserved, relaying any full line in a larger design. It
 * spends only what leaves a year of upkeep.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";

import type { BuildingType, ZoneName } from "~/app/services/simulation/catalog";
import type { Command } from "~/app/services/simulation/commands";
import type { LotBlock } from "~/app/services/simulation/diagnostics";
import type { Simulation } from "~/app/services/simulation/engine";
import type { Point, Rect } from "~/app/services/simulation/geometry";
import type { StepRejection } from "~/app/services/simulation/opening";
import type { TaxKind, UtilityStats } from "~/app/services/simulation/types";
import type { WageRates } from "~/app/services/simulation/wages";

import { HOUR, MONTH } from "~/app/services/simulation/calendar";
import { capitalAccountOf } from "~/app/services/simulation/capital-fund";
import { ROAD, ZONE } from "~/app/services/simulation/catalog";
import { elevationAt } from "~/app/services/simulation/elevation";
import { parcelsOnOffer } from "~/app/services/simulation/land-sales";
import {
	buildBesideWater,
	buildRoad,
	buildWatersidePump,
	lotsBeside,
	starterLayout,
} from "~/app/services/simulation/layouts";
import {
	laysSewers,
	sanitationModelled,
	sewerageOf,
	unseweredStreets,
} from "~/app/services/simulation/sewerage";
import { constructionFigures, figuresOf } from "~/app/services/simulation/technology";
import { networkKind } from "~/app/services/simulation/utility-networks";
import { runningCost, wageRates } from "~/app/services/simulation/wages";
import { firmWaterShare } from "~/app/services/simulation/water-sources";

/** The street grid's spacing: a six-tile block and its street. */
const BLOCK_PITCH = 7;

/** Streets between avenues in a `good` street plan, counted along each axis from the main street. */
const AVENUE_EVERY = 7;

/**
 * Block rows south of the main street a `careless` city leaves empty before its jobs begin: the
 * opening grid's two, then two of open land that only the one avenue crosses.
 */
const CARELESS_GAP_ROWS = 4;

/** The grid line, counted east from the main street's start, the careless city's avenue runs down. */
const CARELESS_AVENUE_LINE = 2;

/** How each played city lays its streets and zones, as its options asked, read by every block it lays. */
const STREET_PLANS = new WeakMap<Simulation, WellRunOptions["streets"]>();

/** The share of a utility's supply the player keeps in use before adding a plant. */
const UTILITY_HEADROOM = 0.85;

/** Pupils or care units left unserved before the player opens another school or clinic. */
const UNSERVED_PUPILS = 60;
const UNSERVED_CARE = 120;

/** Residents or jobs of demand the player zones one more block for in a month. */
const DEMAND_PER_BLOCK = 100;

/** Most blocks the player zones for one market in a month. */
const MAX_BLOCKS_PER_MONTH = 6;

/** Most plants or water sources the player adds for one utility in a month. */
const MAX_SOURCES_PER_MONTH = 6;

/** The smallest water source's daily output, so a month's count covers the shortfall. */
const SMALLEST_WATER_SOURCE = 80;

/** The share of its capacity a well must still yield for the player to sink another. */
const MIN_WELL_YIELD = 0.5;

/** Months of the city's upkeep the player keeps in the treasury after paying for a building. */
const RESERVE_MONTHS = 12;

/** Which power a well-run player adds: grid contracts with the region, diesel, or solar. */
export type PowerChoice = "contract" | "diesel" | "solar";

/** Grid contracts, largest first: the player signs the largest its city may start. */
const GRID_CONTRACTS = ["gridContractLarge", "gridContractMedium", "gridContractSmall"];

/**
 * How the player handles money: a careful one raises the tax its city levies while its treasury
 * runs a deficit and lowers it once the surplus is comfortable; a spendthrift levies no taxes,
 * opens a school and a clinic whatever the need, and borrows to cover the gap.
 */
export type Finances = "careful" | "spendthrift";

/** The step a careful player moves its tax by in a month, and the most it levies. */
const TAX_STEP = 0.01;
const MAX_PLAYER_TAX = 0.3;

/** The share of income a careful player's surplus may reach before it lowers its tax. */
const COMFORTABLE_SURPLUS = 0.1;

/**
 * Months of running costs a careful player keeps in its treasury before it lowers its tax: more
 * than the reserve it holds back before building, so a lower tax never stops it building.
 */
const COMFORTABLE_MONTHS = 18;

/** A spendthrift's loan term: the longest the market lends for. */
const SPENDTHRIFT_LOAN_MONTHS = 360;

/** Hours in a month, to turn a month's kW into kWh. */
const HOURS_PER_MONTH = MONTH / HOUR;

/** How a well-run player plays. */
export interface WellRunOptions {
	/**
	 * How it handles money.
	 * @default "careful"
	 */
	finances?: Finances;
	/**
	 * The power it adds when power runs short; a contract or solar falls back to diesel where the
	 * city may not start one.
	 * @default "contract"
	 */
	power?: PowerChoice;
	/** Whether it opens schools and clinics, so a run can measure a city without them. */
	services?: boolean;
	/** Whether it adds water sources, so a run can measure a city that neglects its water. */
	water?: boolean;
	/**
	 * How it lays its streets and where it zones: `careless` zones homes north of the main street
	 * and jobs on a grid of their own a few blocks south, joined to the town by one avenue across
	 * the empty land between; `good` lays an avenue every seventh street and zones every kind
	 * nearest the centre, so jobs sit among homes. Unset, it lays two-lane streets and zones every
	 * kind nearest the centre.
	 */
	streets?: "careless" | "good";
	/**
	 * Whether it builds sewers where the game asks for them: from 4,000 residents in a game whose
	 * sewer requirement is not "nowhere", an outfall, sewers under the streets, then treatment.
	 * @default true
	 */
	sewers?: boolean;
	/**
	 * Whether it opens an institute from 5,000 residents and a university from 30,000, so a run
	 * can measure what higher education does to a city; off unless asked.
	 */
	higherEducation?: boolean;
}

/** The residents from which a player sewers its city, when the game asks for sewers at all. */
export const SEWER_FROM = 4_000;

/** The outfall the player builds first, and the treatment works it adds as sewage outgrows them. */
const OUTFALL = "sewageOutfall";
const TREATMENT_WORKS: readonly string[] = [
	"sewageLagoons",
	"treatmentPlantSmall",
	"treatmentPlant",
];

/** Share of its works' capacity a sewer network may fill before the player adds treatment. */
const TREATMENT_HEADROOM = 0.9;

/** The residents from which a player opening higher education builds each kind. */
const HIGHER_FROM: ReadonlyArray<{ type: string; residents: number }> = [
	{ type: "institute", residents: 5_000 },
	{ type: "university", residents: 30_000 },
];

/**
 * The density tier new blocks get by city size: low streets for a town, medium for a city,
 * high once it passes the larger mark, as a planner zones for the city it expects.
 */
const TIER_BY_RESIDENTS: ReadonlyArray<{ below: number; tier: string }> = [
	{ below: 3_000, tier: "low" },
	{ below: 20_000, tier: "medium" },
	{ below: 250_000, tier: "high" },
	{ below: Infinity, tier: "skyscraper" },
];

/** The tallest tier the player raises a block to; developers build towers only where they pay. */
const HIGHEST_RAISED_TIER = "skyscraper";

/** The market each zone's development report answers, and the zone a new block gets. */
const ZONE_FOR_MARKET: Readonly<Record<string, ZoneName>> = {
	housing: "residential",
	retail: "commercial",
	industry: "industrial",
};

/**
 * Plays one month for the city: reads the reports development, utilities and services left, and
 * makes at most one move of each kind it can afford. Each refusal comes back as a rejection.
 */
export function playMonth(sim: Simulation, options: WellRunOptions = {}): StepRejection[] {
	STREET_PLANS.set(sim, options.streets);
	let rejections: StepRejection[] = [];
	let stats = sim.world.data.stats;
	let reports = sim.world.diagnostics.development;
	let blocked = (reason: LotBlock) =>
		reports.some((report) => (report.survey?.blocked[reason] ?? 0) > 0 && report.demand > 0);

	if ((options.water ?? true) && (short(stats.water) || blocked("water"))) {
		let count = sourcesNeeded(stats.water, firmWater(sim), SMALLEST_WATER_SOURCE);
		for (let source = 0; source < count; source++) {
			if (!addWaterSource(sim, rejections)) break;
		}
	}
	let finances = options.finances ?? "careful";
	if (finances === "careful") balanceBudget(sim, rejections);
	else spendFreely(sim, rejections);
	let contract = cheaperContract(sim, options.power ?? "contract");
	if (contract !== null && affords(sim, contract)) placeWithStreets(sim, contract, rejections);
	if (short(stats.electricity) || blocked("electricity")) {
		let missing = stats.electricity.demand / UTILITY_HEADROOM - stats.electricity.supply;
		let plant = powerPlant(sim, options.power ?? "contract", missing);
		let output = figuresOf({ type: plant }, sim.world.content).capabilities.electricityProduction;
		let count = sourcesNeeded(stats.electricity, stats.electricity.supply, output ?? 1);
		for (let built = 0; built < count; built++) {
			if (!affords(sim, plant)) {
				rejections.push({ step: plant, code: "reserve", message: `No reserve for a ${plant}` });
				break;
			}
			if (!placeWithStreets(sim, plant, rejections)) break;
		}
	}
	relayFullLines(sim, rejections);
	let education = stats.education;
	let services = options.services ?? true;
	if (services && education.unmet.unreached + education.unmet.full > UNSERVED_PUPILS) {
		if (staffed(sim, "school") && affords(sim, "school")) place(sim, "school", rejections);
	}
	if (options.higherEducation === true) openHigherEducation(sim, rejections);
	let primary = stats.healthcare.byKind?.primary;
	if (services && primary !== undefined && primary.unreached + primary.full > UNSERVED_CARE) {
		if (staffed(sim, "clinic") && affords(sim, "clinic")) place(sim, "clinic", rejections);
	}
	if (options.sewers ?? true) sewerCity(sim, rejections);
	if (options.streets === "careless") {
		layCarelessAvenue(sim, rejections);
		cutSideLinks(sim, rejections);
	}
	for (let report of reports) {
		let zone = ZONE_FOR_MARKET[report.market];
		if (zone === undefined || report.zone !== zone) continue;
		let survey = report.survey;
		if (survey === null || report.demand <= 0 || survey.open > 0) continue;
		let waiting = Object.keys(survey.blocked).filter(
			(reason) => reason !== "no-road" && reason !== "site",
		);
		if (waiting.length > 0) continue;
		let blocks = Math.min(MAX_BLOCKS_PER_MONTH, Math.ceil(report.demand / DEMAND_PER_BLOCK));
		for (let block = 0; block < blocks; block++) zoneMore(sim, zone, rejections);
	}
	return rejections;
}

/**
 * Sewers the city once it passes `from` residents in a game that asks for sewers: an outfall
 * beside water first, then sewers under every street, or the neighbourhoods developers wait on
 * when the whole city costs more than the reserve allows, then the treatment its sewage needs.
 */
export function sewerCity(sim: Simulation, rejections: StepRejection[], from = SEWER_FROM): void {
	let world = sim.world;
	if (!sanitationModelled(world) || world.data.config.settings.sewerRequirement === "nowhere") {
		return;
	}
	if (world.data.stats.population < from) return;
	let account = world.data.governments[world.data.player.government]?.account ?? "";
	if (!laysSewers(world, account)) {
		if (!affords(sim, OUTFALL)) return;
		let built = buildBesideWater(sim, OUTFALL);
		if (isFailure(built)) rejections.push(refusal(OUTFALL, built.error));
		return;
	}
	sewerStreets(sim, rejections);
	addTreatment(sim, rejections);
}

/** Lays sewers under the whole city's unsewered streets, or else under each waiting neighbourhood. */
function sewerStreets(sim: Simulation, rejections: StepRejection[]): void {
	if (unseweredStreets(sim.world).size === 0) return;
	let waiting = sim.world.diagnostics.development.flatMap((report) =>
		report.sewer === undefined ? [] : Object.keys(report.sewer.waiting),
	);
	for (let neighbourhood of [undefined, ...new Set(waiting)]) {
		if (neighbourhood === "") continue;
		let command: Command = { type: "sewer-neighbourhood", actor: sim.player, neighbourhood };
		let preview = sim.preview(command);
		if (isFailure(preview) || !affordsCost(sim, preview.data.cost)) continue;
		let laid = sim.execute(command);
		if (isFailure(laid)) rejections.push(refusal("sewers", laid.error));
		if (neighbourhood === undefined) return;
	}
}

/** Adds the smallest treatment works that covers the largest network's untreated sewage. */
function addTreatment(sim: Simulation, rejections: StepRejection[]): void {
	let network = sewerageOf(sim.world).networks[0];
	if (network === undefined || network.collected <= network.capacity * TREATMENT_HEADROOM) return;
	let types = TREATMENT_WORKS.flatMap((id) => {
		let type = sim.world.content.buildings[id];
		return type === undefined ? [] : [type];
	});
	let works = worksCovering(types, network.collected / TREATMENT_HEADROOM - network.capacity);
	if (works === null) return;
	if (!affords(sim, works.id)) {
		rejections.push({ step: works.id, code: "reserve", message: `No reserve for ${works.id}` });
		return;
	}
	placeWithStreets(sim, works.id, rejections);
}

/**
 * The smallest of `works` that treats `need` m³ a day, or the largest when none does, so a city
 * adds lagoons while its sewage is small and a plant once it outgrows them; null with none.
 */
export function worksCovering(works: BuildingType[], need: number): BuildingType | null {
	let byCapacity = [...works].sort(
		(a, b) => (a.capabilities.wastewaterTreatment ?? 0) - (b.capabilities.wastewaterTreatment ?? 0),
	);
	let covering = byCapacity.find((type) => (type.capabilities.wastewaterTreatment ?? 0) >= need);
	return covering ?? byCapacity.at(-1) ?? null;
}

/** The player's treasury and the ledger of its last closed month. */
function treasury(sim: Simulation): { account: string; month: Record<string, number> } {
	let world = sim.world;
	let account = world.data.governments[world.data.player.government]?.account ?? "";
	return { account, month: world.data.ledger.previous[account] ?? {} };
}

/** Last month's income and spending through the treasury, in centavos. */
function monthTotals(month: Record<string, number>): { income: number; spending: number } {
	let income = 0;
	let spending = 0;
	for (let amount of Object.values(month)) {
		if (amount > 0) income += amount;
		else spending -= amount;
	}
	return { income, spending };
}

/**
 * Moves the city's own tax one step toward covering the treasury's running costs: income tax
 * where the city levies it, otherwise business tax. It raises the tax while the treasury holds
 * less than a month's costs, since payments stop at an empty treasury and hide what goes unpaid,
 * and lowers it once the treasury holds several months and the surplus is comfortable.
 */
function balanceBudget(sim: Simulation, rejections: StepRejection[]) {
	let tax = ownTax(sim);
	if (tax === null) return;
	let { account, month } = treasury(sim);
	let { income, spending } = monthTotals(month);
	if (income === 0 && spending === 0) return;
	let costs = Math.max(spending, monthlyUpkeep(sim, account) * 100);
	let balance = sim.world.balance(account);
	let rate = taxRate(sim, tax);
	let next = rate;
	if (balance < costs) next = Math.min(MAX_PLAYER_TAX, rate + TAX_STEP);
	else if (balance > costs * COMFORTABLE_MONTHS && income - spending > income * COMFORTABLE_SURPLUS)
		next = Math.max(0, rate - TAX_STEP);
	if (next !== rate) setTax(sim, tax, next, rejections);
}

/**
 * Levies no tax of its own, opens a school and a clinic every month it can pay for them from its
 * fund and treasury, and borrows a year of last month's deficit whenever its treasury runs dry.
 */
function spendFreely(sim: Simulation, rejections: StepRejection[]) {
	let world = sim.world;
	for (let tax of levied(sim)) if (taxRate(sim, tax) > 0) setTax(sim, tax, 0, rejections);
	for (let service of ["school", "clinic"]) {
		if (canPay(sim, service)) place(sim, service, rejections);
	}
	let { account, month } = treasury(sim);
	let { income, spending } = monthTotals(month);
	if (world.balance(account) > 0 || spending <= income) return;
	borrow(sim, ((spending - income) * 12) / 100, rejections);
}

/** Borrows `amount` currency units over the longest term the market lends for. */
function borrow(sim: Simulation, amount: number, rejections: StepRejection[]) {
	let loan = sim.execute({
		type: "borrow",
		actor: sim.player,
		amount,
		termMonths: SPENDTHRIFT_LOAN_MONTHS,
	});
	if (isFailure(loan)) rejections.push(refusal("borrow", loan.error));
}

/** The taxes the player's government levies itself. */
function levied(sim: Simulation): TaxKind[] {
	return sim.world.data.governments[sim.world.data.player.government]?.levies ?? [];
}

/** The tax a careful player adjusts: income tax where its city levies it, else business tax. */
function ownTax(sim: Simulation): TaxKind | null {
	let taxes = levied(sim);
	if (taxes.includes("income")) return "income";
	return taxes.includes("business") ? "business" : null;
}

/** The player's rate for `tax`. */
function taxRate(sim: Simulation, tax: TaxKind): number {
	return sim.world.data.governments[sim.world.data.player.government]?.taxRates[tax] ?? 0;
}

/** Sets the player's rate for `tax`. */
function setTax(sim: Simulation, tax: TaxKind, rate: number, rejections: StepRejection[]) {
	let set = sim.execute({ type: "set-tax-rate", actor: sim.player, tax, rate });
	if (isFailure(set)) rejections.push(refusal(`${tax} tax`, set.error));
}

/**
 * The grid contract worth signing now: the one the city may start, when it holds none yet and
 * what last month's diesel cost a kWh over the contract's price, on the kWh it would deliver,
 * exceeds the contract's upkeep. Null when diesel is cheaper or a contract already serves it.
 */
function cheaperContract(sim: Simulation, choice: PowerChoice): string | null {
	if (choice !== "contract") return null;
	let world = sim.world;
	let { account, month } = treasury(sim);
	let signed = [...world.buildings()].some(
		(building) => building.owner === account && building.type.startsWith("gridContract"),
	);
	if (signed) return null;
	let contract = powerPlant(sim, choice, world.data.stats.electricity.demand / UTILITY_HEADROOM);
	let type = world.content.buildings[contract];
	if (type === undefined || contract === "generator") return null;
	let produced = world.data.stats.electricity.produced * HOURS_PER_MONTH;
	let fuel = -(month["generation-fuel"] ?? 0) / 100;
	if (produced <= 0 || fuel <= 0) return null;
	let delivered = Math.min(
		world.data.stats.electricity.demand,
		type.capabilities.electricityProduction ?? 0,
	);
	return contractPays(fuel / produced, delivered * HOURS_PER_MONTH, type) ? contract : null;
}

/**
 * Whether a contract of `type` costs less than diesel at `dieselPerKWh` for `kWh` a month: its
 * saving on each kWh, over all of them, exceeds its monthly upkeep.
 */
export function contractPays(dieselPerKWh: number, kWh: number, type: BuildingType): boolean {
	let price = type.capabilities.electricityPrice ?? Infinity;
	return (dieselPerKWh - price) * kWh > type.monthlyUpkeep;
}

/**
 * The power source the player adds for `choice` to cover `need` kW: the smallest grid contract
 * the city's size and technology allow that covers it, else the largest it may sign, so a town a
 * few megawatts short never takes on a gigawatt's upkeep; solar where it is known, else diesel.
 */
function powerPlant(sim: Simulation, choice: PowerChoice, need: number): string {
	let world = sim.world;
	if (choice === "solar") return available(sim, "solar") ? "solar" : "generator";
	if (choice === "diesel") return "generator";
	let open = GRID_CONTRACTS.filter((id) => {
		let type = world.content.buildings[id];
		if (type === undefined) return false;
		if (world.data.stats.population < (type.minimumPopulation ?? 0)) return false;
		return constructionFigures(type, world.data.config.settings, world.data.time) !== null;
	});
	let types = open.flatMap((id) => world.content.buildings[id] ?? []);
	return contractCovering(types, need)?.id ?? "generator";
}

/**
 * Of `contracts`, ordered largest first, the smallest whose output covers `need` kW, else the
 * largest; null when there are none.
 */
export function contractCovering(contracts: BuildingType[], need: number): BuildingType | null {
	let covering = contracts.filter((type) => (type.capabilities.electricityProduction ?? 0) >= need);
	return covering.at(-1) ?? contracts[0] ?? null;
}

/**
 * How many sources of `output` the player adds this month: enough to bring `supply` back to the
 * headroom it keeps over demand, at least one, at most `MAX_SOURCES_PER_MONTH`.
 */
function sourcesNeeded(utility: UtilityStats, supply: number, output: number): number {
	let missing = utility.demand / UTILITY_HEADROOM - supply;
	return Math.min(MAX_SOURCES_PER_MONTH, Math.max(1, Math.ceil(missing / output)));
}

/** The water the city can count on through a dry month: imports and each source's firm share. */
function firmWater(sim: Simulation): number {
	let world = sim.world;
	let share = firmWaterShare(world);
	let supply = world.data.config.connections.waterImport;
	for (let building of world.buildings()) {
		if (building.status !== "operating") continue;
		supply +=
			(figuresOf(building, world.content).capabilities.waterProduction ?? 0) * share(building);
	}
	return supply;
}

/**
 * Adds one water source: a river pump while the river's dry-month allowance has room, then a
 * pump on the coast, then a well while the aquifer still yields. Whether it built one.
 */
export function addWaterSource(sim: Simulation, rejections: StepRejection[]): boolean {
	let world = sim.world;
	let share = firmWaterShare(world);
	let pumps = world.buildings().filter((building) => building.type === "waterPump");
	let riverFull = pumps.some((pump) => share(pump) < 1);
	if (!riverFull && affords(sim, "waterPump") && !isFailure(buildWatersidePump(sim))) return true;
	if (affords(sim, "waterPump") && !isFailure(buildWatersidePump(sim, { coast: true }))) {
		return true;
	}
	let well = world.buildings().find((building) => building.type === "well");
	if (well !== undefined && share(well) < MIN_WELL_YIELD) {
		rejections.push({
			step: "well",
			code: "aquifer-low",
			message: "The aquifer yields too little",
		});
		return false;
	}
	if (!affords(sim, "well")) return false;
	return placeWithStreets(sim, "well", rejections);
}

/**
 * Whether a utility needs another plant: some demand already goes unmet, or what is drawn has
 * reached the share of supply the player keeps in use.
 */
function short(utility: UtilityStats): boolean {
	return utility.satisfaction < 1 || utility.demand > utility.supply * UTILITY_HEADROOM;
}

/** Opens the first institute and university the city is large enough for and can afford. */
function openHigherEducation(sim: Simulation, rejections: StepRejection[]) {
	let residents = sim.world.data.stats.population;
	for (let { type, residents: from } of HIGHER_FROM) {
		if (residents < from) continue;
		if (sim.world.buildings().some((building) => building.type === type)) continue;
		if (affords(sim, type)) place(sim, type, rejections);
	}
}

/**
 * Relays every segment the last solve found full in the next larger design of its network, so
 * plants the player added reach the city instead of queuing behind one main.
 */
function relayFullLines(sim: Simulation, rejections: StepRejection[]) {
	for (let report of sim.world.diagnostics.utilities) {
		let kind = networkKind(report.utility);
		for (let component of report.components) {
			for (let id of component.full) {
				let segment = sim.world.data.utilities[report.utility].segments[id];
				let current = kind.designs.find((design) => design.id === segment?.design);
				let next = kind.designs.find((design) => design.capacity > (current?.capacity ?? 0));
				if (segment === undefined || next === undefined) continue;
				let command: Command = {
					type: "upgrade-line",
					actor: sim.player,
					network: report.utility,
					segment: id,
					design: next.id,
				};
				let relaid = sim.execute(command);
				if (isFailure(relaid)) rejections.push(refusal(`relay ${id}`, relaid.error));
			}
		}
	}
}

/** Advances `sim` by `months`, playing each month as a well-run player. */
export function playMonths(
	sim: Simulation,
	months: number,
	options: WellRunOptions = {},
): StepRejection[] {
	let rejections: StepRejection[] = [];
	for (let month = 0; month < months; month++) {
		sim.advanceTo(sim.world.data.time + MONTH);
		rejections.push(...playMonth(sim, options));
	}
	return rejections;
}

/**
 * Whether the player can pay for `type`, its capital fund first, and still keep a year of upkeep
 * in its treasury, which alone pays running costs.
 */
function affords(sim: Simulation, type: string): boolean {
	let world = sim.world;
	let account = world.data.governments[world.data.player.government]?.account;
	if (account === undefined) return false;
	let cost = figuresOf({ type }, world.content);
	let rates = wageRates(world);
	let reserve =
		(monthlyUpkeep(sim, account, rates) + runningCostOf(sim, type, rates)) * RESERVE_MONTHS;
	let price = cost.constructionCost * 100;
	let fromFund = Math.min(world.balance(capitalAccountOf(account)), price);
	return world.balance(account) - (price - fromFund) >= reserve * 100;
}

/**
 * Whether the player can pay `cost` centavos of work, its capital fund first, and still keep a
 * year of its running costs in the treasury.
 */
function affordsCost(sim: Simulation, cost: number): boolean {
	let world = sim.world;
	let account = world.data.governments[world.data.player.government]?.account;
	if (account === undefined) return false;
	let reserve = monthlyUpkeep(sim, account) * RESERVE_MONTHS * 100;
	let fromFund = Math.min(world.balance(capitalAccountOf(account)), cost);
	return world.balance(account) - (cost - fromFund) >= reserve;
}

/** Whether the player's treasury and capital fund together cover `type`'s construction. */
function canPay(sim: Simulation, type: string): boolean {
	let world = sim.world;
	let account = world.data.governments[world.data.player.government]?.account ?? "";
	let cost = figuresOf({ type }, world.content).constructionCost * 100;
	return world.balance(account) + world.balance(capitalAccountOf(account)) >= cost;
}

/** What `account`'s buildings cost to run a month, staff included, in currency units. */
function monthlyUpkeep(sim: Simulation, account: string, rates = wageRates(sim.world)): number {
	let upkeep = 0;
	for (let building of sim.world.buildings()) {
		if (building.owner === account) upkeep += runningCostOf(sim, building.type, rates);
	}
	return upkeep;
}

/**
 * A month of running a building of `type`, staff at this month's pay included; a type the city
 * can no longer build counts its listed upkeep.
 */
function runningCostOf(sim: Simulation, type: string, rates: WageRates): number {
	let cost = runningCost(sim.world, type, rates);
	if (cost === null) return figuresOf({ type }, sim.world.content).monthlyUpkeep;
	return cost.upkeep + cost.wages;
}

/**
 * Whether the city's `type` buildings give at least half the service their figures promise, so
 * a service short of qualified staff gets them before the player opens another to share them.
 */
function staffed(sim: Simulation, type: "school" | "clinic"): boolean {
	let world = sim.world;
	let nominal = 0;
	for (let building of world.buildings()) {
		if (building.type !== type) continue;
		let capabilities = figuresOf(building, world.content).capabilities;
		nominal += type === "school" ? (capabilities.education ?? 0) : (capabilities.primaryCare ?? 0);
	}
	let capacity =
		type === "school"
			? world.data.stats.education.capacity
			: (world.data.stats.healthcare.byKind?.primary.treated ?? 0);
	return nominal === 0 || capacity >= nominal / 2;
}

/** Whether the player could place `type` anywhere: its technology is known and it is in the pack. */
function available(sim: Simulation, type: string): boolean {
	return findLot(sim, type) !== null;
}

/** Places `type` on the free lot beside a street nearest the city's centre. */
export function place(sim: Simulation, type: string, rejections: StepRejection[]) {
	let lot = findLot(sim, type);
	if (lot === null) {
		rejections.push({ step: type, code: "no-lot", message: `No lot fits a ${type}` });
		return;
	}
	let placed = sim.execute(placement(sim, type, lot));
	if (isFailure(placed)) rejections.push(refusal(type, placed.error));
}

/**
 * Places `type` beside a street, first laying the streets of an empty block for it when no
 * street has a lot left, so plants keep finding room as the city fills. Whether it placed one.
 */
export function placeWithStreets(
	sim: Simulation,
	type: string,
	rejections: StepRejection[],
): boolean {
	let lot = findLot(sim, type);
	if (lot === null && layEmptyBlock(sim, blocksFor(sim, type))) lot = findLot(sim, type);
	if (lot === null) {
		rejections.push({ step: type, code: "no-lot", message: `No lot fits a ${type}` });
		return false;
	}
	let placed = sim.execute(placement(sim, type, lot));
	if (isFailure(placed)) rejections.push(refusal(type, placed.error));
	return !isFailure(placed);
}

/** How many blocks a side the empty area for `type` spans, so its footprint fits inside. */
function blocksFor(sim: Simulation, type: string): number {
	let figures = sim.world.content.buildings[type];
	let side = Math.max(figures?.width ?? 1, figures?.height ?? 1);
	return Math.max(1, Math.ceil((side + 1) / BLOCK_PITCH));
}

/**
 * Lays the streets around the empty area of `span` blocks a side nearest the city's origin,
 * leaving it unzoned and unstreeted inside for public buildings; whether it found one.
 */
function layEmptyBlock(sim: Simulation, span = 1): boolean {
	let size = span * BLOCK_PITCH;
	for (let { left, top } of blockCells(sim)) {
		if (inCarelessGap(sim, top) || inCarelessGap(sim, top + size - BLOCK_PITCH)) continue;
		let area = { x: left + 1, y: top + 1, width: size - 1, height: size - 1 };
		if (!sim.world.layers.zoning.inBounds(area) || zonedAlready(sim, area)) continue;
		if (occupied(sim, area) || paved(sim, area)) continue;
		if (span === 1 && streeted(sim, left, top)) continue;
		if (!joinsStreets(sim, left, top, size)) continue;
		layBlockStreets(sim, left, top, size);
		return true;
	}
	return false;
}

/**
 * Whether the block of `size` tiles a side at `left`, `top` joins the city's streets: a corner
 * already on a street, and every corner within a road's climb of it, so the block's streets can
 * never stand apart from the town, as on low ground below a bluff.
 */
function joinsStreets(sim: Simulation, left: number, top: number, size = BLOCK_PITCH): boolean {
	let { transport } = sim.world.layers;
	let corners = blockStreets(left, top, size).map(([from]) => from);
	corners.push({ x: left + size, y: top + size });
	if (!corners.every((corner) => transport.inBounds(corner))) return false;
	let joined = corners.find((corner) => transport.get(corner) !== ROAD.none);
	if (joined === undefined) return false;
	let climb = sim.world.data.config.roadMaxClimb;
	let base = elevationAt(sim.world, joined);
	return corners.every((corner) => Math.abs(elevationAt(sim.world, corner) - base) <= climb);
}

/** Whether any tile of `area` carries a road. */
function paved(sim: Simulation, area: Rect): boolean {
	let { transport } = sim.world.layers;
	for (let y = area.y; y < area.y + area.height; y++) {
		for (let x = area.x; x < area.x + area.width; x++) {
			if (transport.get({ x, y }) !== ROAD.none) return true;
		}
	}
	return false;
}

/** Whether a building stands on any tile of `area`. */
function occupied(sim: Simulation, area: Rect): boolean {
	for (let y = area.y; y < area.y + area.height; y++) {
		for (let x = area.x; x < area.x + area.width; x++) {
			if (sim.world.buildingAt({ x, y }) !== undefined) return true;
		}
	}
	return false;
}

/** Whether the block cell at `left`, `top` already has all four corners on a street. */
function streeted(sim: Simulation, left: number, top: number): boolean {
	let { transport } = sim.world.layers;
	let corners = [
		{ x: left, y: top },
		{ x: left + BLOCK_PITCH, y: top },
		{ x: left, y: top + BLOCK_PITCH },
		{ x: left + BLOCK_PITCH, y: top + BLOCK_PITCH },
	];
	return corners.every(
		(corner) => transport.inBounds(corner) && transport.get(corner) !== ROAD.none,
	);
}

/**
 * Lays the four streets around the block at `left`, `top`, each an avenue in a `good` plan when it
 * runs along every seventh line of the grid, as the opening grid's avenues do.
 */
function layBlockStreets(sim: Simulation, left: number, top: number, size = BLOCK_PITCH): void {
	let origin = starterLayout(sim).origin;
	let good = STREET_PLANS.get(sim) === "good";
	let avenue = (offset: number) => {
		let line = offset / BLOCK_PITCH;
		return good && line !== 0 && Number.isInteger(line) && line % AVENUE_EVERY === 0;
	};
	for (let [from, to] of blockStreets(left, top, size)) {
		let line = from.y === to.y ? avenue(from.y - origin.y) : avenue(from.x - origin.x - 1);
		buildRoad(sim, from, to, line ? "avenue-4" : undefined);
	}
}

/**
 * Lays the one avenue a `careless` city's jobs hang from: down from the opening grid's southern
 * edge, across the empty rows, to where the jobs' own grid begins.
 */
function layCarelessAvenue(sim: Simulation, rejections: StepRejection[]): void {
	let origin = starterLayout(sim).origin;
	let x = origin.x + 1 + CARELESS_AVENUE_LINE * BLOCK_PITCH;
	let from = { x, y: origin.y + 2 * BLOCK_PITCH };
	let to = { x, y: origin.y + CARELESS_GAP_ROWS * BLOCK_PITCH };
	if (sim.world.layers.transport.get(to) !== ROAD.none) return;
	let laid = buildRoad(sim, from, to, "avenue-4");
	if (isFailure(laid)) rejections.push(refusal("careless avenue", laid.error));
}

/** Side links a `careless` player cuts in one month, at most; any left over go the next. */
const SIDE_LINK_CUTS = 8;

/**
 * Keeps a `careless` city's avenue the only road between its homes and its jobs. A street laid
 * later, such as one reaching a new pump, can join the jobs' grid to a road that crosses the
 * empty rows; the player demolishes that street's tile where it leaves the jobs' grid.
 */
export function cutSideLinks(sim: Simulation, rejections: StepRejection[]): void {
	for (let cut = 0; cut < SIDE_LINK_CUTS; cut++) {
		let link = sideLink(sim);
		if (link === null) return;
		let demolished = sim.execute({ type: "demolish", actor: sim.player, ...link });
		if (isFailure(demolished)) {
			rejections.push(refusal("side link", demolished.error));
			return;
		}
	}
}

/**
 * The tile to cut on a road from the main street to the foot of the careless avenue that keeps
 * off the avenue's stretch across the empty rows: the first, walking back from the avenue, with
 * no zoned land beside it, which is where that road leaves the jobs' grid. Null when no road does.
 */
function sideLink(sim: Simulation): Point | null {
	let origin = starterLayout(sim).origin;
	let { transport, zoning } = sim.world.layers;
	let avenue = origin.x + 1 + CARELESS_AVENUE_LINE * BLOCK_PITCH;
	let gapTop = origin.y + 2 * BLOCK_PITCH + 1;
	let gapBottom = origin.y + CARELESS_GAP_ROWS * BLOCK_PITCH - 1;
	let width = transport.width;
	let key = (tile: Point) => tile.y * width + tile.x;
	let start = { x: origin.x + 1, y: origin.y };
	let target = key({ x: avenue, y: gapBottom + 1 });
	let previous = new Map<number, Point | null>([[key(start), null]]);
	let queue = [start];
	let found: Point | null = null;
	for (let index = 0; index < queue.length && found === null; index++) {
		let tile = queue[index] as Point;
		for (let [dx, dy] of NEIGHBOURS) {
			let next = { x: tile.x + dx, y: tile.y + dy };
			if (previous.has(key(next)) || !transport.inBounds(next)) continue;
			if (transport.get(next) === ROAD.none) continue;
			if (next.x === avenue && next.y >= gapTop && next.y <= gapBottom) continue;
			previous.set(key(next), tile);
			if (key(next) === target) found = next;
			queue.push(next);
		}
	}
	let besideZoned = (tile: Point) =>
		AROUND.some(([dx, dy]) => {
			let near = { x: tile.x + dx, y: tile.y + dy };
			return zoning.inBounds(near) && zoning.get(near) !== 0;
		});
	for (let tile = found; tile !== null; tile = previous.get(key(tile)) ?? null) {
		if (key(tile) !== target && !besideZoned(tile)) return tile;
	}
	return null;
}

/** The four tiles a road continues to. */
const NEIGHBOURS = [
	[1, 0],
	[-1, 0],
	[0, 1],
	[0, -1],
] as const;

/** The eight tiles around a tile. */
const AROUND = [
	[-1, -1],
	[0, -1],
	[1, -1],
	[-1, 0],
	[1, 0],
	[-1, 1],
	[0, 1],
	[1, 1],
] as const;

/**
 * The columns of roads crossing a `careless` city's empty rows other than its one avenue, such as
 * the opening's road to its water pump, which the jobs' grid keeps clear of so that avenue stays
 * the only way between homes and jobs.
 */
function gapCrossings(sim: Simulation): number[] {
	let origin = starterLayout(sim).origin;
	let avenue = origin.x + 1 + CARELESS_AVENUE_LINE * BLOCK_PITCH;
	let y = origin.y + 3 * BLOCK_PITCH;
	let { transport } = sim.world.layers;
	let columns: number[] = [];
	for (let x = 0; x < transport.width; x++) {
		if (x !== avenue && transport.get({ x, y }) !== ROAD.none) columns.push(x);
	}
	return columns;
}

/** Whether a block whose top edge is `top` lies in the rows a `careless` city keeps empty. */
function inCarelessGap(sim: Simulation, top: number): boolean {
	if (STREET_PLANS.get(sim) !== "careless") return false;
	let y0 = starterLayout(sim).origin.y;
	return top >= y0 && top < y0 + CARELESS_GAP_ROWS * BLOCK_PITCH;
}

/**
 * The cells `zone` may take, nearest the centre first; a `careless` plan puts homes' cells north
 * of the main street first and jobs' south of it, falling back to the other side once one fills.
 */
function cellsFor(sim: Simulation, zone: ZoneName): Array<{ left: number; top: number }> {
	let cells = blockCells(sim);
	if (STREET_PLANS.get(sim) !== "careless") return cells;
	let homes = zone === "residential" || zone === "mixed";
	let y0 = starterLayout(sim).origin.y;
	let crossings = gapCrossings(sim);
	let open = cells.filter(
		({ left, top }) =>
			!inCarelessGap(sim, top) &&
			(top < y0 || !crossings.some((x) => x >= left && x <= left + BLOCK_PITCH)),
	);
	let own = open.filter(({ top }) => top < y0 === homes);
	return [...own, ...open.filter(({ top }) => top < y0 !== homes)];
}

/** The four streets around the square of `size` tiles whose corner is `left`, `top`. */
function blockStreets(left: number, top: number, size = BLOCK_PITCH): Array<[Point, Point]> {
	let right = left + size;
	let bottom = top + size;
	return [
		[
			{ x: left, y: top },
			{ x: right, y: top },
		],
		[
			{ x: left, y: bottom },
			{ x: right, y: bottom },
		],
		[
			{ x: left, y: top },
			{ x: left, y: bottom },
		],
		[
			{ x: right, y: top },
			{ x: right, y: bottom },
		],
	];
}

/**
 * The lot beside a street, nearest the city's origin, that the construction rules accept for
 * `type`, preferring land no zone claims so public buildings leave developers' lots alone.
 */
function findLot(sim: Simulation, type: string): Point | null {
	let figures = sim.world.content.buildings[type];
	if (figures === undefined) return null;
	let { transport } = sim.world.layers;
	let origin = starterLayout(sim).origin;
	let roads: Point[] = [];
	for (let y = 0; y < transport.height; y++) {
		for (let x = 0; x < transport.width; x++) {
			if (transport.get({ x, y }) !== ROAD.none) roads.push({ x, y });
		}
	}
	roads.sort(
		(a, b) =>
			Math.abs(a.x - origin.x) +
			Math.abs(a.y - origin.y) -
			(Math.abs(b.x - origin.x) + Math.abs(b.y - origin.y)),
	);
	let zoned: Point | null = null;
	for (let road of roads) {
		for (let lot of lotsBeside(road, figures.width, figures.height)) {
			if (isFailure(sim.preview(placement(sim, type, lot)))) continue;
			let area = { ...lot, width: figures.width, height: figures.height };
			if (!zonedAlready(sim, area)) return lot;
			zoned ??= lot;
		}
		if (zoned !== null) return zoned;
	}
	return zoned;
}

/** The command that places `type` with its corner at `lot`. */
function placement(sim: Simulation, type: string, lot: Point): Command {
	return { type: "place-building", actor: sim.player, building: type, ...lot };
}

/**
 * Gives `zone` room for one more block: a new block at the tier the city's size calls for, or,
 * when no land is left to zone, the nearest block of that zone raised one tier. Whether it did.
 */
export function zoneMore(sim: Simulation, zone: ZoneName, rejections: StepRejection[]): boolean {
	if (zoneBlock(sim, zone, rejections)) return true;
	if (buyNearestParcel(sim, rejections) && zoneBlock(sim, zone, rejections)) return true;
	return raiseBlock(sim, zone, rejections);
}

/** The share of a parcel's ground that must be land before the player buys it to build on. */
const MIN_LAND_SHARE = 0.5;

/**
 * Buys the parcel on offer nearest the starter town that the capital fund covers, or that the
 * treasury tops up with its reserve kept, so a city out of room inside its limits spreads outward
 * as a city on an open map does; whether it bought one. A parcel mostly under water is passed over.
 */
function buyNearestParcel(sim: Simulation, rejections: StepRejection[]): boolean {
	let world = sim.world;
	let government = world.data.governments[world.data.player.government];
	if (government === undefined) return false;
	let tile = world.data.config.tileSizeMeters ** 2;
	let offers = parcelsOnOffer(world, government).filter(
		(parcel) => parcel.area >= parcel.tiles.length * tile * MIN_LAND_SHARE,
	);
	if (offers.length === 0) return false;
	let origin = starterLayout(sim).origin;
	let distance = ({ bounds }: { bounds: Rect }) =>
		Math.hypot(bounds.x + bounds.width / 2 - origin.x, bounds.y + bounds.height / 2 - origin.y);
	offers.sort((a, b) => distance(a) - distance(b));
	let reserve = monthlyUpkeep(sim, government.account) * RESERVE_MONTHS * 100;
	let fund = world.balance(capitalAccountOf(government.account));
	for (let parcel of offers) {
		let fromTreasury = Math.max(0, parcel.price - fund);
		if (fromTreasury > 0 && world.balance(government.account) - fromTreasury < reserve) continue;
		let bought = sim.execute({ type: "buy-land", actor: sim.player, parcel: parcel.id });
		if (!isFailure(bought)) return true;
		rejections.push(refusal(`buy ${parcel.id}`, bought.error));
	}
	rejections.push({
		step: "buy-land",
		code: "reserve",
		message: "No parcel on offer leaves the treasury its reserve",
	});
	return false;
}

/** The density tier a new block gets for the city's residents today. */
function tierForCity(sim: Simulation): string {
	let residents = sim.world.data.stats.population;
	return TIER_BY_RESIDENTS.find((step) => residents < step.below)?.tier ?? "low";
}

/** The block cells around the starter town, nearest first, as zoning and raising both walk them. */
function blockCells(sim: Simulation): Array<{ left: number; top: number }> {
	let origin = starterLayout(sim).origin;
	let x0 = origin.x + 1;
	let y0 = origin.y;
	let { width, height } = sim.world.data.config;
	let cells: Array<{ column: number; row: number }> = [];
	let columns = Math.floor((width - x0) / BLOCK_PITCH);
	let rows = Math.floor(height / BLOCK_PITCH);
	for (let column = -Math.floor(x0 / BLOCK_PITCH); column < columns; column++) {
		for (let row = -rows; row < rows; row++) cells.push({ column, row });
	}
	cells.sort(
		(a, b) =>
			Math.abs(a.column) + Math.abs(a.row + 0.5) - (Math.abs(b.column) + Math.abs(b.row + 0.5)),
	);
	return cells.map(({ column, row }) => ({
		left: x0 + column * BLOCK_PITCH,
		top: y0 + row * BLOCK_PITCH,
	}));
}

/**
 * Raises the nearest block zoned `zone` below the highest raised tier by one tier, so a city
 * out of land grows upward; whether a block was raised.
 */
function raiseBlock(sim: Simulation, zone: ZoneName, rejections: StepRejection[]): boolean {
	let densities = sim.world.content.densities;
	let ceiling = densities.findIndex((tier) => tier.id === HIGHEST_RAISED_TIER);
	let code = ZONE[zone];
	for (let { left, top } of blockCells(sim)) {
		let area = { x: left + 1, y: top + 1, width: BLOCK_PITCH - 1, height: BLOCK_PITCH - 1 };
		if (!sim.world.layers.zoning.inBounds(area)) continue;
		let centre = { x: area.x + 2, y: area.y + 2 };
		if (sim.world.layers.zoning.get(centre) !== code) continue;
		let tier = sim.world.layers.density.get(centre);
		let next = densities[tier + 1];
		if (tier >= ceiling || next === undefined) continue;
		let command: Command = { type: "set-density", actor: sim.player, area, density: next.id };
		let raised = sim.execute(command);
		if (isFailure(raised)) {
			rejections.push(refusal(`raise ${zone}`, raised.error));
			continue;
		}
		return true;
	}
	return false;
}

/**
 * Zones the unzoned block of the street grid nearest the city's origin for `zone`, laying the
 * four streets around it first, at the tier the city's size calls for; a block the zone command
 * refuses is skipped for the next. Whether it zoned one.
 */
function zoneBlock(sim: Simulation, zone: ZoneName, rejections: StepRejection[]): boolean {
	for (let { left, top } of cellsFor(sim, zone)) {
		let area = { x: left + 1, y: top + 1, width: BLOCK_PITCH - 1, height: BLOCK_PITCH - 1 };
		if (!sim.world.layers.zoning.inBounds(area) || zonedAlready(sim, area)) continue;
		if (occupied(sim, area) || !joinsStreets(sim, left, top)) continue;
		let command: Command = {
			type: "zone",
			actor: sim.player,
			zone,
			area,
			density: tierForCity(sim),
		};
		if (isFailure(sim.preview(command))) continue;
		layBlockStreets(sim, left, top);
		let zoned = sim.execute(command);
		if (isFailure(zoned)) rejections.push(refusal(`zone ${zone}`, zoned.error));
		return true;
	}
	return false;
}

/** Whether any tile of `area` already carries a zone. */
function zonedAlready(sim: Simulation, area: Rect): boolean {
	for (let y = area.y; y < area.y + area.height; y++) {
		for (let x = area.x; x < area.x + area.width; x++) {
			if (sim.world.layers.zoning.get({ x, y }) !== ZONE.none) return true;
		}
	}
	return false;
}

/** A refused move as plain data a report can print. */
function refusal(step: string, error: { code: string; message: string }): StepRejection {
	return { step, code: error.code, message: error.message };
}
