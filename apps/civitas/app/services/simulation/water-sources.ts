/**
 * Where each water source's water comes from and how much of its capacity it can give: this
 * month's share for the hourly flow, and the share a dry month leaves for developers' plans, so
 * the two read the river, the aquifer and the estuary the same way. Also what each way of adding
 * water would deliver through a dry month and cost per m³, for whoever chooses one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BuildingType } from "./catalog";
import type { Command } from "./commands";
import type { Building } from "./types";
import type { World } from "./world";

import { activeAgreement } from "./agreements";
import { annuityFactor, monthlyRate } from "./appraisal";
import { DAY, MONTH } from "./calendar";
import { isSea } from "./elevation";
import { rectEdgeNeighbors } from "./geometry";
import { localDrawdowns, siteYield } from "./groundwater";
import {
	BUENOS_AIRES_RIVER,
	firmRiverAllowance,
	headOf,
	wellAquifer,
	wellYieldShare,
	yieldShareAtHead,
} from "./hydrology";
import { droughtShare } from "./regional-water";
import { firmReservoirRelease } from "./reservoirs";
import { applyTechnologies, capabilitiesOf, constructionFigures } from "./technology";

/** Where a water producer's water comes from this month, and how much of its capacity it gets. */
export interface SourceShare {
	share: number;
	well: boolean;
	/** Whether it is delivered under a bulk-water agreement, billed by the m³. */
	aqueduct?: boolean;
}

/**
 * What the river pumps can count on taking in a dry month, m³ a day: the river's firm allowance
 * and what the reservoirs release over a dry season.
 */
export function firmRiver(world: World): number {
	let days = MONTH / DAY;
	let river = firmRiverAllowance(BUENOS_AIRES_RIVER, world.data.config.climate.months, days);
	return river + firmReservoirRelease(world);
}

/**
 * The share of its capacity each water source can be counted on for through a dry month: river
 * intakes share the river's firm allowance, wells yield what the aquifer allows today, and the
 * estuary is unlimited. Developers plan new buildings on these shares.
 */
export function firmWaterShare(world: World): (building: Building) => number {
	let sources = waterSources(world, firmRiver(world));
	return (building) => sources.factor(building).share;
}

/**
 * The month's limits on water sources: wells yield what the aquifer's head allows, the estuary
 * is unlimited, and river intakes share `allowance`, the river's this month unless given, in
 * proportion to their capacity.
 */
export function waterSources(
	world: World,
	allowance = world.data.river.allowance,
): {
	factor: (building: Building) => SourceShare;
	river: { allowance: number; capacity: number };
} {
	let aquifer = wellAquifer(world.data.aquifers);
	let tileArea = world.data.config.tileSizeMeters ** 2;
	let wellShare = aquifer === undefined ? 0 : wellYieldShare(aquifer, tileArea);
	let head = aquifer === undefined ? 0 : headOf(aquifer, tileArea);
	let drawdowns = localDrawdowns(world);
	let sourceOf = (building: Building) => world.content.buildings[building.type]?.waterSource;
	let fromRiver = (building: Building) =>
		sourceOf(building) === "intake" &&
		!rectEdgeNeighbors(building).some((tile) => isSea(world, tile));
	let riverCapacity = 0;
	for (let building of world.buildings()) {
		if (building.status !== "operating" || !fromRiver(building)) continue;
		riverCapacity += capabilitiesOf(building, world.content).waterProduction ?? 0;
	}
	let riverShare = riverCapacity > 0 ? Math.min(1, allowance / riverCapacity) : 1;
	let aqueductShare = aqueductShares(world);
	return {
		river: { allowance, capacity: riverCapacity },
		factor(building) {
			let source = sourceOf(building);
			if (source === "well") {
				if (aquifer === undefined) return { share: 0, well: true };
				let local = drawdowns.get(building.id) ?? 0;
				let share = local > 0 ? yieldShareAtHead(aquifer, head - local) : wellShare;
				return { share: share * siteYield(aquifer, building), well: true };
			}
			if (source === "aqueduct")
				return { share: aqueductShare(building), well: false, aqueduct: true };
			if (source === "intake" && fromRiver(building)) return { share: riverShare, well: false };
			return { share: 1, well: false };
		},
	};
}

/**
 * What share of its rating each aqueduct station delivers, by its owner: nothing without a
 * bulk-water agreement in force, and otherwise the agreed volume split across the owner's
 * operating stations, never past their rating, less what a regional drought cuts.
 */
function aqueductShares(world: World): (building: Building) => number {
	let rated = new Map<string, number>();
	for (let building of world.buildings()) {
		if (building.status !== "operating") continue;
		if (world.content.buildings[building.type]?.waterSource !== "aqueduct") continue;
		let production = capabilitiesOf(building, world.content).waterProduction ?? 0;
		rated.set(building.owner, (rated.get(building.owner) ?? 0) + production);
	}
	let shares = new Map<string, number>();
	for (let [account, capacity] of rated) {
		let government = Object.values(world.data.governments).find((each) => each.account === account);
		let terms =
			government === undefined
				? undefined
				: activeAgreement(world, government.id, "bulk-water")?.terms;
		if (terms === undefined || terms.buyer !== government?.id || capacity <= 0) continue;
		let share = Math.min(1, terms.capacity / capacity) * droughtShare(world, terms.droughtCut);
		shares.set(account, share);
	}
	return (building) => shares.get(building.owner) ?? 0;
}

/** The months a source's build cost is spread over when costing its water. */
const WORKS_LIFE_MONTHS = 40 * 12;

/** The yearly interest that spread is charged at. */
const WORKS_INTEREST = 0.06;

/** The share of its capacity a source is costed at running, the way the plants are sized. */
const COSTED_USE = 0.8;

/**
 * One way to add water: the type it places or grows into, what it adds through a dry month in
 * m³ a day, its cost per m³ over its life at 80% use with the build spread over 40 years at 6%
 * and its power bought from the region, and what it costs up front.
 */
export interface WaterOffer {
	kind: string;
	building: string;
	/**
	 * Where a new one may stand: on the coast, beside any water, or anywhere; null for growing a
	 * standing building, which `command` does as it is.
	 */
	site: "coastal" | "waterside" | "anywhere" | null;
	command?: Command;
	capacity: number;
	unitCost: number;
	upfront: number;
}

/**
 * Every way `actor` could add water today, cheapest per m³ first: each water type it may place
 * new, a river pump and a coastal pump as two offers, and each standing works it may grow; wells
 * count what the map's best groundwater yields. A
 * type no available technology builds is left out, and so is a type reached only by growing.
 */
export function waterOffers(world: World, actor: string): WaterOffer[] {
	let { content, data } = world;
	let firm = firmRiver(world);
	let river = waterSources(world, firm).river;
	let aquifer = wellAquifer(data.aquifers);
	let bestSite = aquifer?.yields === undefined ? 1 : Math.max(0, ...aquifer.yields.yields);
	let wellShare =
		aquifer === undefined ? 0 : wellYieldShare(aquifer, data.config.tileSizeMeters ** 2) * bestSite;
	let grown = new Set(Object.values(content.buildings).map((type) => type.expansion));
	let offers: WaterOffer[] = [];
	let offer = (
		kind: string,
		type: BuildingType,
		site: WaterOffer["site"],
		share: (production: number) => number,
	) => {
		let construction = constructionFigures(type, data.config.settings, data.time);
		let production = construction?.figures.capabilities.waterProduction ?? 0;
		if (construction === null || production <= 0) return;
		let { figures } = construction;
		offers.push({
			kind,
			building: type.id,
			site,
			capacity: share(production),
			unitCost: costPerCubicMetre(world, figures.constructionCost, figures, production),
			upfront: figures.constructionCost,
		});
	};
	for (let type of Object.values(content.buildings)) {
		if (type.category !== "water" || type.developer !== "government" || grown.has(type.id)) {
			continue;
		}
		if (type.waterSource === "well") {
			offer(type.id, type, "anywhere", (production) => production * wellShare);
		} else if (type.site?.coastal === true) {
			offer(type.id, type, "coastal", (production) => production);
		} else if (type.waterSource === "intake") {
			let marginal = (production: number) =>
				Math.min(firm, river.capacity + production) - Math.min(firm, river.capacity);
			offer(`${type.id}:river`, type, "waterside", marginal);
			offer(`${type.id}:coast`, type, "coastal", (production) => production);
		}
	}
	for (let building of world.buildings()) {
		let type = content.buildings[building.type];
		let target = type?.expansion === undefined ? undefined : content.buildings[type.expansion];
		if (type === undefined || target === undefined) continue;
		if (building.status !== "operating" || building.expanding !== undefined) continue;
		let construction = constructionFigures(target, data.config.settings, data.time);
		if (construction === null) continue;
		let { figures } = construction;
		let added =
			(figures.capabilities.waterProduction ?? 0) -
			(capabilitiesOf(building, content).waterProduction ?? 0);
		let current = applyTechnologies(type, building.technology ?? type.requires ?? []);
		let upfront = figures.constructionCost - current.constructionCost;
		if (added <= 0 || upfront <= 0) continue;
		let upkeep = figures.monthlyUpkeep - current.monthlyUpkeep;
		offers.push({
			kind: `${target.id}:grow`,
			building: target.id,
			site: null,
			command: { type: "upgrade-building", actor, building: building.id, to: target.id },
			capacity: added,
			unitCost: costPerCubicMetre(world, upfront, { ...figures, monthlyUpkeep: upkeep }, added),
			upfront,
		});
	}
	return offers.sort((a, b) => a.unitCost - b.unitCost || a.kind.localeCompare(b.kind));
}

/**
 * A source's cost per m³ at 80% use: its build cost as a 40-year loan at 6%, its upkeep, and its
 * power at the regional import price for the kWh each m³ takes.
 */
function costPerCubicMetre(
	world: World,
	upfront: number,
	figures: { monthlyUpkeep: number; capabilities: { electricityDemand?: number } },
	production: number,
): number {
	let monthlyCapital = upfront / annuityFactor(monthlyRate(WORKS_INTEREST), WORKS_LIFE_MONTHS);
	let monthlyVolume = production * COSTED_USE * (MONTH / DAY);
	let kwhPerCubicMetre = ((figures.capabilities.electricityDemand ?? 0) * 24) / production;
	let energy = kwhPerCubicMetre * world.data.config.prices.electricityImport;
	return (monthlyCapital + figures.monthlyUpkeep) / monthlyVolume + energy;
}
