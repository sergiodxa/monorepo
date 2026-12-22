/**
 * Builds the large cities every session profiles against: a street grid laid through commands,
 * a month of growth, then every zoned footprint occupied directly and the census scaled to match.
 * Building a million residents through development takes years of play; this takes minutes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Weather } from "~/app/services/simulation/climate";
import type { Simulation } from "~/app/services/simulation/engine";
import type { StepRejection } from "~/app/services/simulation/opening";
import type { Building } from "~/app/services/simulation/types";

import { DAY } from "~/app/services/simulation/calendar";
import { ZONE } from "~/app/services/simulation/catalog";
import { coolingLoad, warmWeatherWater } from "~/app/services/simulation/climate";
import { AGE_BANDS } from "~/app/services/simulation/demography";
import { toCentavos } from "~/app/services/simulation/money";
import { layoutGridCity } from "~/app/services/simulation/opening";
import { TEACHING_SHARE } from "~/app/services/simulation/systems/education";
import { CLINICAL_SHARE } from "~/app/services/simulation/systems/healthcare";

/**
 * What fills the zones: today's mid-rise catalog, the tallest tiers, or a balanced city whose
 * density falls from towers at its centre to houses at its edge, with the schools and care its
 * residents need and the power and water they draw.
 */
export type MetropolisFill = "apartments" | "towers" | "balanced";

/** The building type each zone receives. */
type ZoneTypes = Readonly<Record<string, string>>;

/** The type each zone receives, by uniform fill. */
const FILL_TYPES: Readonly<Record<"apartments" | "towers", ZoneTypes>> = {
	apartments: {
		residential: "apartments",
		commercial: "offices",
		mixed: "mixedUse",
		industrial: "factory",
	},
	towers: {
		residential: "residentialTower",
		commercial: "officeSkyscraper",
		mixed: "mixedSkyscraper",
		industrial: "verticalFactory",
	},
};

/**
 * A balanced city's rings, from its centre out: each fills the blocks whose centre lies within
 * `reach` of the grid's centre, as a share of its half-diagonal, with `types`.
 */
const RINGS: ReadonlyArray<{ reach: number; types: ZoneTypes }> = [
	{
		reach: 0.8,
		types: {
			residential: "residentialTower",
			commercial: "officeSkyscraper",
			mixed: "mixedSkyscraper",
			industrial: "industrialLoft",
		},
	},
	{
		reach: 0.92,
		types: {
			residential: "midrise",
			commercial: "officeBuilding",
			mixed: "mixedMidrise",
			industrial: "industrialLoft",
		},
	},
	{
		reach: 0.97,
		types: {
			residential: "apartments",
			commercial: "offices",
			mixed: "mixedUse",
			industrial: "factory",
		},
	},
	{
		reach: Infinity,
		types: {
			residential: "house",
			commercial: "offices",
			mixed: "mixedUse",
			industrial: "workshop",
		},
	},
];

/**
 * Neighbourhood buildings a balanced city places per resident, measured from a filled grid's
 * first census with about a sixth to spare, so pupils and patients find room as it settles.
 */
const CIVIC_PER_RESIDENT: ReadonlyArray<{ type: string; perResident: number }> = [
	{ type: "school", perResident: 1 / 1_000 },
	{ type: "healthCentre", perResident: 1 / 11_000 },
];

/** Residents each hospital serves, so its ward's beds hold the city's inpatients with room. */
const RESIDENTS_PER_HOSPITAL = 20_000;

/**
 * A hospital's modules: the ward on one side of a street and the rest packed into the block
 * across it, close enough to run as one campus, since beds need an emergency department and
 * operations need beds and diagnostics.
 */
const HOSPITAL_MODULES: ReadonlyArray<string> = [
	"emergencyDepartment",
	"diagnosticCentre",
	"operatingTheatres",
	"intensiveCareUnit",
];

/**
 * Clinical and teaching staff a balanced city's residents include, as a share of the posts its
 * schools and health buildings open, so they teach and treat from the first day.
 */
const STAFF_MARGIN = 1.15;

/**
 * Regional import a balanced city's power and water networks may draw, in their rate units: room
 * for any city, standing in for the large plants and works the catalog does not yet offer.
 */
const BALANCED_IMPORT = 1e9;

/** What a metropolis looks like: the grid's blocks and what fills them. */
export interface MetropolisOptions {
	columns: number;
	rows: number;
	fill: MetropolisFill;
}

/**
 * A balanced city's street pitch: eight-tile blocks hold four towers each, where the default
 * six-tile block fits one and leaves most of its land empty.
 */
const BALANCED_PITCH = 9;

/** A balanced city's avenues: every fifth street each way carries four lanes. */
const AVENUE_EVERY = 5;

/** Money the treasury receives before the grid is laid, so every street is paid for. */
const ROAD_FUNDS = 1e14;

/** Simulated days the grid grows before it is filled, so the census has cohorts to scale. */
const GROWTH_DAYS = 30;

/** A rectangle of tiles. */
interface Rect {
	x: number;
	y: number;
	width: number;
	height: number;
}

/** One zoned block of the grid: its tiles' bounds and its zone. */
interface Block extends Rect {
	zone: string;
}

/**
 * Lays the grid, grows it for a month and fills it, returning the steps the engine refused. The
 * same seed and options always build the same city, so before and after timings compare.
 */
export function buildMetropolis(sim: Simulation, options: MetropolisOptions): StepRejection[] {
	let world = sim.world;
	let treasury = world.data.governments[sim.player]?.account;
	if (treasury !== undefined) {
		world.transfer(world.data.city.external, treasury, ROAD_FUNDS, "metropolis-roads");
	}
	let balanced = options.fill === "balanced";
	let rejections = layoutGridCity(sim, {
		...options,
		avenueEvery: balanced ? AVENUE_EVERY : 0,
		...(balanced ? { blockPitch: BALANCED_PITCH } : {}),
	});
	sim.advanceTo(sim.time + GROWTH_DAYS * DAY);
	let { fill } = options;
	if (fill === "balanced") fillBalanced(sim);
	else
		scaleCensus(
			sim,
			fillZones(sim, () => FILL_TYPES[fill]),
		);
	return rejections;
}

/**
 * A balanced city's own supply, per unit of the demand it meets: generators for power and wells
 * for water through its industrial blocks, since the regional connection enters at one node and
 * its street lines carry a fraction of a large city's demand. Stands in for large works.
 */
const SUPPLY: ReadonlyArray<{ type: string; utility: "electricity" | "water" }> = [
	{ type: "generator", utility: "electricity" },
	{ type: "well", utility: "water" },
];

/**
 * How much of a balanced city's estimated demand its supply buildings produce: a quarter more,
 * covering the losses along its lines and the power its wells draw to lift water.
 */
const SUPPLY_MARGIN = 1.25;

/**
 * Fills a balanced city. Evenly spaced homes blocks first take the schools and care its residents
 * will need, and industrial blocks the generators and wells for their power and water; every
 * footprint left fills by ring, and the added residents arrive with a migrant's savings.
 */
function fillBalanced(sim: Simulation) {
	let world = sim.world;
	let blocks = zonedBlocks(sim);
	let ringOf = rings(blocks);
	let housed = housedBeside(sim, blocks, estimate(sim, blocks, ringOf, "housing"));
	let civic = interleave(
		CIVIC_PER_RESIDENT.flatMap(({ type, perResident }) =>
			Array.from({ length: Math.ceil(housed * perResident) }, () => type),
		),
	);
	let owner = world.data.governments[sim.player]?.account ?? world.data.city.businesses;
	placeHospitals(sim, blocks, Math.ceil(housed / RESIDENTS_PER_HOSPITAL), owner);
	spread(sim, blocks, ["residential", "mixed"], civic, owner);
	placeSupply(sim, blocks, ringOf, owner);
	let added = fillZones(sim, ringOf);
	world.data.config.connections.electricityImport = BALANCED_IMPORT;
	world.data.config.connections.waterImport = BALANCED_IMPORT;
	scaleCensus(sim, added);
	qualifyStaff(sim);
	let savings = toCentavos(added * world.data.config.prices.migrantSavings);
	world.transfer(
		world.data.city.external,
		world.data.city.households,
		savings,
		"metropolis-savings",
	);
}

/**
 * Builds `count` hospitals spread evenly over residential blocks with a block east of them: the
 * ward against the street between them and the other modules across it. Returns every module.
 */
function placeHospitals(
	sim: Simulation,
	blocks: ReadonlyArray<Block>,
	count: number,
	owner: string,
) {
	let world = sim.world;
	let ward = world.content.buildings.ward;
	let placed: string[] = [];
	if (ward === undefined || count === 0) return placed;
	let eastOf = new Map(blocks.map((block) => [`${block.x},${block.y}`, block]));
	let pairs = blocks.flatMap((block) => {
		let east = eastOf.get(`${block.x + block.width + 1},${block.y}`);
		return block.zone === "residential" && east !== undefined ? [{ block, east }] : [];
	});
	let every = Math.max(1, Math.floor(pairs.length / count));
	for (let [index, { block, east }] of pairs.entries()) {
		if (placed.length >= count * (HOSPITAL_MODULES.length + 1)) break;
		if (index % every !== 0) continue;
		let site = {
			x: block.x + block.width - ward.width,
			y: block.y,
			width: ward.width,
			height: ward.height,
		};
		if (!world.isFree(site) || !world.isFree(east) || east.width < 6 || east.height < 6) continue;
		world.addBuilding(occupant(sim, ward.id, site, owner, 0, ward.capabilities.jobs ?? 0));
		placed.push(ward.id);
		let modules = [...HOSPITAL_MODULES];
		placeCivic(sim, east, modules, owner);
		placed.push(...HOSPITAL_MODULES.slice(0, HOSPITAL_MODULES.length - modules.length));
	}
	return placed;
}

/**
 * Gives the city the teachers, nurses and physicians its schools and health buildings employ,
 * drawn from working-age residents with secondary schooling in proportion to each age band.
 */
function qualifyStaff(sim: Simulation) {
	let world = sim.world;
	let population = world.data.population[world.municipality];
	if (population === undefined) return;
	let teachers = 0;
	let clinical = 0;
	for (let building of world.buildings()) {
		let type = world.content.buildings[building.type];
		let jobs = type?.capabilities.jobs ?? 0;
		if ((type?.capabilities.education ?? 0) > 0) teachers += jobs * TEACHING_SHARE;
		if (type?.category === "health") clinical += jobs * CLINICAL_SHARE;
	}
	qualify(population, "teacher", teachers * STAFF_MARGIN);
	qualify(population, "nurse", (clinical * STAFF_MARGIN) / 2);
	qualify(population, "physician", (clinical * STAFF_MARGIN) / 2);
}

/**
 * Raises residents holding `qualification` until `workers` of them work, taking them from the
 * secondary-schooled in each working age band in proportion to its size.
 */
function qualify(
	population: { cohorts: number[]; qualified: Record<string, number[]> },
	qualification: string,
	workers: number,
) {
	let bands = AGE_BANDS.map((band, index) => ({
		band,
		index,
		people: population.cohorts[index] ?? 0,
	}));
	let working = bands.reduce((sum, { band, people }) => sum + people * band.participation, 0);
	if (working <= 0) return;
	let held = (population.qualified[qualification] ??= AGE_BANDS.map(() => 0));
	let secondary = (population.qualified.secondary ??= AGE_BANDS.map(() => 0));
	for (let { band, index, people } of bands) {
		if (band.participation === 0) continue;
		let wanted = Math.ceil((workers * people) / working);
		let moved = Math.min(wanted, secondary[index] ?? 0);
		secondary[index] = (secondary[index] ?? 0) - moved;
		held[index] = (held[index] ?? 0) + moved;
	}
}

/**
 * Places `queue` in blocks of `zones` spaced evenly through the grid, packing each chosen block
 * until the next building finds no room, so every neighbourhood holds its share.
 */
function spread(
	sim: Simulation,
	blocks: ReadonlyArray<Block>,
	zones: ReadonlyArray<string>,
	queue: string[],
	owner: string,
) {
	let candidates = blocks.filter((block) => zones.includes(block.zone));
	let perBlock = Math.max(1, packed(sim, candidates[0], queue[0]));
	let needed = Math.ceil(queue.length / perBlock);
	let every = Math.max(1, Math.floor(candidates.length / Math.max(1, needed)));
	for (let [index, block] of candidates.entries()) {
		if (queue.length === 0) return;
		if (index % every === 0) placeCivic(sim, block, queue, owner);
	}
	for (let block of candidates) {
		if (queue.length === 0) return;
		placeCivic(sim, block, queue, owner);
	}
}

/**
 * Whether `rect` reaches an edge of `block` that a street runs along, where the lines under the
 * street serve it.
 */
function fronts(sim: Simulation, block: Rect, rect: Rect): boolean {
	let edge =
		rect.x === block.x ||
		rect.y === block.y ||
		rect.x + rect.width === block.x + block.width ||
		rect.y + rect.height === block.y + block.height;
	return edge && sim.world.network().accessOf(rect) !== null;
}

/** How many buildings of `type` fill an empty `block`, each fronting one of its streets. */
function packed(sim: Simulation, block: Block | undefined, type: string | undefined): number {
	let found = sim.world.content.buildings[type ?? ""];
	if (block === undefined || found === undefined) return 1;
	let columns = Math.floor(block.width / found.width);
	let rows = Math.floor(block.height / found.height);
	return columns * rows - Math.max(0, columns - 2) * Math.max(0, rows - 2);
}

/**
 * Residents the homes blocks house once their schools and care take their share of them: those
 * buildings scale with the residents, and the residents with the blocks they leave.
 */
function housedBeside(sim: Simulation, blocks: ReadonlyArray<Block>, full: number): number {
	let homes = blocks.filter((block) => block.zone === "residential" || block.zone === "mixed");
	if (homes.length === 0) return full;
	let perResident = CIVIC_PER_RESIDENT.reduce(
		(sum, { type, perResident }) => sum + perResident / packed(sim, homes[0], type),
		2 / RESIDENTS_PER_HOSPITAL,
	);
	return full / (1 + (full * perResident) / homes.length);
}

/** The sum of `capability` over every building the ring fill would place in the empty blocks. */
function estimate(
	sim: Simulation,
	blocks: ReadonlyArray<Block>,
	ringOf: (block: Block) => ZoneTypes,
	capability: "housing",
): number {
	let total = 0;
	for (let block of blocks) {
		let type = ringOf(block)[block.zone] ?? "";
		total +=
			packed(sim, block, type) * (sim.world.content.buildings[type]?.capabilities[capability] ?? 0);
	}
	return total;
}

/** Power and water a building of `type` draws, full, in a month as warm as `weather`. */
function peakDemand(sim: Simulation, type: string | undefined, weather: Weather) {
	let capabilities = sim.world.content.buildings[type ?? ""]?.capabilities;
	return {
		electricity:
			(capabilities?.electricityDemand ?? 0) + coolingLoad(capabilities?.cooling ?? 0, weather),
		water: (capabilities?.waterDemand ?? 0) + warmWeatherWater(capabilities?.housing ?? 0, weather),
	};
}

/** The share of `block`'s tiles no building stands on yet. */
function freeShare(sim: Simulation, block: Rect): number {
	let free = 0;
	for (let y = block.y; y < block.y + block.height; y++) {
		for (let x = block.x; x < block.x + block.width; x++) {
			if (sim.world.buildingAt({ x, y }) === undefined) free++;
		}
	}
	return free / (block.width * block.height);
}

/**
 * The warmest month a balanced city plans for: its climate's warmest normal, two standard
 * deviations warmer, so its supply covers a hot summer's cooling and watering.
 */
function warmestMonth(sim: Simulation): Weather {
	let { climate } = sim.world.data.config;
	let warmest = Math.max(...climate.months.map((month) => month.temperature));
	return { ...sim.world.data.weather, temperature: warmest + 2 * climate.temperatureVariation };
}

/**
 * Plants each network component's own generators and wells, sized to what its blocks will draw
 * in the warmest month, in its industrial blocks and then any other, so a district a river
 * cuts off from the regional connection is served as fully as the rest.
 */
function placeSupply(
	sim: Simulation,
	blocks: ReadonlyArray<Block>,
	ringOf: (block: Block) => ZoneTypes,
	owner: string,
) {
	let world = sim.world;
	let weather = warmestMonth(sim);
	let components = new Map<number, { blocks: Block[]; electricity: number; water: number }>();
	let entry = (component: number) => {
		let found = components.get(component) ?? { blocks: [], electricity: 0, water: 0 };
		components.set(component, found);
		return found;
	};
	for (let block of blocks) {
		let component = world.network().accessOf(block);
		if (component === null) continue;
		let found = entry(component);
		found.blocks.push(block);
		let type = ringOf(block)[block.zone];
		let draw = peakDemand(sim, type, weather);
		let count = packed(sim, block, type) * freeShare(sim, block);
		found.electricity += draw.electricity * count;
		found.water += draw.water * count;
	}
	for (let building of world.buildings()) {
		if (building.network === null) continue;
		let found = entry(building.network);
		let draw = peakDemand(sim, building.type, weather);
		found.electricity += draw.electricity;
		found.water += draw.water;
	}
	for (let found of components.values()) {
		let queue = interleave(
			SUPPLY.flatMap(({ type, utility }) => {
				let output = world.content.buildings[type]?.capabilities;
				let rate =
					(utility === "electricity" ? output?.electricityProduction : output?.waterProduction) ??
					1;
				return Array.from(
					{ length: Math.ceil((found[utility] * SUPPLY_MARGIN) / rate) },
					() => type,
				);
			}),
		);
		spread(sim, found.blocks, ["industrial"], queue, owner);
		spread(sim, found.blocks, ["commercial", "mixed", "residential"], queue, owner);
	}
}

/**
 * Packs the next civic buildings of `queue` into `block`, each on the first free footprint it
 * fits, until the next one finds no room.
 */
function placeCivic(sim: Simulation, block: Block, queue: string[], owner: string) {
	let world = sim.world;
	while (queue.length > 0) {
		let type = world.content.buildings[queue[0] ?? ""];
		if (type === undefined) {
			queue.shift();
			continue;
		}
		let site = firstFit(sim, block, type.width, type.height);
		if (site === null) return;
		world.addBuilding(occupant(sim, type.id, site, owner, 0, type.capabilities.jobs ?? 0));
		queue.shift();
	}
}

/** The first free footprint of `width` by `height` inside `block`, scanning row by row. */
function firstFit(sim: Simulation, block: Block, width: number, height: number): Rect | null {
	for (let y = block.y; y + height <= block.y + block.height; y++) {
		for (let x = block.x; x + width <= block.x + block.width; x++) {
			let rect = { x, y, width, height };
			if (sim.world.isFree(rect) && fronts(sim, block, rect)) return rect;
		}
	}
	return null;
}

/** Orders the civic buildings so every kind is spread evenly through the list. */
function interleave(types: ReadonlyArray<string>): string[] {
	let counts = new Map<string, number>();
	for (let type of types) counts.set(type, (counts.get(type) ?? 0) + 1);
	let ordered: Array<{ type: string; at: number }> = [];
	for (let [type, count] of counts) {
		for (let index = 0; index < count; index++) ordered.push({ type, at: (index + 0.5) / count });
	}
	ordered.sort((a, b) => a.at - b.at || a.type.localeCompare(b.type));
	return ordered.map((entry) => entry.type);
}

/**
 * Every zoned block of the grid, the zoned tiles' rectangles in row order, so a block's ring and
 * turn are the same for every build of one seed.
 */
function zonedBlocks(sim: Simulation): Block[] {
	let { width, height } = sim.world.data.config;
	let zoning = sim.world.layers.zoning;
	let names = new Map<number, string>(
		Object.entries(ZONE)
			.filter(([, code]) => code !== ZONE.none)
			.map(([name, code]) => [code, name]),
	);
	let seen = new Uint8Array(width * height);
	let blocks: Block[] = [];
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			let zone = names.get(zoning.get({ x, y }));
			if (zone === undefined || seen[y * width + x] === 1) continue;
			let right = x;
			while (right + 1 < width && names.get(zoning.get({ x: right + 1, y })) === zone) right++;
			let bottom = y;
			while (bottom + 1 < height && names.get(zoning.get({ x, y: bottom + 1 })) === zone) {
				bottom++;
			}
			for (let row = y; row <= bottom; row++) {
				seen.fill(1, row * width + x, row * width + right + 1);
			}
			blocks.push({ x, y, width: right - x + 1, height: bottom - y + 1, zone });
		}
	}
	return blocks;
}

/** Each block's ring types, by its centre's distance from the centre of all the blocks. */
function rings(blocks: ReadonlyArray<Block>): (block: Block) => ZoneTypes {
	let left = Math.min(...blocks.map((block) => block.x));
	let top = Math.min(...blocks.map((block) => block.y));
	let right = Math.max(...blocks.map((block) => block.x + block.width));
	let bottom = Math.max(...blocks.map((block) => block.y + block.height));
	let centre = { x: (left + right) / 2, y: (top + bottom) / 2 };
	let reach = Math.max(1, Math.hypot(right - centre.x, bottom - centre.y));
	return (block) => {
		let x = block.x + block.width / 2 - centre.x;
		let y = block.y + block.height / 2 - centre.y;
		let distance = Math.hypot(x, y) / reach;
		return (RINGS.find((ring) => distance <= ring.reach) ?? RINGS[0])?.types ?? {};
	};
}

/**
 * Occupies every free footprint of the blocks `include` accepts with the type `typesOf` gives
 * the block's zone, fully staffed, housed and served; returns the residents housed.
 */
function fillZones(
	sim: Simulation,
	typesOf: (block: Block) => ZoneTypes,
	include: (block: Block) => boolean = () => true,
): number {
	let world = sim.world;
	let added = 0;
	for (let block of zonedBlocks(sim)) {
		if (!include(block)) continue;
		let type = world.content.buildings[typesOf(block)[block.zone] ?? ""];
		if (type === undefined) continue;
		for (let y = block.y; y + type.height <= block.y + block.height; y++) {
			for (let x = block.x; x + type.width <= block.x + block.width; x++) {
				let rect = { x, y, width: type.width, height: type.height };
				if (!world.isFree(rect) || !fronts(sim, block, rect)) continue;
				let residents = type.capabilities.housing ?? 0;
				let owner = world.data.city.businesses;
				world.addBuilding(
					occupant(sim, type.id, rect, owner, residents, type.capabilities.jobs ?? 0),
				);
				added += residents;
			}
		}
	}
	return added;
}

/** A finished building in use, on the street network its edge reaches. */
function occupant(
	sim: Simulation,
	type: string,
	rect: Rect,
	owner: string,
	residents: number,
	workers: number,
): Building {
	let world = sim.world;
	let network = world.network().accessOf(rect);
	return {
		id: world.nextId("b"),
		type,
		...rect,
		owner,
		status: "operating",
		network,
		connected: network !== null && network === world.regionalComponent(),
		service: { electricity: 1, water: 1 },
		residents,
		workers,
	};
}

/** Grows the city's census by `added` residents, keeping its ages and qualifications in shape. */
function scaleCensus(sim: Simulation, added: number) {
	let { data } = sim.world;
	let population = Object.values(data.population)[0];
	if (population === undefined) return;
	let total = population.cohorts.reduce((sum, count) => sum + count, 0);
	let factor = (total + added) / Math.max(1, total);
	population.cohorts = population.cohorts.map((count) => Math.round(count * factor));
	for (let [key, counts] of Object.entries(population.qualified)) {
		population.qualified[key] = counts.map((count) => Math.round(count * factor));
	}
	data.stats.population = total + added;
}
