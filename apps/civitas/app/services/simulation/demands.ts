/**
 * What the opposition demands besides taxes: a school or health building when a service has left
 * residents unserved for months, proposed at a site the city can afford, and a law that funds
 * all maintenance after long neglect. Pressures are counted at each month-close.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";

import type { CareKind } from "./care-kinds";
import type { Capabilities } from "./catalog";
import type { Command } from "./commands";
import type { Point } from "./geometry";
import type { Chamber } from "./legislature";
import type { World } from "./world";

import { MONTH, YEAR } from "./calendar";
import { CARE_CAPABILITY, CARE_KINDS } from "./care-kinds";
import { ROAD } from "./catalog";
import { planCommand } from "./commands";
import { fiscalState, RECOVERED_RESERVE_MONTHS } from "./governance";
import { lotsBeside } from "./layouts";
import { toCentavos } from "./money";
import { figuresOf } from "./technology";

/** A service the opposition can demand a building for: schooling, or one kind of care. */
export type DemandService = "school" | CareKind;

/**
 * A building the opposition demands: where it proposes it, what it costs, and once passed the
 * money set aside, the minute it is built at that site unless the player has built one first,
 * and how the demand ended.
 */
export interface Demand {
	service: DemandService;
	building: string;
	site: Point;
	/** In centavos, as planned when proposed. */
	cost: number;
	/** People or care units a month the proposed building serves. */
	capacity: number;
	/** The service's capacity across the city's buildings when the money was set aside. */
	capacityBefore?: number;
	/** Centavos moved to the government's set-aside account. */
	setAside?: number;
	buildsAt?: number;
	/** `met`: the player built enough first; `built`: the proposed building went up at its site. */
	settled?: "met" | "built";
}

/** The share of a service's people left unserved above which the opposition demands a building. */
export const DEMAND_UNSERVED_SHARE = 0.1;

/**
 * The share of the demanded building's capacity the unserved must fill, so a hamlet with a
 * handful of pupils is never demanded a school it would leave mostly empty.
 */
export const DEMAND_MIN_USE = 0.25;

/** Month-closes in a row a service must leave that share unserved before a demand. */
export const DEMAND_MONTHS = 3;

/** How long after a demand passes the player has to build one of their own, anywhere it serves. */
export const DEMAND_GRACE_MINUTES = 3 * MONTH;

/** The share of the maintenance assets need a budget leaves unfunded above which the opposition calls it neglect. */
export const NEGLECT_SHARE = 0.4;

/** Month-closes in a row of neglect before the opposition proposes funding all maintenance. */
export const NEGLECT_MONTHS = 6;

/** How long a maintenance law the opposition carried stays fixed, changeable only by a vote. */
export const FIXED_MINUTES = YEAR;

/** The policy that funds every asset's maintenance, which a maintenance law enacts. */
export const FULL_MAINTENANCE = "asset-maintenance/full";

/** Road tiles nearest the residents tried for a demanded building's site, so the search stays short. */
const SITE_ROADS = 200;

/** The ledger reasons for money moved to and from a government's set-aside account. */
export const SET_ASIDE_REASONS = { out: "set-aside", back: "set-aside-returned" } as const;

/** The capability that counts a service's capacity on a building. */
function capabilityOf(service: DemandService): keyof Capabilities {
	return service === "school" ? "education" : CARE_CAPABILITY[service];
}

/** The power a government needs to run a service. */
function powerOf(service: DemandService): "education" | "healthcare" {
	return service === "school" ? "education" : "healthcare";
}

/** Every service a demand can name, schooling first and then care in its usual order. */
export const DEMAND_SERVICES: ReadonlyArray<DemandService> = ["school", ...CARE_KINDS];

/** The streak key a government's pressure is counted under, beside its budget streak. */
export function pressureKey(government: string, pressure: DemandService | "neglect"): string {
	return `${pressure}:${government}`;
}

/** People a service left unserved last month, and the people who needed it. */
function shortfall(world: World, service: DemandService): { unserved: number; total: number } {
	let stats = world.data.stats;
	if (service === "school") {
		let { unmet, students } = stats.education;
		return { unserved: unmet.unreached + unmet.full, total: students };
	}
	let kind = stats.healthcare.byKind?.[service];
	if (kind === undefined) return { unserved: 0, total: 0 };
	return { unserved: kind.unreached + kind.full, total: kind.need };
}

/** A service's capacity across the city's buildings, `status` limiting it to those at that stage. */
function capacityOf(world: World, service: DemandService, status?: "construction"): number {
	let capability = capabilityOf(service);
	let total = 0;
	for (let building of world.buildings()) {
		if (status !== undefined && building.status !== status) continue;
		total += figuresOf(building, world.content).capabilities[capability] ?? 0;
	}
	return total;
}

/**
 * People a service leaves unserved once the buildings under construction open, so a school or
 * clinic already going up counts as the fix.
 */
function outstanding(world: World, service: DemandService): { unserved: number; total: number } {
	let { unserved, total } = shortfall(world, service);
	return { unserved: Math.max(0, unserved - capacityOf(world, service, "construction")), total };
}

/** Whether a service leaves more than the demand share of its people unserved. */
function underserved(unserved: number, total: number): boolean {
	return total > 0 && unserved / total > DEMAND_UNSERVED_SHARE;
}

/** The share of the maintenance need `government`'s budget in force funds; 1 with no budget. */
function fundedShare(world: World, government: string): number {
	let enacted = world.data.governments[government]?.policies["asset-maintenance"];
	if (enacted === undefined || enacted.policy !== "asset-maintenance/budget") return 1;
	return enacted.parameters.funded ?? 1;
}

/** Whether `government`'s own budget leaves more than the neglect share of maintenance unfunded. */
function neglects(world: World, government: string): boolean {
	return 1 - fundedShare(world, government) > NEGLECT_SHARE;
}

/**
 * Last month's maintenance `government` paid, and what its assets needed at that budget's share,
 * in centavos; the need reads 0 for a budget that funds none.
 */
function maintenanceMonth(world: World, government: string): { paid: number; needed: number } {
	let account = world.data.governments[government]?.account ?? "";
	let paid = -(world.data.ledger.previous[account]?.maintenance ?? 0);
	let funded = fundedShare(world, government);
	return { paid, needed: funded > 0 ? Math.round(paid / funded) : 0 };
}

/**
 * Counts, as a month closes, each chamber's government's months in a row of a service left
 * underserved and of a maintenance budget that neglects its assets, all read from saved state;
 * a month without the pressure starts its count again.
 */
export function recordPressures(world: World): void {
	let settings = world.data.config.settings;
	if (settings.opposition !== "proposes" || settings.legislature !== "bills") return;
	let streaks = world.data.governance.streaks;
	for (let chamber of Object.values(world.data.chambers)) {
		let id = chamber.government;
		let government = world.data.governments[id];
		if (government === undefined) continue;
		for (let service of DEMAND_SERVICES) {
			let key = pressureKey(id, service);
			let { unserved, total } = shortfall(world, service);
			let pressed = government.powers.includes(powerOf(service)) && underserved(unserved, total);
			if (pressed) streaks[key] = (streaks[key] ?? 0) + 1;
			else delete streaks[key];
		}
		let key = pressureKey(id, "neglect");
		if (neglects(world, id)) streaks[key] = (streaks[key] ?? 0) + 1;
		else delete streaks[key];
	}
}

/** The cheapest building a government may build that gives `service`, or undefined with none. */
function cheapestFor(world: World, service: DemandService): string | undefined {
	let capability = capabilityOf(service);
	let candidates = Object.values(world.content.buildings).filter(
		(type) =>
			type.developer === "government" &&
			(figuresOf({ type: type.id }, world.content).capabilities[capability] ?? 0) > 0,
	);
	candidates.sort((a, b) => a.constructionCost - b.constructionCost || a.id.localeCompare(b.id));
	return candidates[0]?.id;
}

/** Where residents live, weighted by how many live in each building; the map's centre with none. */
function residentsCentre(world: World): Point {
	let x = 0;
	let y = 0;
	let people = 0;
	for (let building of world.buildings()) {
		if (building.residents <= 0) continue;
		x += (building.x + building.width / 2) * building.residents;
		y += (building.y + building.height / 2) * building.residents;
		people += building.residents;
	}
	if (people === 0) {
		return { x: world.data.config.width / 2, y: world.data.config.height / 2 };
	}
	return { x: x / people, y: y / people };
}

/**
 * The placement of `building` for `government` on the lot beside a street nearest where residents
 * live that the construction rules accept today, with its planned cost; null with none in reach.
 */
export function proposeSite(
	world: World,
	government: string,
	building: string,
): { command: Extract<Command, { type: "place-building" }>; cost: number } | null {
	let type = world.content.buildings[building];
	if (type === undefined) return null;
	let centre = residentsCentre(world);
	let { transport } = world.layers;
	let roads: Point[] = [];
	for (let y = 0; y < transport.height; y++) {
		for (let x = 0; x < transport.width; x++) {
			if (transport.get({ x, y }) !== ROAD.none) roads.push({ x, y });
		}
	}
	let distance = (tile: Point) => Math.abs(tile.x - centre.x) + Math.abs(tile.y - centre.y);
	roads.sort((a, b) => distance(a) - distance(b) || a.y - b.y || a.x - b.x);
	for (let road of roads.slice(0, SITE_ROADS)) {
		for (let lot of lotsBeside(road, type.width, type.height)) {
			let command = {
				type: "place-building" as const,
				actor: government,
				building,
				x: lot.x,
				y: lot.y,
			};
			let plan = planCommand(world, command);
			if (!isFailure(plan)) return { command, cost: plan.data.cost };
		}
	}
	return null;
}

/** A demand as measured: the service, the people it leaves unserved, and the building that would serve them. */
export interface MeasuredDemand {
	service: DemandService;
	unserved: number;
	total: number;
	months: number;
	reserve: number;
	command: Extract<Command, { type: "place-building" }>;
	demand: Demand;
	/** The building's monthly upkeep, in centavos. */
	upkeep: number;
}

/**
 * The first service whose shortfall has lasted `DEMAND_MONTHS`, fills a quarter of the cheapest
 * building that gives it, and that building leaves four months of spending in reserve, so a
 * small town is demanded a health post where a large one would be demanded a ward.
 */
export function measureDemand(
	world: World,
	chamber: Chamber,
	skip: (service: DemandService) => boolean,
): MeasuredDemand | null {
	let government = world.data.governments[chamber.government];
	let fiscal = fiscalState(world, chamber.government);
	if (government === undefined || fiscal === null || fiscal.emergency) return null;
	for (let service of DEMAND_SERVICES) {
		if (skip(service)) continue;
		let months = world.data.governance.streaks[pressureKey(government.id, service)] ?? 0;
		if (months < DEMAND_MONTHS) continue;
		let { unserved, total } = outstanding(world, service);
		if (!underserved(unserved, total)) continue;
		let building = cheapestFor(world, service);
		if (building === undefined) continue;
		let figures = figuresOf({ type: building }, world.content);
		let capacity = figures.capabilities[capabilityOf(service)] ?? 0;
		if (unserved < DEMAND_MIN_USE * capacity) continue;
		let placed = proposeSite(world, government.id, building);
		if (placed === null) continue;
		if (fiscal.reserve - placed.cost < RECOVERED_RESERVE_MONTHS * fiscal.spending) continue;
		return {
			service,
			unserved,
			total,
			months,
			reserve: fiscal.reserve,
			command: placed.command,
			upkeep: toCentavos(figures.monthlyUpkeep),
			demand: {
				service,
				building,
				site: { x: placed.command.x, y: placed.command.y },
				cost: placed.cost,
				capacity,
			},
		};
	}
	return null;
}

/** Whether the service a demand names no longer leaves more than the demand share unserved. */
export function demandResolved(world: World, service: DemandService): boolean {
	let { unserved, total } = outstanding(world, service);
	return !underserved(unserved, total);
}

/** Maintenance neglect as measured: months in a row, and last month's maintenance paid and needed. */
export interface MeasuredNeglect {
	months: number;
	paid: number;
	needed: number;
}

/** The government's neglect once it has lasted `NEGLECT_MONTHS`, or null. */
export function measureNeglect(world: World, government: string): MeasuredNeglect | null {
	let months = world.data.governance.streaks[pressureKey(government, "neglect")] ?? 0;
	if (months < NEGLECT_MONTHS || !neglects(world, government)) return null;
	return { months, ...maintenanceMonth(world, government) };
}

/** Whether neglect has ended: the government's budget funds all but the neglect share. */
export function neglectResolved(world: World, government: string): boolean {
	return !neglects(world, government);
}

/** The government's set-aside account, opened the first time a demand needs it. */
function setAsideAccount(world: World, government: string): string {
	let id = `set-aside-${government}`;
	if (world.data.accounts[id] === undefined) {
		let account = { id, name: `Set aside by ${government}`, balance: 0, unbounded: false };
		world.data.accounts[id] = account;
		world.changes.push({ type: "account", account: { ...account } });
	}
	return id;
}

/**
 * Sets a passed demand's cost aside from the government's treasury and starts the player's
 * grace period, counting the service's capacity so a building the player adds can be told.
 */
export function setAside(world: World, government: string, demand: Demand): void {
	let account = world.data.governments[government]?.account;
	if (account === undefined) return;
	let reserve = setAsideAccount(world, government);
	demand.setAside = world.transfer(account, reserve, demand.cost, SET_ASIDE_REASONS.out);
	demand.capacityBefore = capacityOf(world, demand.service);
	demand.buildsAt = world.data.time + DEMAND_GRACE_MINUTES;
}

/** Returns a demand's money from the set-aside account to the government's treasury, once as it settles. */
export function releaseSetAside(world: World, government: string, demand: Demand): void {
	let account = world.data.governments[government]?.account;
	if (account === undefined || (demand.setAside ?? 0) <= 0) return;
	world.transfer(
		setAsideAccount(world, government),
		account,
		demand.setAside ?? 0,
		SET_ASIDE_REASONS.back,
	);
}

/**
 * Whether the player has met a demand in its grace period: the city's buildings, finished or
 * going up, have gained the capacity the demand asked for, or what it left unserved.
 */
export function demandMet(world: World, demand: Demand, unserved: number): boolean {
	let gained = capacityOf(world, demand.service) - (demand.capacityBefore ?? 0);
	return gained >= Math.min(demand.capacity, unserved) || demandResolved(world, demand.service);
}
