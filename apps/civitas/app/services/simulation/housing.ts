/**
 * Where each social class lives: newcomers take the dearest home they can afford within reach of
 * work, households paying too much of their income look each month for a cheaper one, and those
 * who find none are counted so migration can weigh their leaving. Homes stay where people are.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SeededRandom } from "@sdxc/random";

import type { ContentSet } from "~/app/services/content/load";

import type { Building, HousingStats } from "./types";
import type { World } from "./world";

import { MONTH } from "./calendar";
import { stochasticRound } from "./demography";
import { dwellingRentPerSquareMeter } from "./land-value";
import {
	AFFORDABLE_BURDEN,
	BUENOS_AIRES_MIX,
	classIncome,
	FAR_REACH_MINUTES,
	HOUSING_PRESSURE,
	noClasses,
	REACH_MINUTES,
	reconcileClasses,
	easedScarcity,
	SOCIAL_CLASSES,
	splitByClass,
} from "./social-classes";
import { levyRate } from "./taxes";
import { capabilitiesOf } from "./technology";
import { burdenRentShare } from "./tenure";
import { districtOf, travelSkims } from "./zones";

/** A building that can house people today, with the rent one of its homes asks. */
interface Home {
	building: Building;
	capacity: number;
	rent: number;
	district: number;
}

/** People of one class waiting for a home, and where they return when none suits them. */
interface Seeker {
	index: number;
	count: number;
	/** The home they leave; null for newcomers and people whose home closed. */
	from: Home | null;
}

/**
 * Houses the city's residents by class: keeps everyone where they live, takes surpluses out and
 * places newcomers, moves rent-burdened households on a month's first day, and returns the
 * month's housing figures. Residents of a class never exceed the population owner's count of it.
 */
export function placeResidents(world: World, total: number): HousingStats {
	let classes = cityClasses(world, total);
	let pressure = HOUSING_PRESSURE[world.data.config.settings.housingPressure];
	let previous = world.data.stats.housing;
	let monthStart = world.data.time % MONTH === 0;
	let random = world.random("housing");
	let homes = housingStock(world);
	let seekers: Seeker[] = [];

	let housing = new Set(homes.map((home) => home.building));
	for (let home of homes) settleBuilding(home, seekers);
	for (let building of world.buildings()) {
		if (housing.has(building)) continue;
		if (building.classes === undefined && building.residents === 0) continue;
		release(world, building, seekers);
	}
	let priced = balanceClasses(world, homes, classes, seekers);
	let kept = monthStart ? undefined : previous;
	let moved = kept === undefined ? noClasses() : [...kept.moved];
	let unhoused = kept === undefined ? noClasses() : [...kept.unhoused];
	let fresh = kept === undefined;
	if (fresh || seekers.length > 0) priceHomes(world, homes, priced);
	if (monthStart) burdenedMovers(world, homes, pressure, random, seekers);

	if (seekers.length > 0) {
		let placed = place(world, homes, seekers, pressure.fallback);
		for (let index of SOCIAL_CLASSES.keys()) {
			moved[index] = (moved[index] ?? 0) + (placed.moved[index] ?? 0);
			unhoused[index] = (unhoused[index] ?? 0) + (placed.unhoused[index] ?? 0);
		}
	}
	for (let home of homes) {
		let residents = sum(home.building.classes ?? []);
		if (home.building.residents === residents) continue;
		home.building.residents = residents;
		world.touchBuilding(home.building);
	}
	let vacancy = cityVacancy(world, homes);
	let everyone = SOCIAL_CLASSES.map((_, index) => index);
	return {
		people: classes,
		burden: kept?.burden ?? SOCIAL_CLASSES.map((_, index) => medianBurden(world, homes, [index])),
		cityBurden: kept?.cityBurden ?? medianBurden(world, homes, everyone),
		unhoused,
		moved,
		vacancy,
		scarcity: marketLevel(world, previous?.scarcity ?? 1, vacancy, pressure),
	};
}

/** Where the classes live, district by district, for the households map. */
export interface HouseholdsMap {
	/** Tiles along each side of a district. */
	district: number;
	columns: number;
	rows: number;
	/** Row-major over the districts: residents per class, poorest first, and their median burden. */
	districts: Array<{ people: number[]; burden: number }>;
}

/** Residents per class and their median rent burden in every district. */
export function householdsMap(world: World): HouseholdsMap {
	let chunk = world.layers.transport.chunkSize;
	let columns = Math.ceil(world.data.config.width / chunk);
	let rows = Math.ceil(world.data.config.height / chunk);
	let byDistrict = new Map<number, Home[]>();
	let stock = housingStock(world);
	priceHomes(world, stock);
	for (let home of stock) {
		let list = byDistrict.get(home.district) ?? [];
		list.push(home);
		byDistrict.set(home.district, list);
	}
	let everyone = SOCIAL_CLASSES.map((_, index) => index);
	let districts = Array.from({ length: columns * rows }, (_, index) => {
		let homes = byDistrict.get(index) ?? [];
		let people = noClasses();
		for (let home of homes) {
			for (let [klass, count] of (home.building.classes ?? []).entries()) {
				people[klass] = (people[klass] ?? 0) + count;
			}
		}
		return { people, burden: medianBurden(world, homes, everyone) };
	});
	return { district: chunk, columns, rows, districts };
}

/** A home's monthly rent: its floor area at the rent a m² asks where it stands. */
export function homeRent(world: World, building: Building): number {
	let area = capabilitiesOf(building, world.content).dwellingArea ?? 0;
	return area * dwellingRentPerSquareMeter(world, building);
}

/**
 * A class's housing costs over its income in a home asking `rent`: the cash its tenure pays, so an
 * owner weighs its building's fees, plus the property tax every occupant pays on the home.
 */
export function rentBurden(world: World, rent: number, index: number): number {
	let income = classIncome(world.data.config.prices.wage, index);
	if (income <= 0) return Infinity;
	let tax = levyRate(world.data, world.municipality, "property");
	return (rent * (burdenRentShare(world, index) + tax)) / income;
}

/** The population owner's class counts, or the starting mix of `total` before it keeps any. */
function cityClasses(world: World, total: number): number[] {
	let kept = world.data.population[world.municipality]?.classes;
	let classes = kept === undefined ? splitByClass(total, BUENOS_AIRES_MIX) : [...kept];
	reconcileClasses(classes, total, BUENOS_AIRES_MIX);
	return classes;
}

/**
 * Gives every home the rent it asks today, unless `priced` says they already hold it, and sorts
 * them dearest first, ties by building id, so placement walks them in a fixed order.
 */
function priceHomes(world: World, homes: Home[], priced = false) {
	if (!priced) for (let home of homes) home.rent = homeRent(world, home.building);
	homes.sort((a, b) => b.rent - a.rent || (a.building.id < b.building.id ? -1 : 1));
}

/** Every building that houses people today, unpriced until `priceHomes` runs. */
function housingStock(world: World): Home[] {
	let homes: Home[] = [];
	for (let building of world.buildings()) {
		let capacity = homeCapacity(building, world.content);
		if (capacity === 0) continue;
		homes.push({
			building,
			capacity,
			rent: 0,
			district: districtOf(world, building),
		});
	}
	return homes;
}

/** Residents a building houses: its homes, once it operates with a road to the region. */
function homeCapacity(building: Building, content: ContentSet): number {
	if (building.status !== "operating" || !building.connected) return 0;
	return capabilitiesOf(building, content).housing ?? 0;
}

/**
 * Gives a building its class counts, splitting residents from before classes by the starting
 * mix, and sends whoever no longer fits its homes to look for others.
 */
function settleBuilding(home: Home, seekers: Seeker[]) {
	let { building } = home;
	building.classes ??= splitByClass(building.residents, BUENOS_AIRES_MIX);
	let surplus = sum(building.classes) - home.capacity;
	if (surplus <= 0) return;
	for (let index = building.classes.length - 1; index >= 0 && surplus > 0; index--) {
		let leaving = Math.min(surplus, building.classes[index] ?? 0);
		if (leaving === 0) continue;
		building.classes[index] = (building.classes[index] ?? 0) - leaving;
		surplus -= leaving;
		seekers.push({ index, count: leaving, from: null });
	}
}

/** Sends every resident of a building that houses nobody today to look for another home. */
function release(world: World, building: Building, seekers: Seeker[]) {
	let classes = building.classes ?? splitByClass(building.residents, BUENOS_AIRES_MIX);
	for (let [index, count] of classes.entries()) {
		if (count > 0) seekers.push({ index, count, from: null });
	}
	building.classes = noClasses();
	if (building.residents === 0) return;
	building.residents = 0;
	world.touchBuilding(building);
}

/**
 * Matches housed residents to the city's class counts: a class with more housed than counted
 * leaves its dearest homes first, and one with fewer joins the seekers as newcomers. Answers
 * whether it priced the homes, which it does only when someone leaves.
 */
function balanceClasses(
	world: World,
	homes: Home[],
	classes: number[],
	seekers: Seeker[],
): boolean {
	let housed = noClasses();
	for (let home of homes) {
		for (let [index, count] of (home.building.classes ?? []).entries()) {
			housed[index] = (housed[index] ?? 0) + count;
		}
	}
	for (let seeker of seekers) housed[seeker.index] = (housed[seeker.index] ?? 0) + seeker.count;
	let leaving = classes.some((target, index) => (housed[index] ?? 0) > target);
	if (leaving) for (let home of homes) home.rent = homeRent(world, home.building);
	let order = leaving ? dearestFirst(homes) : homes;
	for (let [index, target] of classes.entries()) {
		let extra = (housed[index] ?? 0) - target;
		if (extra < 0) seekers.push({ index, count: -extra, from: null });
		for (let seeker of seekers) {
			if (extra <= 0) break;
			if (seeker.index !== index || seeker.count === 0) continue;
			let gone = Math.min(extra, seeker.count);
			seeker.count -= gone;
			extra -= gone;
		}
		for (let home of order) {
			if (extra <= 0) break;
			let counts = home.building.classes;
			if (counts === undefined) continue;
			let gone = Math.min(extra, counts[index] ?? 0);
			counts[index] = (counts[index] ?? 0) - gone;
			extra -= gone;
		}
	}
	return leaving;
}

/**
 * Today's rent level multiple: eased toward what vacancy calls for, falling below the level only
 * in games where empty homes lower rents, and held at the level when housing pressure is off.
 */
function marketLevel(
	world: World,
	previous: number,
	vacancy: number,
	pressure: (typeof HOUSING_PRESSURE)["full"],
): number {
	let { housingPressure, vacancyRents } = world.data.config.settings;
	if (housingPressure === "off") return 1;
	let slack = vacancyRents === "fall" ? pressure.slack : 0;
	return easedScarcity(previous, vacancy, rentHeadroom(world, pressure), 1, slack);
}

/**
 * How far scarcity may lift rents: the game's cap while the city's households closed last month
 * even or ahead, and none once they spent more than they earned, so rents settle at what tenants
 * can pay instead of draining their savings.
 */
function rentHeadroom(world: World, pressure: (typeof HOUSING_PRESSURE)["full"]): number {
	let book = world.data.ledger.previous[world.data.city.households];
	if (book === undefined) return pressure.scarcity;
	let net = Object.values(book).reduce((sum, amount) => sum + amount, 0);
	return net < 0 ? 0 : pressure.scarcity;
}

/** Priced `homes` from the dearest rent down, ties by id, so the people who leave a class are those it costs most. */
function dearestFirst(homes: Home[]): Home[] {
	return [...homes].sort((a, b) => b.rent - a.rent || (a.building.id < b.building.id ? -1 : 1));
}

/**
 * Residents of each class still paying more than the fallback share of their income after the
 * census looked for a cheaper home within reach: the last step of the ladder, leaving the city.
 * None while housing pressure is off.
 */
export function pricedOut(world: World): number[] {
	let pressure = HOUSING_PRESSURE[world.data.config.settings.housingPressure];
	let out = noClasses();
	if (!Number.isFinite(pressure.fallback)) return out;
	for (let building of world.buildings()) {
		let counts = building.classes;
		if (counts === undefined || building.residents === 0) continue;
		let rent = homeRent(world, building);
		for (let [index, count] of counts.entries()) {
			if (count > 0 && rentBurden(world, rent, index) > pressure.fallback) {
				out[index] = (out[index] ?? 0) + count;
			}
		}
	}
	return out;
}

/**
 * On a month's first day, a share of every class paying more than it can bear looks for a
 * cheaper home: the stretched share past `stretched`, the larger unable share past `unable`.
 * They keep their homes until their own class is placed, so nobody else takes them meanwhile.
 */
function burdenedMovers(
	world: World,
	homes: Home[],
	pressure: (typeof HOUSING_PRESSURE)["full"],
	random: SeededRandom,
	seekers: Seeker[],
) {
	for (let home of homes) {
		let counts = home.building.classes;
		if (counts === undefined) continue;
		for (let [index, count] of counts.entries()) {
			if (count === 0) continue;
			let burden = rentBurden(world, home.rent, index);
			let share = 0;
			if (burden > pressure.unable) share = pressure.moving.unable;
			else if (burden > pressure.stretched) share = pressure.moving.stretched;
			let moving = Math.min(count, stochasticRound(count * share, random));
			if (moving > 0) seekers.push({ index, count: moving, from: home });
		}
	}
}

/**
 * Places every seeker, richest class first so the dearest homes go to those who can pay them:
 * each class takes the dearest vacant homes within 45 minutes of work under 30% of its income,
 * then under `fallback` within 75 minutes. Movers who find neither stay home, and newcomers take
 * the cheapest rooms left; both count as unhoused within reach.
 */
function place(
	world: World,
	homes: Home[],
	seekers: Seeker[],
	fallback: number,
): { unhoused: number[]; moved: number[] } {
	let unhoused = noClasses();
	let moved = noClasses();
	let vacant = new Map<Home, number>();
	for (let home of homes) vacant.set(home, home.capacity - sum(home.building.classes ?? []));
	let reach = jobReach(world);
	let rules = [
		{ burden: AFFORDABLE_BURDEN, minutes: REACH_MINUTES },
		{ burden: fallback, minutes: FAR_REACH_MINUTES },
	];
	for (let index = SOCIAL_CLASSES.length - 1; index >= 0; index--) {
		let movers = seekers.filter((seeker) => seeker.index === index && seeker.from !== null);
		let origins = new Set(movers.map((seeker) => seeker.from));
		let moving = sum(movers.map((seeker) => seeker.count));
		let arriving = sum(
			seekers
				.filter((seeker) => seeker.index === index && seeker.from === null)
				.map((s) => s.count),
		);
		let left = moving + arriving;
		if (left === 0) continue;
		for (let mover of movers) {
			if (mover.from === null) continue;
			let counts = mover.from.building.classes ?? noClasses();
			counts[index] = (counts[index] ?? 0) - mover.count;
			vacant.set(mover.from, (vacant.get(mover.from) ?? 0) + mover.count);
		}
		for (let rule of rules) {
			for (let home of homes) {
				if (left === 0) break;
				let room = vacant.get(home) ?? 0;
				if (room === 0 || origins.has(home)) continue;
				if (rentBurden(world, home.rent, index) > rule.burden) continue;
				if ((reach[home.district] ?? Infinity) > rule.minutes) continue;
				let taken = Math.min(room, left);
				addTo(home, index, taken);
				vacant.set(home, room - taken);
				left -= taken;
			}
		}
		let stayed = Math.min(left, moving);
		moved[index] = moving - stayed;
		unhoused[index] = left;
		for (let mover of movers) {
			if (stayed === 0) break;
			if (mover.from === null) continue;
			let back = Math.min(stayed, mover.count);
			addTo(mover.from, index, back);
			vacant.set(mover.from, (vacant.get(mover.from) ?? 0) - back);
			stayed -= back;
		}
		let newcomers = left - Math.min(left, moving);
		for (let position = homes.length - 1; position >= 0 && newcomers > 0; position--) {
			let home = homes[position];
			if (home === undefined) continue;
			let room = vacant.get(home) ?? 0;
			if (room === 0) continue;
			let taken = Math.min(room, newcomers);
			addTo(home, index, taken);
			vacant.set(home, room - taken);
			newcomers -= taken;
		}
	}
	return { unhoused, moved };
}

/**
 * Peak-hour minutes from each district to the nearest district with jobs: 0 for a district with
 * jobs of its own, Infinity where no road reaches one. Before anyone works anywhere, every
 * district counts as within reach, so a new city can fill its first homes.
 */
function jobReach(world: World): number[] {
	let skims = travelSkims(world);
	let working = new Set<number>();
	for (let building of world.buildings()) {
		if ((capabilitiesOf(building, world.content).jobs ?? 0) > 0) {
			working.add(districtOf(world, building));
		}
	}
	if (working.size === 0) return skims.minutes.map(() => 0);
	return skims.minutes.map((row) => {
		let nearest = Infinity;
		for (let to of working) nearest = Math.min(nearest, row[to] ?? Infinity);
		return nearest;
	});
}

/** The share of the dwellings in the city's homes standing vacant. */
function cityVacancy(world: World, homes: Home[]): number {
	let dwellings = 0;
	let taken = 0;
	for (let home of homes) {
		let capabilities = capabilitiesOf(home.building, world.content);
		let count = capabilities.dwellings ?? 0;
		dwellings += count;
		let residents = sum(home.building.classes ?? []);
		taken += Math.min(count, Math.ceil((residents * count) / home.capacity));
	}
	return dwellings === 0 ? 0 : 1 - taken / dwellings;
}

/** The median rent burden over the residents of `indexes`' classes, 0 with nobody housed. */
function medianBurden(world: World, homes: Home[], indexes: number[]): number {
	let entries: Array<{ burden: number; people: number }> = [];
	let people = 0;
	for (let home of homes) {
		for (let index of indexes) {
			let count = home.building.classes?.[index] ?? 0;
			if (count === 0) continue;
			entries.push({ burden: rentBurden(world, home.rent, index), people: count });
			people += count;
		}
	}
	if (people === 0) return 0;
	entries.sort((a, b) => a.burden - b.burden);
	let half = people / 2;
	for (let entry of entries) {
		half -= entry.people;
		if (half <= 0) return entry.burden;
	}
	return entries.at(-1)?.burden ?? 0;
}

/** Adds `count` people of class `index` to a home. */
function addTo(home: Home, index: number, count: number) {
	home.building.classes ??= noClasses();
	home.building.classes[index] = (home.building.classes[index] ?? 0) + count;
}

/** The sum of a list. */
function sum(values: ReadonlyArray<number>): number {
	return values.reduce((total, value) => total + value, 0);
}
