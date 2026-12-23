/**
 * The data the rules read: terrain and zone codes, and every building type with its footprint,
 * costs and capabilities. Systems ask a type what it provides instead of branching on its name,
 * so a new building is a record here, never a new rule.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** Terrain codes stored in the terrain layer. */
export const TERRAIN = { grass: 0, water: 1, sand: 2 } as const;

/** The type every reservoir is, placed only by marking out its area. */
export const RESERVOIR_TYPE = "riverReservoir";

/** One terrain code. */
export type Terrain = (typeof TERRAIN)[keyof typeof TERRAIN];

/** Vegetation codes stored in the vegetation layer, cleared by anything built on the tile. */
export const VEGETATION = { none: 0, trees: 1 } as const;

/** Zone codes stored in the zoning layer; `none` leaves a tile to the player alone. */
export const ZONE = { none: 0, residential: 1, commercial: 2, industrial: 3, mixed: 4 } as const;

/** One zone code. */
export type Zone = (typeof ZONE)[keyof typeof ZONE];

/** A zone's name, as commands and the interface write it. */
export type ZoneName = keyof typeof ZONE;

/**
 * A density tier: how tall a building may stand on a zoned tile. Tiers come as an ordered list,
 * lowest first, and a tile stores its tier as its index in that list.
 */
export interface DensityTier {
	id: string;
	/** Most floors a building on this tier may have; null for no limit. */
	maxFloors: number | null;
	/** The zone codes that may take this tier. */
	zones: ReadonlyArray<Zone>;
	/**
	 * Monthly rent premium per home a site must command over the city's cheapest location before
	 * a developer builds to this tier there, in currency units: the land value tall buildings need.
	 */
	minLocationRent: number;
}

/** The core density tiers: low up to 3 floors, medium up to 8, high up to 20, then towers. */
export const DENSITIES: ReadonlyArray<DensityTier> = [
	{
		id: "low",
		maxFloors: 3,
		zones: [ZONE.residential, ZONE.commercial, ZONE.industrial, ZONE.mixed],
		minLocationRent: 0,
	},
	{
		id: "medium",
		maxFloors: 8,
		zones: [ZONE.residential, ZONE.commercial, ZONE.industrial, ZONE.mixed],
		minLocationRent: 0,
	},
	{
		id: "high",
		maxFloors: 20,
		zones: [ZONE.residential, ZONE.commercial, ZONE.industrial, ZONE.mixed],
		minLocationRent: 0,
	},
	{
		id: "skyscraper",
		maxFloors: null,
		zones: [ZONE.residential, ZONE.commercial, ZONE.mixed],
		minLocationRent: 110,
	},
];

/** The index of the lowest tier that allows `floors`, or -1 when none does. */
export function requiredTier(densities: ReadonlyArray<DensityTier>, floors: number): number {
	return densities.findIndex((tier) => tierAllows(tier, floors));
}

/** Whether a building of `floors` may stand on `tier`. */
export function tierAllows(tier: DensityTier | undefined, floors: number): boolean {
	if (tier === undefined) return false;
	return tier.maxFloors === null || floors <= tier.maxFloors;
}

/**
 * The tier a zone takes when zoned without one: the lowest it may take, which allows every type
 * the zone held before densities. -1 for a zone no tier takes.
 */
export function defaultDensity(densities: ReadonlyArray<DensityTier>, zone: Zone): number {
	return densities.findIndex((tier) => tier.zones.includes(zone));
}

/**
 * Road codes stored in the transport layer, one per road design, so the layer alone tells where a
 * design changes: a regional highway is a road the world starts with.
 */
export const ROAD = { none: 0, street: 1, highway: 2, avenue: 3, arterial: 4, freeway: 5 } as const;

/** What a building does, which decides who may build it and how it is drawn. */
export type BuildingCategory =
	| "residential"
	| "commercial"
	| "industrial"
	| "mixed"
	| "education"
	| "health"
	| "power"
	| "water"
	| "park"
	| "port"
	| "waste"
	| "transport";

/**
 * What one operating building contributes or consumes at full service. Electricity is in kW of
 * average load, water in m³ a day, housing in residents, jobs in positions, education in
 * pupils, and care in units of each kind treated a month at full staffing.
 */
export interface Capabilities {
	housing?: number;
	/** Households the homes hold: each rents one dwelling, however many of its beds are filled. */
	dwellings?: number;
	/** Floor area of one dwelling in m², which its rent is priced by. */
	dwellingArea?: number;
	jobs?: number;
	/** Buses a depot keeps and services, which bounds the fleets of the lines it runs. */
	busBerths?: number;
	electricityProduction?: number;
	waterProduction?: number;
	/** What a storage tank holds full, in m³, to give back when its network runs short. */
	waterStorage?: number;
	electricityDemand?: number;
	/** Collection trucks a depot runs, each collecting `TRUCK_TONNES_PER_DAY`. */
	wasteTrucks?: number;
	/** Tonnes of waste a landfill or dump holds before it is full. */
	wasteFill?: number;
	/** What burying or sorting a tonne costs its owner to run, in currency units, on top of upkeep. */
	wastePerTonne?: number;
	/** Tonnes a day a sorting and recycling plant can sort. */
	wasteSorting?: number;
	/** Share of what a sorting plant takes that it sells as materials; the rest goes to a landfill. */
	wasteDiverted?: number;
	/**
	 * Tonnes a day an incinerator can burn; its power and smoke follow the share of this it
	 * burns, and its ash goes on to a landfill or dump.
	 */
	wasteBurning?: number;
	waterDemand?: number;
	education?: number;
	/** Students a higher institute teaches across every year of its programmes. */
	higherEducation?: number;
	/** Primary visits a month: consultations, prenatal checks, rehabilitation, small procedures. */
	primaryCare?: number;
	/** Emergency episodes a month. */
	emergencyCare?: number;
	/** Imaging and laboratory diagnostics a month. */
	diagnostics?: number;
	/** Staffed hospital bed-days a month, deliveries included. */
	beds?: number;
	/** Operations a month. */
	operations?: number;
	/** Intensive-care days a month. */
	intensiveCare?: number;
	/** Currency of medicines and consumables a month at full capacity, spent as care is given. */
	careSupplies?: number;
	/** Residents whose open space the building provides. */
	recreation?: number;
	/** Exported output per worker a month, paid by the external market to the businesses. */
	exportsPerWorker?: number;
	/**
	 * Share of its production that follows the sun: its rated output is its mean over a normal
	 * year, and this share of it rises and falls with each month's irradiance.
	 */
	sunlight?: number;
	/** Extra kW of load for each °C a month's mean temperature is above the cooling base. */
	cooling?: number;
	/** Mbps of peak-hour backbone capacity a point of presence adds to its network. */
	internetProduction?: number;
	/** Mbps of peak-hour traffic: per household for homes, per job for workplaces. */
	internetDemand?: number;
	/** m³ a day of gas a field or plant feeds into its network. */
	gasProduction?: number;
	/** m³ a day of collected wastewater a treatment work treats on its sewer network. */
	wastewaterTreatment?: number;
	/** m³ a day of sewage a lift station pumps up to its network's outfall from ground below it. */
	wastewaterLift?: number;
	/**
	 * Price a kWh its owner pays the region for what a grid contract delivers; such a source runs
	 * after cheaper ones and before diesel.
	 */
	electricityPrice?: number;
	/** m³ of gas a plant burns for each kWh it delivers, bought from the region with its supply. */
	gasPerKWh?: number;
	/** m³ a day of gas for cooking, hot water and industrial process heat, all year. */
	gasDemand?: number;
	/** Extra m³ a day of gas, or its heat as power off the mains, for each °C below the heating base. */
	heating?: number;
	/** Science laboratories, which the sciences and biology tracks teach in. */
	laboratories?: number;
	/** Computer labs, which the computing track teaches in. */
	computerLabs?: number;
	/** Workshops, which the electrical, mechanical and construction tracks teach in. */
	workshops?: number;
	/**
	 * Kilograms of fine particles (PM2.5) a day at full operation, from its own processes and
	 * heating; fuel burned in engines and generators is counted from the litres instead.
	 */
	pm25?: number;
	/** Kilograms of nitrogen oxides a day at full operation, on the same terms as `pm25`. */
	nox?: number;
	/** Sound power level in dB(A) at full operation; a quiet building leaves it out. */
	soundPower?: number;
}

/**
 * The ground a building needs under and beside its footprint, in metres above sea level. A type
 * without a requirement takes any ground its footprint fits on.
 */
export interface SiteRequirements {
	/** Most metres between the footprint's lowest and highest tile. */
	maxSlope?: number;
	/** Lowest height any footprint tile may stand at. */
	minElevation?: number;
	/** Highest height any footprint tile may stand at. */
	maxElevation?: number;
	/** A tile beside the footprint must be sea, for ships to berth. */
	coastal?: boolean;
	/** A tile beside the footprint must be water of any kind: sea, river or lake. */
	waterside?: boolean;
	/**
	 * kPa the building presses on the ground. Where the weakest soil under the footprint bears
	 * less, construction pays for deep foundations by that soil's cost per m².
	 */
	load?: number;
}

/** A building type: its look, its physical footprint, who builds it and what it can do. */
export interface BuildingType {
	id: string;
	name: string;
	/** The short text the top-down renderer writes on the footprint. */
	label: string;
	category: BuildingCategory;
	width: number;
	height: number;
	/** Paid to the external market when construction starts. */
	constructionCost: number;
	/** Days from approval to operation. */
	constructionDays: number;
	/** Paid every month by the owner while the building stands. */
	monthlyUpkeep: number;
	/**
	 * `zone` types are built by private developers on zoned land the zone allows; `government`
	 * types are placed by a government with the power the category needs; `firm` types are built
	 * and run by a firm, which owns them and charges for what they give.
	 */
	developer: "zone" | "government" | "firm";
	/** The zones a private developer may raise this type on. */
	zones?: ReadonlyArray<Zone>;
	site?: SiteRequirements;
	/**
	 * Technology ids new construction of this type needs available; a type that names none can
	 * always be built.
	 */
	requires?: ReadonlyArray<string>;
	/**
	 * Where a water producer draws from: a `well` from the deepest aquifer under the map, an
	 * `intake` from the water beside it, the estuary when that is sea and the river otherwise, and
	 * an `aqueduct` from the province, only while a bulk-water agreement is in force.
	 */
	waterSource?: "well" | "intake" | "aqueduct";
	/**
	 * Whether a sewer network reaching it discharges through it into the water beside it; a
	 * network with no such work has nowhere to send what it collects.
	 */
	outfall?: boolean;
	/** For a sewage treatment work, the share of each load it removes from what it treats. */
	treatment?: { bod: number; nitrogen: number };
	/** Whether it smells to the land round it, lowering what homes and shops there are worth. */
	odour?: boolean;
	/** Whether rain through the waste it holds leaches nitrogen into the ground below, unlined. */
	leaches?: boolean;
	/**
	 * For a work on a river bank, the share of the oxygen demand the city added that it takes out
	 * of the water passing each stretch, and how many stretches from its own downstream it works.
	 */
	riverCleaning?: { removes: number; reaches: number };
	/**
	 * For a rubbish barrier on a river bank, how many stretches its crew tends: its own and the
	 * ones just above it, whose rubbish the current brings to the barrier.
	 */
	catchesRubbish?: number;
	/**
	 * For a reception station, what its trunk main costs a metre, buried from the map's edge to
	 * the station and paid with it.
	 */
	trunkCostPerMeter?: number;
	/**
	 * `major` for a large work that build lists show apart from everyday buildings and that feeds
	 * every line along its edge; absent is everyday.
	 */
	scale?: "major";
	/**
	 * The type this building grows into on its own site, built while it keeps working at its
	 * own output; a type named here is reached only by growing into it, never placed new.
	 */
	expansion?: string;
	/**
	 * What an extractor takes from a deposit of `resource` under its footprint, per day at full
	 * service; it must stand over a deposit the game has revealed.
	 */
	extracts?: { resource: string; perDay: number };
	/** Storeys above ground, which a zone's density tier caps; 1 when unstated. */
	floors?: number;
	/**
	 * Shares of its jobs that need each qualification, the rest needing none. A post pays the
	 * wage of the qualification it uses, so better jobs, not schools alone, raise incomes.
	 */
	posts?: Readonly<Record<string, number>>;
	/** Residents the city needs before a government may start one. */
	minimumPopulation?: number;
	/** The higher-education programmes its `higherEducation` seats teach, split by their shares. */
	teaches?: ReadonlyArray<string>;
	capabilities: Capabilities;
}

/** Shops and the shops of mixed buildings: tills and stock, a third of it needing secondary school. */
const SHOP_POSTS: Readonly<Record<string, number>> = { secondary: 0.3 };

/** Offices: clerks, programmers from the computing track, technicians and a few graduates. */
const OFFICE_POSTS: Readonly<Record<string, number>> = {
	secondary: 0.35,
	"secondary-computing": 0.2,
	technician: 0.15,
	professional: 0.1,
	"computing-graduate": 0.05,
};

/**
 * Office towers and skyscrapers, where firms keep their head offices: about a third of the posts
 * need a degree, research and analytics among them, so these jobs keep a city's middle classes.
 */
const OFFICE_TOWER_POSTS: Readonly<Record<string, number>> = {
	secondary: 0.28,
	scientist: 0.02,
	"secondary-computing": 0.15,
	technician: 0.15,
	professional: 0.15,
	"computing-graduate": 0.1,
	engineer: 0.05,
};

/** Workshops and factories: machinists, electricians and technicians beside unqualified hands. */
const INDUSTRY_POSTS: Readonly<Record<string, number>> = {
	secondary: 0.15,
	"secondary-mechanical": 0.2,
	"secondary-electrical": 0.1,
	technician: 0.1,
};

/** Factories: industry's posts with a few engineers running the plant and chemists checking it. */
const HEAVY_INDUSTRY_POSTS: Readonly<Record<string, number>> = {
	...INDUSTRY_POSTS,
	secondary: 0.14,
	scientist: 0.01,
	technician: 0.1,
	engineer: 0.05,
};

/** Pits and dredgers: machine operators from the mechanical track. */
const EXTRACTION_POSTS: Readonly<Record<string, number>> = { "secondary-mechanical": 0.3 };

/** Power plants: electricians, technicians and the engineers who run them. */
const POWER_POSTS: Readonly<Record<string, number>> = {
	"secondary-electrical": 0.45,
	technician: 0.45,
	engineer: 0.1,
};

/** Pumps and wells: mechanics, technicians and the engineers who run them. */
const WATER_POSTS: Readonly<Record<string, number>> = {
	"secondary-mechanical": 0.45,
	technician: 0.45,
	engineer: 0.1,
};

/** The port: clerks, crane and machine operators, and a few technicians. */
const PORT_POSTS: Readonly<Record<string, number>> = {
	secondary: 0.3,
	"secondary-mechanical": 0.15,
	technician: 0.05,
};

/** Every building type, keyed by id. */
export const BUILDING_TYPES: Readonly<Record<string, BuildingType>> = {
	house: {
		id: "house",
		name: "Detached house",
		label: "R",
		category: "residential",
		width: 2,
		height: 2,
		constructionCost: 18_000,
		constructionDays: 10,
		monthlyUpkeep: 40,
		floors: 2,
		developer: "zone",
		zones: [ZONE.residential],
		site: { load: 40, maxSlope: 2 },
		capabilities: {
			housing: 6,
			dwellings: 2,
			dwellingArea: 110,
			electricityDemand: 0.9,
			waterDemand: 1.2,
			cooling: 0.4,
			internetDemand: 2.4,
			gasDemand: 0.6,
			heating: 0.3,
			pm25: 0.002,
		},
	},
	apartments: {
		id: "apartments",
		name: "Apartment block",
		label: "R",
		category: "residential",
		width: 3,
		height: 3,
		constructionCost: 140_000,
		constructionDays: 40,
		monthlyUpkeep: 300,
		floors: 3,
		developer: "zone",
		zones: [ZONE.residential],
		site: { load: 100, maxSlope: 1 },
		capabilities: {
			housing: 60,
			dwellings: 24,
			dwellingArea: 62,
			electricityDemand: 8.5,
			waterDemand: 10,
			cooling: 3,
			internetDemand: 24,
			gasDemand: 6,
			heating: 3,
			pm25: 0.02,
		},
	},
	shop: {
		id: "shop",
		name: "Corner shop",
		label: "C",
		category: "commercial",
		width: 2,
		height: 2,
		constructionCost: 22_000,
		constructionDays: 12,
		monthlyUpkeep: 120,
		floors: 1,
		developer: "zone",
		zones: [ZONE.commercial],
		site: { maxSlope: 2 },
		posts: SHOP_POSTS,
		capabilities: {
			jobs: 8,
			electricityDemand: 5,
			waterDemand: 1,
			cooling: 1,
			internetDemand: 2.4,
			heating: 0.2,
		},
	},
	offices: {
		id: "offices",
		name: "Office block",
		label: "C",
		category: "commercial",
		width: 3,
		height: 3,
		constructionCost: 120_000,
		constructionDays: 35,
		monthlyUpkeep: 500,
		floors: 3,
		developer: "zone",
		zones: [ZONE.commercial],
		site: { load: 100, maxSlope: 1 },
		posts: OFFICE_POSTS,
		capabilities: {
			jobs: 45,
			electricityDemand: 30,
			waterDemand: 4,
			cooling: 5,
			internetDemand: 13.5,
			heating: 0.9,
		},
	},
	mixedUse: {
		id: "mixedUse",
		name: "Mixed-use building",
		label: "R+C",
		category: "mixed",
		width: 3,
		height: 3,
		constructionCost: 110_000,
		constructionDays: 35,
		monthlyUpkeep: 280,
		floors: 3,
		developer: "zone",
		zones: [ZONE.mixed],
		site: { load: 100, maxSlope: 1 },
		posts: SHOP_POSTS,
		capabilities: {
			housing: 30,
			dwellings: 12,
			dwellingArea: 65,
			jobs: 12,
			electricityDemand: 11,
			waterDemand: 7,
			cooling: 3,
			internetDemand: 15.6,
			gasDemand: 3,
			heating: 1.7,
			pm25: 0.01,
		},
	},
	workshop: {
		id: "workshop",
		name: "Workshop",
		label: "I",
		category: "industrial",
		width: 3,
		height: 3,
		constructionCost: 60_000,
		constructionDays: 20,
		monthlyUpkeep: 300,
		floors: 1,
		developer: "zone",
		zones: [ZONE.industrial],
		site: { maxSlope: 2 },
		posts: INDUSTRY_POSTS,
		capabilities: {
			jobs: 20,
			electricityDemand: 40,
			waterDemand: 6,
			exportsPerWorker: 1_900,
			internetDemand: 2,
			gasDemand: 4,
			heating: 0.4,
			pm25: 0.3,
			nox: 1.5,
			soundPower: 92,
		},
	},
	factory: {
		id: "factory",
		name: "Factory",
		label: "I",
		category: "industrial",
		width: 4,
		height: 4,
		constructionCost: 220_000,
		constructionDays: 45,
		monthlyUpkeep: 900,
		floors: 2,
		developer: "zone",
		zones: [ZONE.industrial],
		site: { load: 100, maxSlope: 1 },
		posts: HEAVY_INDUSTRY_POSTS,
		capabilities: {
			jobs: 60,
			electricityDemand: 150,
			waterDemand: 20,
			exportsPerWorker: 2_100,
			internetDemand: 6,
			gasDemand: 12,
			heating: 1.2,
			pm25: 1.2,
			nox: 6,
			soundPower: 100,
		},
	},
	midrise: {
		id: "midrise",
		name: "Mid-rise apartments",
		label: "R",
		category: "residential",
		width: 3,
		height: 3,
		constructionCost: 420_000,
		constructionDays: 120,
		monthlyUpkeep: 900,
		floors: 7,
		developer: "zone",
		zones: [ZONE.residential],
		site: { load: 90, maxSlope: 1 },
		capabilities: {
			housing: 140,
			dwellings: 56,
			dwellingArea: 62,
			electricityDemand: 21,
			waterDemand: 23,
			cooling: 7,
			internetDemand: 56,
			gasDemand: 14,
			heating: 7,
			pm25: 0.047,
		},
	},
	highrise: {
		id: "highrise",
		name: "High-rise apartments",
		label: "R",
		category: "residential",
		width: 4,
		height: 4,
		constructionCost: 1_600_000,
		constructionDays: 300,
		monthlyUpkeep: 2600,
		floors: 16,
		developer: "zone",
		zones: [ZONE.residential],
		site: { load: 200, maxSlope: 1 },
		capabilities: {
			housing: 400,
			dwellings: 160,
			dwellingArea: 62,
			electricityDemand: 64,
			waterDemand: 65,
			cooling: 20,
			internetDemand: 160,
			gasDemand: 40,
			heating: 20,
			pm25: 0.13,
		},
	},
	residentialTower: {
		id: "residentialTower",
		name: "Residential tower",
		label: "R",
		category: "residential",
		width: 4,
		height: 4,
		constructionCost: 4_200_000,
		constructionDays: 600,
		monthlyUpkeep: 6000,
		floors: 35,
		developer: "zone",
		zones: [ZONE.residential],
		site: { load: 420, maxSlope: 1 },
		capabilities: {
			housing: 800,
			dwellings: 320,
			dwellingArea: 62,
			electricityDemand: 144,
			waterDemand: 130,
			cooling: 40,
			internetDemand: 320,
			gasDemand: 80,
			heating: 40,
			pm25: 0.27,
		},
	},
	officeBuilding: {
		id: "officeBuilding",
		name: "Office building",
		label: "C",
		category: "commercial",
		width: 3,
		height: 3,
		constructionCost: 450_000,
		constructionDays: 130,
		monthlyUpkeep: 1600,
		floors: 8,
		developer: "zone",
		zones: [ZONE.commercial],
		site: { load: 100, maxSlope: 1 },
		posts: OFFICE_POSTS,
		capabilities: {
			jobs: 140,
			electricityDemand: 98,
			waterDemand: 12,
			cooling: 15,
			internetDemand: 42,
			heating: 2.8,
		},
	},
	officeTower: {
		id: "officeTower",
		name: "Office tower",
		label: "C",
		category: "commercial",
		width: 4,
		height: 4,
		constructionCost: 2_000_000,
		constructionDays: 320,
		monthlyUpkeep: 5500,
		floors: 18,
		developer: "zone",
		zones: [ZONE.commercial],
		site: { load: 220, maxSlope: 1 },
		posts: OFFICE_TOWER_POSTS,
		capabilities: {
			jobs: 520,
			electricityDemand: 390,
			waterDemand: 42,
			cooling: 55,
			internetDemand: 156,
			heating: 10.4,
		},
	},
	officeSkyscraper: {
		id: "officeSkyscraper",
		name: "Office skyscraper",
		label: "C",
		category: "commercial",
		width: 4,
		height: 4,
		constructionCost: 5_500_000,
		constructionDays: 640,
		monthlyUpkeep: 13000,
		floors: 40,
		developer: "zone",
		zones: [ZONE.commercial],
		site: { load: 450, maxSlope: 1 },
		posts: OFFICE_TOWER_POSTS,
		capabilities: {
			jobs: 1_200,
			electricityDemand: 960,
			waterDemand: 95,
			cooling: 125,
			internetDemand: 360,
			heating: 24,
		},
	},
	mixedMidrise: {
		id: "mixedMidrise",
		name: "Mid-rise mixed-use building",
		label: "R+C",
		category: "mixed",
		width: 3,
		height: 3,
		constructionCost: 380_000,
		constructionDays: 110,
		monthlyUpkeep: 800,
		floors: 7,
		developer: "zone",
		zones: [ZONE.mixed],
		site: { load: 90, maxSlope: 1 },
		posts: SHOP_POSTS,
		capabilities: {
			housing: 100,
			dwellings: 40,
			dwellingArea: 65,
			jobs: 30,
			electricityDemand: 36,
			waterDemand: 18,
			cooling: 7,
			internetDemand: 49,
			gasDemand: 10,
			heating: 5.6,
			pm25: 0.033,
		},
	},
	mixedTower: {
		id: "mixedTower",
		name: "Mixed-use tower",
		label: "R+C",
		category: "mixed",
		width: 4,
		height: 4,
		constructionCost: 1_500_000,
		constructionDays: 290,
		monthlyUpkeep: 2500,
		floors: 15,
		developer: "zone",
		zones: [ZONE.mixed],
		site: { load: 190, maxSlope: 1 },
		posts: SHOP_POSTS,
		capabilities: {
			housing: 300,
			dwellings: 120,
			dwellingArea: 65,
			jobs: 80,
			electricityDemand: 108,
			waterDemand: 50,
			cooling: 18,
			internetDemand: 144,
			gasDemand: 30,
			heating: 16.6,
			pm25: 0.1,
		},
	},
	mixedSkyscraper: {
		id: "mixedSkyscraper",
		name: "Mixed-use skyscraper",
		label: "R+C",
		category: "mixed",
		width: 4,
		height: 4,
		constructionCost: 3_600_000,
		constructionDays: 560,
		monthlyUpkeep: 5200,
		floors: 30,
		developer: "zone",
		zones: [ZONE.mixed],
		site: { load: 360, maxSlope: 1 },
		posts: SHOP_POSTS,
		capabilities: {
			housing: 600,
			dwellings: 240,
			dwellingArea: 65,
			jobs: 150,
			electricityDemand: 228,
			waterDemand: 100,
			cooling: 36,
			internetDemand: 285,
			gasDemand: 60,
			heating: 33,
			pm25: 0.2,
		},
	},
	industrialLoft: {
		id: "industrialLoft",
		name: "Industrial loft",
		label: "I",
		category: "industrial",
		width: 3,
		height: 3,
		constructionCost: 260_000,
		constructionDays: 90,
		monthlyUpkeep: 1100,
		floors: 5,
		developer: "zone",
		zones: [ZONE.industrial],
		site: { load: 120, maxSlope: 1 },
		posts: INDUSTRY_POSTS,
		capabilities: {
			jobs: 90,
			electricityDemand: 160,
			waterDemand: 20,
			exportsPerWorker: 2_000,
			internetDemand: 9,
			gasDemand: 18,
			heating: 1.8,
			pm25: 1.3,
			nox: 6.8,
			soundPower: 96,
		},
	},
	verticalFactory: {
		id: "verticalFactory",
		name: "Vertical factory",
		label: "I",
		category: "industrial",
		width: 4,
		height: 4,
		constructionCost: 1_100_000,
		constructionDays: 240,
		monthlyUpkeep: 3600,
		floors: 12,
		developer: "zone",
		zones: [ZONE.industrial],
		site: { load: 260, maxSlope: 1 },
		posts: HEAVY_INDUSTRY_POSTS,
		capabilities: {
			jobs: 300,
			electricityDemand: 520,
			waterDemand: 60,
			exportsPerWorker: 2_200,
			internetDemand: 30,
			gasDemand: 60,
			heating: 6,
			pm25: 6,
			nox: 30,
			soundPower: 104,
		},
	},
	school: {
		id: "school",
		name: "School",
		label: "EDU",
		category: "education",
		width: 4,
		height: 3,
		constructionCost: 90_000,
		constructionDays: 0,
		monthlyUpkeep: 4_000,
		developer: "government",
		site: { maxSlope: 2 },
		capabilities: {
			jobs: 18,
			education: 300,
			laboratories: 1,
			computerLabs: 1,
			electricityDemand: 8,
			waterDemand: 4,
			internetDemand: 5.4,
			heating: 0.4,
		},
	},
	technicalSchool: {
		id: "technicalSchool",
		name: "Technical school",
		label: "TEC",
		category: "education",
		width: 4,
		height: 3,
		constructionCost: 140_000,
		constructionDays: 0,
		monthlyUpkeep: 6_000,
		developer: "government",
		site: { maxSlope: 2 },
		capabilities: {
			jobs: 22,
			education: 240,
			laboratories: 1,
			computerLabs: 1,
			workshops: 4,
			electricityDemand: 15,
			waterDemand: 4,
			internetDemand: 6.6,
			heating: 0.4,
		},
	},
	institute: {
		id: "institute",
		name: "Higher institute",
		label: "IS",
		category: "education",
		width: 5,
		height: 4,
		constructionCost: 280_000,
		constructionDays: 0,
		monthlyUpkeep: 9_000,
		developer: "government",
		site: { maxSlope: 2 },
		teaches: ["teacher-training", "nursing", "higher-technician"],
		capabilities: {
			jobs: 45,
			higherEducation: 900,
			electricityDemand: 16,
			waterDemand: 6,
			internetDemand: 9,
			heating: 0.6,
		},
	},
	university: {
		id: "university",
		name: "National university",
		label: "UN",
		category: "education",
		width: 7,
		height: 5,
		constructionCost: 2_400_000,
		constructionDays: 0,
		monthlyUpkeep: 38_000,
		developer: "government",
		site: { maxSlope: 2 },
		teaches: ["engineering", "economics-law", "computing", "exact-sciences"],
		capabilities: {
			jobs: 210,
			higherEducation: 3_000,
			electricityDemand: 60,
			waterDemand: 18,
			internetDemand: 40,
			heating: 2,
		},
	},
	privateUniversity: {
		id: "privateUniversity",
		name: "Private university",
		label: "UP",
		category: "education",
		width: 6,
		height: 4,
		constructionCost: 1_800_000,
		constructionDays: 0,
		monthlyUpkeep: 26_000,
		developer: "firm",
		site: { maxSlope: 2 },
		teaches: ["economics-law", "computing", "medicine"],
		capabilities: {
			jobs: 150,
			higherEducation: 2_000,
			electricityDemand: 45,
			waterDemand: 12,
			internetDemand: 30,
			heating: 1.4,
		},
	},
	medicalSchool: {
		id: "medicalSchool",
		name: "Faculty of medicine",
		label: "MED",
		category: "education",
		width: 5,
		height: 4,
		constructionCost: 1_600_000,
		constructionDays: 0,
		monthlyUpkeep: 24_000,
		developer: "government",
		site: { maxSlope: 2 },
		teaches: ["medicine"],
		capabilities: {
			jobs: 120,
			higherEducation: 1_200,
			electricityDemand: 40,
			waterDemand: 12,
			internetDemand: 20,
			heating: 1.2,
		},
	},
	"bus-depot": {
		id: "bus-depot",
		name: "Bus depot",
		label: "B",
		category: "transport",
		width: 3,
		height: 4,
		constructionCost: 400_000,
		constructionDays: 0,
		monthlyUpkeep: 2_000,
		developer: "government",
		site: { maxSlope: 2 },
		capabilities: {
			jobs: 12,
			busBerths: 40,
			electricityDemand: 15,
			waterDemand: 2,
			internetDemand: 1,
			heating: 0.2,
		},
	},
	clinic: {
		id: "clinic",
		name: "Health post",
		label: "+",
		category: "health",
		width: 3,
		height: 3,
		constructionCost: 70_000,
		constructionDays: 0,
		monthlyUpkeep: 800,
		developer: "government",
		site: { maxSlope: 2 },
		capabilities: {
			jobs: 6,
			primaryCare: 600,
			careSupplies: 2_500,
			electricityDemand: 8,
			waterDemand: 1,
			cooling: 1,
			internetDemand: 1.8,
			heating: 0.1,
		},
	},
	healthCentre: {
		id: "healthCentre",
		name: "Health centre",
		label: "H",
		category: "health",
		width: 3,
		height: 3,
		constructionCost: 400_000,
		constructionDays: 60,
		monthlyUpkeep: 3_000,
		developer: "government",
		site: { maxSlope: 2 },
		capabilities: {
			jobs: 30,
			primaryCare: 4_000,
			careSupplies: 37_000,
			electricityDemand: 40,
			waterDemand: 6,
			cooling: 4,
			internetDemand: 9,
			heating: 0.6,
		},
	},
	emergencyDepartment: {
		id: "emergencyDepartment",
		name: "Emergency department",
		label: "ER",
		category: "health",
		width: 3,
		height: 3,
		constructionCost: 600_000,
		constructionDays: 90,
		monthlyUpkeep: 3_000,
		developer: "government",
		site: { maxSlope: 2 },
		capabilities: {
			jobs: 38,
			emergencyCare: 1_000,
			careSupplies: 18_000,
			electricityDemand: 60,
			waterDemand: 8,
			cooling: 5,
			internetDemand: 11,
			heating: 0.8,
		},
	},
	diagnosticCentre: {
		id: "diagnosticCentre",
		name: "Imaging and laboratory",
		label: "LAB",
		category: "health",
		width: 3,
		height: 3,
		constructionCost: 900_000,
		constructionDays: 120,
		monthlyUpkeep: 4_000,
		developer: "government",
		site: { maxSlope: 1 },
		capabilities: {
			jobs: 22,
			diagnostics: 6_000,
			careSupplies: 16_000,
			electricityDemand: 120,
			waterDemand: 4,
			cooling: 8,
			internetDemand: 14,
			heating: 0.6,
		},
	},
	ward: {
		id: "ward",
		name: "Hospital ward",
		label: "BEDS",
		category: "health",
		width: 4,
		height: 4,
		constructionCost: 1_200_000,
		constructionDays: 150,
		monthlyUpkeep: 6_000,
		developer: "government",
		site: { maxSlope: 1 },
		capabilities: {
			jobs: 76,
			beds: 1_040,
			careSupplies: 6_000,
			electricityDemand: 90,
			waterDemand: 20,
			cooling: 8,
			internetDemand: 10,
			heating: 1.5,
		},
	},
	operatingTheatres: {
		id: "operatingTheatres",
		name: "Operating theatres",
		label: "OR",
		category: "health",
		width: 3,
		height: 3,
		constructionCost: 1_500_000,
		constructionDays: 180,
		monthlyUpkeep: 6_000,
		developer: "government",
		site: { maxSlope: 1 },
		capabilities: {
			jobs: 24,
			operations: 200,
			careSupplies: 73_000,
			electricityDemand: 110,
			waterDemand: 10,
			cooling: 8,
			internetDemand: 8,
			heating: 0.8,
		},
	},
	intensiveCareUnit: {
		id: "intensiveCareUnit",
		name: "Intensive care unit",
		label: "ICU",
		category: "health",
		width: 3,
		height: 3,
		constructionCost: 1_200_000,
		constructionDays: 150,
		monthlyUpkeep: 5_000,
		developer: "government",
		site: { maxSlope: 1 },
		capabilities: {
			jobs: 34,
			intensiveCare: 210,
			careSupplies: 32_000,
			electricityDemand: 100,
			waterDemand: 8,
			cooling: 8,
			internetDemand: 8,
			heating: 0.8,
		},
	},
	generator: {
		id: "generator",
		name: "Diesel generator",
		label: "PWR",
		category: "power",
		width: 2,
		height: 2,
		constructionCost: 15_000,
		constructionDays: 0,
		monthlyUpkeep: 1_800,
		developer: "government",
		requires: ["diesel-generation"],
		site: { maxSlope: 2 },
		posts: POWER_POSTS,
		capabilities: { jobs: 2, electricityProduction: 400, internetDemand: 0.2, soundPower: 105 },
	},
	solar: {
		id: "solar",
		name: "Solar farm",
		label: "PWR",
		category: "power",
		width: 4,
		height: 4,
		constructionCost: 330_000,
		constructionDays: 0,
		monthlyUpkeep: 130,
		developer: "government",
		requires: ["crystalline-pv"],
		site: { maxSlope: 2 },
		posts: POWER_POSTS,
		capabilities: { jobs: 1, electricityProduction: 60, sunlight: 1, internetDemand: 0.1 },
	},
	gridContractSmall: {
		id: "gridContractSmall",
		name: "Grid contract S",
		label: "GRD",
		category: "power",
		width: 4,
		height: 4,
		constructionCost: 150_000,
		constructionDays: 30,
		monthlyUpkeep: 20_000,
		developer: "government",
		site: { maxSlope: 2 },
		posts: POWER_POSTS,
		scale: "major",
		capabilities: {
			jobs: 2,
			electricityProduction: 10_000,
			electricityPrice: 0.14,
			internetDemand: 0.2,
			soundPower: 85,
		},
	},
	gridContractMedium: {
		id: "gridContractMedium",
		name: "Grid contract M",
		label: "GRD",
		category: "power",
		width: 8,
		height: 8,
		constructionCost: 1_500_000,
		constructionDays: 60,
		monthlyUpkeep: 200_000,
		developer: "government",
		site: { maxSlope: 2 },
		posts: POWER_POSTS,
		scale: "major",
		minimumPopulation: 30_000,
		capabilities: {
			jobs: 6,
			electricityProduction: 100_000,
			electricityPrice: 0.12,
			internetDemand: 0.5,
			soundPower: 90,
		},
	},
	gasTurbine: {
		id: "gasTurbine",
		name: "Gas turbine",
		label: "GAS",
		category: "power",
		width: 12,
		height: 12,
		constructionCost: 55_000_000,
		constructionDays: 180,
		monthlyUpkeep: 230_000,
		developer: "government",
		site: { maxSlope: 2 },
		posts: POWER_POSTS,
		scale: "major",
		capabilities: {
			jobs: 15,
			electricityProduction: 50_000,
			gasPerKWh: 0.276,
			internetDemand: 1,
			nox: 40,
			soundPower: 110,
		},
	},
	combinedCyclePlant: {
		id: "combinedCyclePlant",
		name: "Combined-cycle gas plant",
		label: "GAS",
		category: "power",
		width: 32,
		height: 32,
		constructionCost: 900_000_000,
		constructionDays: 360,
		monthlyUpkeep: 1_500_000,
		developer: "government",
		site: { maxSlope: 2 },
		posts: POWER_POSTS,
		scale: "major",
		capabilities: {
			jobs: 50,
			electricityProduction: 500_000,
			gasPerKWh: 0.167,
			internetDemand: 2,
			nox: 150,
			soundPower: 110,
		},
	},
	gridContractLarge: {
		id: "gridContractLarge",
		name: "Grid contract L",
		label: "GRD",
		category: "power",
		width: 15,
		height: 15,
		constructionCost: 12_000_000,
		constructionDays: 120,
		monthlyUpkeep: 2_000_000,
		developer: "government",
		requires: ["regional-interconnection"],
		site: { maxSlope: 2 },
		posts: POWER_POSTS,
		scale: "major",
		capabilities: {
			jobs: 20,
			electricityProduction: 1_000_000,
			electricityPrice: 0.1,
			internetDemand: 1,
			soundPower: 95,
		},
	},
	solarPark: {
		id: "solarPark",
		name: "Large solar farm",
		label: "SUN",
		category: "power",
		width: 78,
		height: 78,
		constructionCost: 550_000_000,
		constructionDays: 270,
		monthlyUpkeep: 220_000,
		developer: "government",
		requires: ["crystalline-pv"],
		site: { maxSlope: 2 },
		posts: POWER_POSTS,
		scale: "major",
		capabilities: { jobs: 30, electricityProduction: 100_000, sunlight: 1, internetDemand: 1 },
	},
	waterPump: {
		id: "waterPump",
		name: "Water pump",
		label: "WTR",
		category: "water",
		width: 2,
		height: 2,
		constructionCost: 12_000,
		constructionDays: 0,
		monthlyUpkeep: 600,
		developer: "government",
		requires: ["fixed-speed-pumping"],
		site: { maxSlope: 4, waterside: true },
		waterSource: "intake",
		posts: WATER_POSTS,
		capabilities: {
			jobs: 2,
			waterProduction: 150,
			electricityDemand: 15,
			internetDemand: 0.2,
			soundPower: 90,
		},
	},
	well: {
		id: "well",
		name: "Well",
		label: "WEL",
		category: "water",
		width: 1,
		height: 1,
		constructionCost: 9_000,
		constructionDays: 0,
		monthlyUpkeep: 300,
		developer: "government",
		requires: ["fixed-speed-pumping"],
		site: { maxSlope: 4 },
		waterSource: "well",
		posts: WATER_POSTS,
		capabilities: { jobs: 1, waterProduction: 80, electricityDemand: 2, internetDemand: 0.1 },
	},
	wellField: {
		id: "wellField",
		name: "Well field",
		label: "WFD",
		category: "water",
		width: 4,
		height: 4,
		constructionCost: 250_000,
		constructionDays: 120,
		monthlyUpkeep: 3_000,
		developer: "government",
		requires: ["fixed-speed-pumping"],
		site: { maxSlope: 4 },
		waterSource: "well",
		posts: WATER_POSTS,
		capabilities: { jobs: 2, waterProduction: 1_000, electricityDemand: 25, internetDemand: 0.2 },
	},
	riverAerator: {
		id: "riverAerator",
		name: "River aeration barge",
		label: "AER",
		category: "water",
		width: 2,
		height: 2,
		constructionCost: 80_000,
		constructionDays: 30,
		monthlyUpkeep: 2_000,
		developer: "government",
		site: { maxSlope: 4, waterside: true },
		riverCleaning: { removes: 0.1, reaches: 5 },
		capabilities: { jobs: 1, electricityDemand: 30, internetDemand: 0.1 },
	},
	riverBarrier: {
		id: "riverBarrier",
		name: "Rubbish barrier",
		label: "BAR",
		category: "water",
		width: 2,
		height: 2,
		constructionCost: 25_000,
		constructionDays: 14,
		monthlyUpkeep: 1_000,
		developer: "government",
		site: { maxSlope: 4, waterside: true },
		catchesRubbish: 3,
		capabilities: { jobs: 2 },
	},
	riverWetland: {
		id: "riverWetland",
		name: "Bank wetland",
		label: "WET",
		category: "park",
		width: 10,
		height: 10,
		constructionCost: 120_000,
		constructionDays: 180,
		monthlyUpkeep: 300,
		developer: "government",
		site: { maxSlope: 6, waterside: true },
		riverCleaning: { removes: 0.25, reaches: 1 },
		capabilities: { recreation: 200 },
	},
	waterTank: {
		id: "waterTank",
		name: "Water storage tank",
		label: "TNK",
		category: "water",
		width: 4,
		height: 4,
		constructionCost: 2_000_000,
		constructionDays: 90,
		monthlyUpkeep: 2_000,
		developer: "government",
		requires: ["fixed-speed-pumping"],
		site: { maxSlope: 4 },
		posts: WATER_POSTS,
		capabilities: { jobs: 1, waterStorage: 5_000, internetDemand: 0.1 },
	},
	aqueductStation: {
		id: "aqueductStation",
		name: "Aqueduct reception station",
		label: "AQD",
		category: "water",
		width: 4,
		height: 4,
		constructionCost: 1_000_000,
		constructionDays: 365,
		monthlyUpkeep: 20_000,
		developer: "government",
		requires: ["fixed-speed-pumping"],
		site: { maxSlope: 4 },
		scale: "major",
		waterSource: "aqueduct",
		trunkCostPerMeter: 1_200,
		posts: WATER_POSTS,
		capabilities: { jobs: 4, waterProduction: 50_000, electricityDemand: 208, internetDemand: 0.4 },
	},
	aqueductStationLarge: {
		id: "aqueductStationLarge",
		name: "Aqueduct reception station, large",
		label: "AQD",
		category: "water",
		width: 4,
		height: 4,
		constructionCost: 3_000_000,
		constructionDays: 548,
		monthlyUpkeep: 60_000,
		developer: "government",
		requires: ["fixed-speed-pumping"],
		site: { maxSlope: 4 },
		scale: "major",
		waterSource: "aqueduct",
		trunkCostPerMeter: 3_000,
		posts: WATER_POSTS,
		capabilities: {
			jobs: 8,
			waterProduction: 200_000,
			electricityDemand: 833,
			internetDemand: 0.8,
		},
	},
	sewageOutfall: {
		id: "sewageOutfall",
		name: "Sewage outfall",
		label: "OUT",
		category: "water",
		width: 2,
		height: 2,
		constructionCost: 60_000,
		constructionDays: 60,
		monthlyUpkeep: 500,
		developer: "government",
		site: { maxSlope: 4, waterside: true },
		outfall: true,
		posts: WATER_POSTS,
		capabilities: { jobs: 1 },
	},
	liftStation: {
		id: "liftStation",
		name: "Sewage lift station",
		label: "LFT",
		category: "water",
		width: 2,
		height: 2,
		constructionCost: 200_000,
		constructionDays: 90,
		monthlyUpkeep: 3_000,
		developer: "government",
		site: { maxSlope: 4 },
		posts: WATER_POSTS,
		capabilities: { jobs: 2, wastewaterLift: 30_000, electricityDemand: 60 },
	},
	sewageLagoons: {
		id: "sewageLagoons",
		name: "Sewage lagoons",
		label: "LAG",
		category: "water",
		width: 12,
		height: 12,
		constructionCost: 350_000,
		constructionDays: 120,
		monthlyUpkeep: 1_500,
		developer: "government",
		site: { maxSlope: 2 },
		odour: true,
		treatment: { bod: 0.8, nitrogen: 0.2 },
		posts: WATER_POSTS,
		capabilities: { jobs: 2, wastewaterTreatment: 1_250 },
	},
	treatmentPlantSmall: {
		id: "treatmentPlantSmall",
		name: "Sewage treatment plant, small",
		label: "STP",
		category: "water",
		width: 4,
		height: 4,
		constructionCost: 6_000_000,
		constructionDays: 270,
		monthlyUpkeep: 15_000,
		developer: "government",
		site: { maxSlope: 4 },
		treatment: { bod: 0.9, nitrogen: 0.3 },
		posts: WATER_POSTS,
		capabilities: {
			jobs: 8,
			wastewaterTreatment: 5_000,
			electricityDemand: 83,
			internetDemand: 0.8,
		},
	},
	treatmentPlant: {
		id: "treatmentPlant",
		name: "Sewage treatment plant",
		label: "STP",
		category: "water",
		width: 8,
		height: 8,
		constructionCost: 50_000_000,
		constructionDays: 548,
		monthlyUpkeep: 110_000,
		developer: "government",
		site: { maxSlope: 4 },
		scale: "major",
		treatment: { bod: 0.9, nitrogen: 0.3 },
		posts: WATER_POSTS,
		capabilities: {
			jobs: 40,
			wastewaterTreatment: 50_000,
			electricityDemand: 833,
			internetDemand: 4.0,
			soundPower: 85,
		},
	},
	treatmentPlantLarge: {
		id: "treatmentPlantLarge",
		name: "Sewage treatment plant, large",
		label: "STP",
		category: "water",
		width: 16,
		height: 16,
		constructionCost: 240_000_000,
		constructionDays: 730,
		monthlyUpkeep: 450_000,
		developer: "government",
		site: { maxSlope: 4 },
		scale: "major",
		treatment: { bod: 0.9, nitrogen: 0.3 },
		posts: WATER_POSTS,
		capabilities: {
			jobs: 150,
			wastewaterTreatment: 250_000,
			electricityDemand: 4_200,
			internetDemand: 15.0,
			soundPower: 88,
		},
	},
	pretreatmentWorks: {
		id: "pretreatmentWorks",
		name: "Pretreatment works and estuary outfall",
		label: "PTW",
		category: "water",
		width: 30,
		height: 30,
		constructionCost: 400_000_000,
		constructionDays: 730,
		monthlyUpkeep: 600_000,
		developer: "government",
		site: { maxSlope: 4, coastal: true },
		scale: "major",
		outfall: true,
		treatment: { bod: 0.3, nitrogen: 0.05 },
		posts: WATER_POSTS,
		capabilities: {
			jobs: 120,
			wastewaterTreatment: 1_000_000,
			electricityDemand: 2_500,
			internetDemand: 12.0,
			soundPower: 88,
		},
	},
	estuaryPlantStarter: {
		id: "estuaryPlantStarter",
		name: "Estuary water plant, starter module",
		label: "WTR",
		category: "water",
		width: 4,
		height: 4,
		constructionCost: 13_000_000,
		constructionDays: 180,
		monthlyUpkeep: 36_000,
		developer: "government",
		requires: ["fixed-speed-pumping"],
		site: { maxSlope: 4, coastal: true },
		scale: "major",
		waterSource: "intake",
		posts: WATER_POSTS,
		capabilities: {
			jobs: 12,
			waterProduction: 10_000,
			electricityDemand: 167,
			internetDemand: 1.2,
			soundPower: 88,
		},
	},
	estuaryPlantSmall: {
		id: "estuaryPlantSmall",
		name: "Estuary water plant, small",
		label: "WTR",
		category: "water",
		width: 6,
		height: 6,
		constructionCost: 25_000_000,
		constructionDays: 365,
		monthlyUpkeep: 73_000,
		developer: "government",
		requires: ["fixed-speed-pumping"],
		site: { maxSlope: 4, coastal: true },
		scale: "major",
		waterSource: "intake",
		posts: WATER_POSTS,
		capabilities: {
			jobs: 25,
			waterProduction: 25_000,
			electricityDemand: 417,
			internetDemand: 2.5,
			soundPower: 88,
		},
	},
	estuaryPlantLarge: {
		id: "estuaryPlantLarge",
		name: "Estuary water plant, large",
		label: "WTR",
		category: "water",
		width: 16,
		height: 16,
		constructionCost: 137_000_000,
		constructionDays: 730,
		monthlyUpkeep: 425_000,
		developer: "government",
		requires: ["fixed-speed-pumping"],
		site: { maxSlope: 4, coastal: true },
		scale: "major",
		waterSource: "intake",
		posts: WATER_POSTS,
		capabilities: {
			jobs: 150,
			waterProduction: 250_000,
			electricityDemand: 4_167,
			internetDemand: 15.0,
			soundPower: 88,
		},
	},
	estuaryWorksFirstStage: {
		id: "estuaryWorksFirstStage",
		name: "Estuary waterworks, first half",
		label: "WTR",
		category: "water",
		width: 30,
		height: 30,
		constructionCost: 200_000_000,
		constructionDays: 730,
		monthlyUpkeep: 600_000,
		developer: "government",
		requires: ["fixed-speed-pumping"],
		site: { maxSlope: 4, coastal: true },
		scale: "major",
		waterSource: "intake",
		expansion: "estuaryWorks",
		posts: WATER_POSTS,
		capabilities: {
			jobs: 200,
			waterProduction: 500_000,
			electricityDemand: 8_333,
			internetDemand: 20.0,
			soundPower: 88,
		},
	},
	estuaryWorks: {
		id: "estuaryWorks",
		name: "Estuary waterworks",
		label: "WTR",
		category: "water",
		width: 30,
		height: 30,
		constructionCost: 400_000_000,
		constructionDays: 730,
		monthlyUpkeep: 1_200_000,
		developer: "government",
		requires: ["fixed-speed-pumping"],
		site: { maxSlope: 4, coastal: true },
		scale: "major",
		waterSource: "intake",
		posts: WATER_POSTS,
		capabilities: {
			jobs: 350,
			waterProduction: 1_000_000,
			electricityDemand: 16_667,
			internetDemand: 35.0,
			soundPower: 88,
		},
	},
	riverReservoir: {
		id: "riverReservoir",
		name: "River reservoir",
		label: "RES",
		category: "water",
		width: 84,
		height: 84,
		constructionCost: 12_000_000,
		constructionDays: 730,
		monthlyUpkeep: 5_000,
		developer: "government",
		requires: ["fixed-speed-pumping"],
		scale: "major",
		posts: WATER_POSTS,
		capabilities: { jobs: 4, internetDemand: 0.4 },
	},
	quarry: {
		id: "quarry",
		name: "Tosca quarry",
		label: "QRY",
		category: "industrial",
		width: 2,
		height: 2,
		constructionCost: 40_000,
		constructionDays: 20,
		monthlyUpkeep: 1_200,
		developer: "government",
		site: { maxSlope: 4 },
		extracts: { resource: "tosca", perDay: 120 },
		posts: EXTRACTION_POSTS,
		capabilities: {
			jobs: 6,
			electricityDemand: 15,
			internetDemand: 0.6,
			heating: 0.1,
			pm25: 3,
			soundPower: 105,
		},
	},
	clayPit: {
		id: "clayPit",
		name: "Clay pit",
		label: "CLAY",
		category: "industrial",
		width: 2,
		height: 2,
		constructionCost: 30_000,
		constructionDays: 15,
		monthlyUpkeep: 900,
		developer: "government",
		site: { maxSlope: 4 },
		extracts: { resource: "clay", perDay: 80 },
		posts: EXTRACTION_POSTS,
		capabilities: {
			jobs: 5,
			electricityDemand: 10,
			internetDemand: 0.5,
			heating: 0.1,
			pm25: 1.5,
			soundPower: 100,
		},
	},
	sandDredger: {
		id: "sandDredger",
		name: "Sand dredger berth",
		label: "DRG",
		category: "industrial",
		width: 2,
		height: 1,
		constructionCost: 55_000,
		constructionDays: 25,
		monthlyUpkeep: 1_500,
		developer: "government",
		site: { maxSlope: 4, coastal: true },
		extracts: { resource: "sand", perDay: 200 },
		posts: EXTRACTION_POSTS,
		capabilities: {
			jobs: 8,
			electricityDemand: 25,
			internetDemand: 0.8,
			heating: 0.2,
			nox: 4,
			soundPower: 100,
		},
	},
	wasteDepot: {
		id: "wasteDepot",
		name: "Collection depot",
		label: "DEP",
		category: "waste",
		width: 4,
		height: 4,
		constructionCost: 600_000,
		constructionDays: 60,
		monthlyUpkeep: 6_000,
		developer: "government",
		site: { maxSlope: 2 },
		capabilities: {
			jobs: 14,
			wasteTrucks: 4,
			electricityDemand: 6,
			waterDemand: 2,
			internetDemand: 0.5,
			soundPower: 95,
		},
	},
	wasteDepotLarge: {
		id: "wasteDepotLarge",
		name: "Large collection depot",
		label: "DEP",
		category: "waste",
		width: 8,
		height: 8,
		constructionCost: 2_400_000,
		constructionDays: 120,
		monthlyUpkeep: 30_000,
		developer: "government",
		site: { maxSlope: 2 },
		capabilities: {
			jobs: 62,
			wasteTrucks: 20,
			electricityDemand: 25,
			waterDemand: 8,
			internetDemand: 2,
			soundPower: 100,
		},
	},
	openDump: {
		id: "openDump",
		name: "Open dump",
		label: "DMP",
		category: "waste",
		width: 8,
		height: 8,
		constructionCost: 5_000,
		constructionDays: 0,
		monthlyUpkeep: 200,
		developer: "government",
		site: { maxSlope: 3 },
		leaches: true,
		capabilities: { jobs: 1, wasteFill: 25_600, pm25: 1.5, nox: 0.5 },
	},
	recyclingPlant: {
		id: "recyclingPlant",
		name: "Sorting and recycling plant",
		label: "REC",
		category: "waste",
		width: 6,
		height: 6,
		constructionCost: 2_000_000,
		constructionDays: 120,
		monthlyUpkeep: 8_000,
		developer: "government",
		site: { maxSlope: 2 },
		capabilities: {
			jobs: 30,
			wasteSorting: 150,
			wasteDiverted: 0.2,
			wastePerTonne: 30,
			electricityDemand: 40,
			waterDemand: 5,
			internetDemand: 1,
			soundPower: 98,
		},
	},
	incinerator: {
		id: "incinerator",
		name: "Waste-to-energy incinerator",
		label: "INC",
		category: "waste",
		width: 10,
		height: 10,
		constructionCost: 73_000_000,
		constructionDays: 720,
		monthlyUpkeep: 150_000,
		developer: "government",
		site: { maxSlope: 2 },
		scale: "major",
		capabilities: {
			jobs: 60,
			wasteBurning: 400,
			wastePerTonne: 85,
			electricityProduction: 9_200,
			nox: 240,
			pm25: 8,
			waterDemand: 20,
			internetDemand: 1,
			soundPower: 100,
		},
	},
	landfill: {
		id: "landfill",
		name: "Sanitary landfill",
		label: "LFL",
		category: "waste",
		width: 16,
		height: 16,
		constructionCost: 1_500_000,
		constructionDays: 90,
		monthlyUpkeep: 3_000,
		developer: "government",
		site: { maxSlope: 2 },
		capabilities: {
			jobs: 6,
			wasteFill: 213_000,
			wastePerTonne: 12,
			electricityDemand: 4,
			waterDemand: 2,
			soundPower: 95,
		},
	},
	park: {
		id: "park",
		name: "Park",
		label: "PARK",
		category: "park",
		width: 2,
		height: 2,
		constructionCost: 3_000,
		constructionDays: 0,
		monthlyUpkeep: 80,
		developer: "government",
		capabilities: { recreation: 45 },
	},
	port: {
		id: "port",
		name: "Port",
		label: "PRT",
		category: "port",
		width: 6,
		height: 4,
		constructionCost: 400_000,
		constructionDays: 90,
		monthlyUpkeep: 6_000,
		developer: "government",
		site: { maxSlope: 2, maxElevation: 6, coastal: true },
		posts: PORT_POSTS,
		capabilities: {
			jobs: 40,
			electricityDemand: 60,
			waterDemand: 6,
			internetDemand: 4,
			pm25: 1.5,
			nox: 20,
			soundPower: 108,
		},
	},
};

/** The building types of `types` a private developer may raise on a tile of `zone`, in order. */
export function typesForZone(
	zone: Zone,
	types: Readonly<Record<string, BuildingType>> = BUILDING_TYPES,
): BuildingType[] {
	return Object.values(types).filter((type) => type.zones?.includes(zone) === true);
}
