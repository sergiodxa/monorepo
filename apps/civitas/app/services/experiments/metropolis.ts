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
import type { GameSettings } from "~/app/services/simulation/settings";
import type { Building } from "~/app/services/simulation/types";

import { DAY } from "~/app/services/simulation/calendar";
import { ZONE } from "~/app/services/simulation/catalog";
import { coolingLoad, warmWeatherWater } from "~/app/services/simulation/climate";
import { AGE_BANDS, splitByProfile, students } from "~/app/services/simulation/demography";
import { RESERVE_MONTHS } from "~/app/services/simulation/dividends";
import { isSea, isWater } from "~/app/services/simulation/elevation";
import { rectEdgeNeighbors } from "~/app/services/simulation/geometry";
import { starterLayout } from "~/app/services/simulation/layouts";
import { toCentavos } from "~/app/services/simulation/money";
import { BLOCK_PITCH, layoutGridCity } from "~/app/services/simulation/opening";
import { ESTABLISHED_PROFILE } from "~/app/services/simulation/region";
import { DEFAULT_SETTINGS } from "~/app/services/simulation/settings";
import { TEACHING_SHARE } from "~/app/services/simulation/systems/education";
import { CLINICAL_SHARE } from "~/app/services/simulation/systems/healthcare";
import { basicWage, typeWage, wageRates } from "~/app/services/simulation/wages";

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
 * Health centres a balanced city places per resident, enough for an established city's primary
 * care with room as it settles.
 */
const CIVIC_PER_RESIDENT: ReadonlyArray<{ type: string; perResident: number }> = [
	{ type: "healthCentre", perResident: 1 / 3_500 },
];

/** Seats a balanced city's schools hold per pupil its residents' ages bring. */
const SCHOOL_MARGIN = 1.15;

/**
 * How many more residents a balanced city's schools and care are sized for than its blocks are
 * estimated to house, since its towers pack around them more tightly than the estimate counts.
 */
const CIVIC_MARGIN = 1.2;

/**
 * Residents each hospital campus serves: its emergency department and theatres fill first, at
 * about 37,000 and 40,000 residents, so this leaves them room for the patients the next campus
 * along cannot reach.
 */
const RESIDENTS_PER_HOSPITAL = 20_000;

/**
 * The modules across the street from a campus's two wards, close enough to run as one
 * hospital: beds need an emergency department, and operations need beds and diagnostics.
 */
const HOSPITAL_MODULES: ReadonlyArray<string> = [
	"emergencyDepartment",
	"diagnosticCentre",
	"operatingTheatres",
];

/** Campuses per intensive care unit, whose 210 beds serve about 116,000 residents. */
const CAMPUSES_PER_INTENSIVE_CARE = 3;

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
	/**
	 * How a balanced city is supplied: `"local"` packs generators and wells into its industrial
	 * blocks, and `"major"` signs grid contracts there and builds water plants on the estuary.
	 * @default "local"
	 */
	supply?: MetropolisSupply;
}

/** The works that supply a balanced city's power and water. */
export type MetropolisSupply = "local" | "major";

/**
 * A metropolis's game settings: the default game's, with the whole map open to the city, since
 * its grid runs far past any starting city's limits.
 */
export const METROPOLIS_SETTINGS: GameSettings = { ...DEFAULT_SETTINGS, cityLimits: "open" };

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
	let blockPitch = balanced ? BALANCED_PITCH : BLOCK_PITCH;
	let rejections = layoutGridCity(sim, {
		...options,
		avenueEvery: balanced ? AVENUE_EVERY : 0,
		blockPitch,
		...gridWest(sim, options.columns * blockPitch, options.rows * blockPitch),
	});
	sim.advanceTo(sim.time + GROWTH_DAYS * DAY);
	let { fill } = options;
	if (fill === "balanced") fillBalanced(sim, options.supply ?? "local");
	else
		scaleCensus(
			sim,
			fillZones(sim, () => FILL_TYPES[fill]),
		);
	return rejections;
}

/** Land a metropolis leaves between its grid and the sea, room for its coastal water plants. */
const SHORE_ROOM = 40;

/**
 * Where a grid `width` tiles wide and `reach` tiles each side of the main street starts: at the
 * highway's end where it fits before the sea, and otherwise far enough west that it stops
 * `SHORE_ROOM` short of the coast.
 */
function gridWest(sim: Simulation, width: number, reach: number): { west?: number } {
	let world = sim.world;
	let { origin } = starterLayout(sim);
	let coast = world.data.config.width;
	for (let y = Math.max(0, origin.y - reach); y <= origin.y + reach; y++) {
		for (let x = origin.x; x < coast; x++) {
			if (isSea(world, { x, y })) {
				coast = x;
				break;
			}
		}
	}
	let west = Math.max(1, coast - SHORE_ROOM - width);
	return west < origin.x + 1 ? { west } : {};
}

/**
 * A balanced city's own supply, per unit of the demand it meets: generators for power and wells
 * for water through its industrial blocks, since the regional connection enters at one node and
 * its street lines carry a fraction of a large city's demand. A major supply replaces them on the
 * regional network.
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

/** The grid contract a major supply signs in each industrial block it takes, filling the block. */
const POWER_CONTRACT = "gridContractMedium";

/** The estuary plant a major supply builds on the coast, each feeding one avenue's trunk main. */
const ESTUARY_PLANT = "estuaryPlantLarge";

/**
 * Fills a balanced city. Evenly spaced homes blocks first take the schools and care its residents
 * will need, and industrial blocks the generators and wells for their power and water; every
 * footprint left fills by ring, and the added residents arrive with a migrant's savings.
 */
function fillBalanced(sim: Simulation, supply: MetropolisSupply) {
	let world = sim.world;
	let blocks = zonedBlocks(sim);
	let ringOf = rings(blocks);
	let housed = CIVIC_MARGIN * housedBeside(sim, blocks, estimate(sim, blocks, ringOf, "housing"));
	let civic = interleave(
		civicPerResident(sim).flatMap(({ type, perResident }) =>
			Array.from({ length: Math.ceil(housed * perResident) }, () => type),
		),
	);
	let owner = world.data.governments[sim.player]?.account ?? world.data.city.businesses;
	placeHospitals(sim, blocks, Math.ceil(housed / RESIDENTS_PER_HOSPITAL), owner);
	spread(
		sim,
		blocks,
		["residential", "mixed"],
		civic,
		owner,
		world.regionalComponent() ?? undefined,
	);
	placeSupply(sim, blocks, ringOf, owner, supply);
	let added = fillZones(sim, ringOf);
	world.data.config.connections.electricityImport = BALANCED_IMPORT;
	world.data.config.connections.waterImport = BALANCED_IMPORT;
	scaleCensus(sim, added, ESTABLISHED_PROFILE);
	qualifyStaff(sim);
	let savings = toCentavos(added * world.data.config.prices.migrantSavings);
	world.transfer(
		world.data.city.external,
		world.data.city.households,
		savings,
		"metropolis-savings",
	);
	fund(sim);
}

/** Months of the businesses' wage bill they hold, so wages are paid before rent comes in. */
const BUSINESS_CAPITAL_MONTHS = RESERVE_MONTHS;

/** Months of that wage bill households hold in savings, as a grown city's do. */
const HOUSEHOLD_SAVINGS_MONTHS = 4;

/**
 * Tops the businesses and households up to a grown city's reserves, measured in months of what
 * the businesses pay their staff, so a placed city pays wages and rent from its first month.
 */
function fund(sim: Simulation) {
	let world = sim.world;
	let { businesses, households, external } = world.data.city;
	let rates = wageRates(world);
	let wage = basicWage(world);
	let bill = 0;
	for (let building of world.buildings()) {
		if (building.owner !== businesses) continue;
		bill += building.workers * wage * typeWage(rates, building.type);
	}
	let topUp = (account: string, months: number, reason: string) => {
		let missing = toCentavos(bill * months) - world.balance(account);
		if (missing > 0) world.transfer(external, account, missing, reason);
	};
	topUp(businesses, BUSINESS_CAPITAL_MONTHS, "metropolis-capital");
	topUp(households, HOUSEHOLD_SAVINGS_MONTHS, "metropolis-savings");
}

/**
 * Builds `count` hospital campuses spread evenly over residential blocks with a block east of
 * them: two wards against the street between them and the other modules across it, with
 * intensive care at every third campus, all on the regional network where the city lives.
 */
function placeHospitals(
	sim: Simulation,
	blocks: ReadonlyArray<Block>,
	count: number,
	owner: string,
) {
	let world = sim.world;
	let ward = world.content.buildings.ward;
	if (ward === undefined || count === 0) return;
	let eastOf = new Map(blocks.map((block) => [`${block.x},${block.y}`, block]));
	let pairs = blocks.flatMap((block) => {
		let east = eastOf.get(`${block.x + block.width + 1},${block.y}`);
		return block.zone === "residential" && east !== undefined ? [{ block, east }] : [];
	});
	let every = Math.max(1, Math.floor(pairs.length / count));
	let built = 0;
	for (let [index, { block, east }] of pairs.entries()) {
		if (built >= count) return;
		if (index % every !== 0) continue;
		let sites = [0, ward.height].map((offset) => ({
			x: block.x + block.width - ward.width,
			y: block.y + offset,
			width: ward.width,
			height: ward.height,
		}));
		let open = sites.every(
			(site) =>
				site.y + site.height <= block.y + block.height &&
				world.isFree(site) &&
				world.network().accessOf(site) === world.regionalComponent(),
		);
		if (!open || !world.isFree(east)) continue;
		for (let site of sites) {
			world.addBuilding(occupant(sim, ward.id, site, owner, 0, ward.capabilities.jobs ?? 0));
		}
		let intensive = built % CAMPUSES_PER_INTENSIVE_CARE === 0 ? ["intensiveCareUnit"] : [];
		placeCivic(
			sim,
			east,
			[...HOSPITAL_MODULES, ...intensive],
			owner,
			world.regionalComponent() ?? undefined,
		);
		built++;
	}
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
 * Raises residents holding `qualification` until `workers` of them work, taking them from each
 * working age band in proportion to its size: the secondary-schooled first, then the
 * primary-schooled, so a city of towers staffs every school and ward it builds.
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
	let sources = ["secondary", "primary"].map(
		(id) => (population.qualified[id] ??= AGE_BANDS.map(() => 0)),
	);
	for (let { band, index, people } of bands) {
		if (band.participation === 0) continue;
		let wanted = Math.ceil((workers * people) / working);
		for (let source of sources) {
			let moved = Math.min(wanted, source[index] ?? 0);
			source[index] = (source[index] ?? 0) - moved;
			held[index] = (held[index] ?? 0) + moved;
			wanted -= moved;
		}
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
	component?: number,
) {
	let candidates = blocks.filter((block) => zones.includes(block.zone));
	let perBlock = Math.max(1, packed(sim, candidates[0], queue[0]));
	let needed = Math.ceil(queue.length / perBlock);
	let every = Math.max(1, Math.floor(candidates.length / Math.max(1, needed)));
	for (let [index, block] of candidates.entries()) {
		if (queue.length === 0) return;
		if (index % every === 0) placeCivic(sim, block, queue, owner, component);
	}
	for (let block of candidates) {
		if (queue.length === 0) return;
		placeCivic(sim, block, queue, owner, component);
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
 * The neighbourhood buildings a balanced city places per resident: schools for the pupils an
 * established city's ages bring, with room, and the health centres it needs.
 */
function civicPerResident(sim: Simulation): ReadonlyArray<{ type: string; perResident: number }> {
	let seats = sim.world.content.buildings.school?.capabilities.education ?? 1;
	let pupils = students(ESTABLISHED_PROFILE);
	return [{ type: "school", perResident: (pupils * SCHOOL_MARGIN) / seats }, ...CIVIC_PER_RESIDENT];
}

/**
 * Residents the homes blocks house once their schools and care take their share of them: those
 * buildings scale with the residents, and the residents with the blocks they leave.
 */
function housedBeside(sim: Simulation, blocks: ReadonlyArray<Block>, full: number): number {
	let homes = blocks.filter((block) => block.zone === "residential" || block.zone === "mixed");
	if (homes.length === 0) return full;
	let perResident = civicPerResident(sim).reduce(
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

/** The network components the tiles along `block`'s edges reach, where its buildings connect. */
function frontComponents(sim: Simulation, block: Rect): Set<number> {
	let reached = new Set<number>();
	let network = sim.world.network();
	let right = block.x + block.width - 1;
	let bottom = block.y + block.height - 1;
	for (let y = block.y; y <= bottom; y++) {
		for (let x = block.x; x <= right; x++) {
			if (x !== block.x && x !== right && y !== block.y && y !== bottom) continue;
			let component = network.accessOf({ x, y, width: 1, height: 1 });
			if (component !== null) reached.add(component);
		}
	}
	return reached;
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
 * Plants each network component's own generators and wells in its industrial blocks, sized to
 * what its homes and offices draw in the warmest month, so a district a river cuts off from the
 * regional connection is served too, from its other blocks when those run out. A block a cut-off
 * district reaches counts in full there, and what the regional component's industrial blocks
 * cannot hold falls to the regional import. A major supply serves the regional component from
 * grid contracts and estuary plants, with wells for any water the coast cannot give.
 */
function placeSupply(
	sim: Simulation,
	blocks: ReadonlyArray<Block>,
	ringOf: (block: Block) => ZoneTypes,
	owner: string,
	supply: MetropolisSupply,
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
		let reached = frontComponents(sim, block);
		for (let component of reached) entry(component).blocks.push(block);
		if (block.zone === "industrial") continue;
		let main = world.network().accessOf(block);
		let type = ringOf(block)[block.zone];
		let draw = peakDemand(sim, type, weather);
		let count = packed(sim, block, type) * freeShare(sim, block);
		for (let component of reached) {
			if (component !== main && component === world.regionalComponent()) continue;
			let found = entry(component);
			found.electricity += draw.electricity * count;
			found.water += draw.water * count;
		}
	}
	for (let building of world.buildings()) {
		if (building.network === null) continue;
		let found = entry(building.network);
		let draw = peakDemand(sim, building.type, weather);
		found.electricity += draw.electricity;
		found.water += draw.water;
	}
	for (let [component, found] of components) {
		let regional = component === world.regionalComponent();
		let need = {
			electricity: found.electricity * SUPPLY_MARGIN,
			water: found.water * SUPPLY_MARGIN,
		};
		if (regional && supply === "major") {
			let plants = placeEstuaryPlants(sim, blocks, need.water, owner);
			need.water = Math.max(0, need.water - plants.water);
			let contracts = repeat(
				POWER_CONTRACT,
				(need.electricity + plants.electricity) / rateOf(sim, POWER_CONTRACT, "electricity"),
			);
			let empty = found.blocks.filter((block) => world.isFree(block));
			spread(sim, empty, ["industrial"], contracts, owner, component);
			need.electricity = 0;
		}
		let queue = interleave(
			SUPPLY.flatMap(({ type, utility }) =>
				repeat(type, need[utility] / rateOf(sim, type, utility)),
			),
		);
		spread(sim, found.blocks, ["industrial"], queue, owner, component);
		if (!regional) {
			spread(sim, found.blocks, ["commercial", "mixed", "residential"], queue, owner, component);
		}
	}
}

/** `type` once for each whole or partial unit of `count`. */
function repeat(type: string, count: number): string[] {
	return Array.from({ length: Math.max(0, Math.ceil(count)) }, () => type);
}

/** What one building of `type` produces of `utility`, at least one unit so a count stays finite. */
function rateOf(sim: Simulation, type: string, utility: "electricity" | "water"): number {
	let output = sim.world.content.buildings[type]?.capabilities;
	let rate = utility === "electricity" ? output?.electricityProduction : output?.waterProduction;
	return Math.max(1, rate ?? 0);
}

/**
 * Builds estuary plants against the sea east of the grid until they cover `demand`, on avenues
 * spread evenly from its north edge to its south, each with a trunk main along its avenue across
 * the whole grid and a feeder beside it; avenues whose line meets other water are passed.
 *
 * @returns the water the plants produce and the power they draw
 */
function placeEstuaryPlants(
	sim: Simulation,
	blocks: ReadonlyArray<Block>,
	demand: number,
	owner: string,
): { water: number; electricity: number } {
	let world = sim.world;
	let type = world.content.buildings[ESTUARY_PLANT];
	let output = type?.capabilities.waterProduction ?? 0;
	let placed = { water: 0, electricity: 0 };
	if (type === undefined || output === 0 || demand <= 0 || blocks.length === 0) return placed;
	let west = blocks.reduce((least, block) => Math.min(least, block.x), Infinity) - 1;
	let east = blocks.reduce((most, block) => Math.max(most, block.x + block.width), 0);
	let lines = avenueLines(sim, blocks, west).sort((a, b) => a - b);
	let wanted = Math.min(lines.length, Math.ceil(demand / output));
	let picked = new Set(
		Array.from({ length: wanted }, (_, index) =>
			Math.floor(((index + 0.5) * lines.length) / wanted),
		),
	);
	let order = [
		...lines.filter((_, index) => picked.has(index)),
		...lines.filter((_, index) => !picked.has(index)),
	];
	for (let row of order) {
		if (placed.water >= demand) break;
		let site = coastalSite(sim, east, row, type.width, type.height);
		if (site === null) continue;
		world.addBuilding(occupant(sim, type.id, site, owner, 0, type.capabilities.jobs ?? 0));
		let across = Array.from({ length: site.x - west }, (_, offset) => ({
			x: west + offset,
			y: row,
		}));
		world.setUtilities("water", across, "trunk-main", sim.player);
		world.setUtilities("electricity", across, "feeder", sim.player);
		placed.water += output;
		placed.electricity += type.capabilities.electricityDemand ?? 0;
	}
	return placed;
}

/**
 * The rows whose water mains run along the grid's main street and avenues, found under each
 * one's paving, the main street first and then outwards.
 */
function avenueLines(sim: Simulation, blocks: ReadonlyArray<Block>, west: number): number[] {
	let world = sim.world;
	let water = world.utilityLayer("water");
	let origin = starterLayout(sim).origin.y;
	let top = blocks.reduce((least, block) => Math.min(least, block.y), Infinity) - 1;
	let bottom = blocks.reduce((most, block) => Math.max(most, block.y + block.height), 0);
	let step = BALANCED_PITCH * AVENUE_EVERY;
	let middle = west + Math.floor(BALANCED_PITCH / 2);
	let lines: number[] = [];
	for (let offset = 0; origin - offset >= top || origin + offset <= bottom; offset += step) {
		for (let avenue of new Set([origin - offset, origin + offset])) {
			if (avenue < top || avenue > bottom) continue;
			for (let row = avenue - 3; row <= avenue + 3; row++) {
				if (water.inBounds({ x: middle, y: row }) && water.get({ x: middle, y: row }) !== 0) {
					lines.push(row);
					break;
				}
			}
		}
	}
	return lines;
}

/**
 * A free land site of `width` by `height` against the sea, as far east as the coast allows,
 * with `row` crossing its west edge and reached over dry land from the grid's eastern street;
 * null when other water comes first or no such site is free.
 */
function coastalSite(
	sim: Simulation,
	east: number,
	row: number,
	width: number,
	height: number,
): Rect | null {
	let world = sim.world;
	let shore = new Map<number, number>();
	let shoreOf = (y: number) => {
		let found = shore.get(y);
		if (found !== undefined) return found;
		let x = east + 1;
		while (x < world.data.config.width && !isWater(world, { x, y })) x++;
		shore.set(y, x);
		return x;
	};
	for (let shift = 0; shift < height; shift++) {
		let y = row - Math.floor(height / 2) + (shift % 2 === 0 ? shift / 2 : -(shift + 1) / 2);
		if (row < y || row >= y + height) continue;
		let edge = Infinity;
		for (let tileY = y; tileY < y + height; tileY++) edge = Math.min(edge, shoreOf(tileY));
		let site = { x: edge - width, y, width, height };
		if (site.x <= east + 1 || !world.isFree(site)) continue;
		if (rectEdgeNeighbors(site).some((tile) => isSea(world, tile))) return site;
	}
	return null;
}

/**
 * Packs the next civic buildings of `queue` into `block`, each on the first free footprint it
 * fits, until the next one finds no room.
 */
function placeCivic(
	sim: Simulation,
	block: Block,
	queue: string[],
	owner: string,
	component?: number,
) {
	let world = sim.world;
	while (queue.length > 0) {
		let type = world.content.buildings[queue[0] ?? ""];
		if (type === undefined) {
			queue.shift();
			continue;
		}
		let site = firstFit(sim, block, type.width, type.height, component);
		if (site === null) return;
		world.addBuilding(occupant(sim, type.id, site, owner, 0, type.capabilities.jobs ?? 0));
		queue.shift();
	}
}

/**
 * The first free footprint of `width` by `height` inside `block`, scanning row by row, on the
 * network `component` when one is given.
 */
function firstFit(
	sim: Simulation,
	block: Block,
	width: number,
	height: number,
	component?: number,
): Rect | null {
	for (let y = block.y; y + height <= block.y + block.height; y++) {
		for (let x = block.x; x + width <= block.x + block.width; x++) {
			let rect = { x, y, width, height };
			if (!sim.world.isFree(rect) || !fronts(sim, block, rect)) continue;
			if (component === undefined || sim.world.network().accessOf(rect) === component) return rect;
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

/**
 * Grows the city's census by `added` residents, aged by `ages` when given and otherwise in the
 * census's own shape, raising each age band's qualifications with its size.
 */
function scaleCensus(sim: Simulation, added: number, ages?: ReadonlyArray<number>) {
	let { data } = sim.world;
	let population = Object.values(data.population)[0];
	if (population === undefined) return;
	let total = population.cohorts.reduce((sum, count) => sum + count, 0);
	let factor = (total + added) / Math.max(1, total);
	let arriving = ages === undefined ? undefined : splitByProfile(added, ages);
	let grown = population.cohorts.map((count, index) =>
		arriving === undefined ? Math.round(count * factor) : count + (arriving[index] ?? 0),
	);
	for (let [key, counts] of Object.entries(population.qualified)) {
		population.qualified[key] = counts.map((count, index) => {
			let before = population.cohorts[index] ?? 0;
			let growth = before > 0 ? (grown[index] ?? 0) / before : factor;
			return Math.round(count * growth);
		});
	}
	population.cohorts = grown;
	data.stats.population = grown.reduce((sum, count) => sum + count, 0);
}
