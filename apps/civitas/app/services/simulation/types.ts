/**
 * The shape of a simulated world as plain data: territories and the governments that hold
 * authority over them, accounts, buildings, demographic cohorts and derived indicators. A save
 * file is exactly a `WorldState`, so everything here is JSON with no class instances.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RandomState, Seed } from "@sdxc/random";

import type { ContentSet } from "~/app/services/content/load";

import type { Agreement } from "./agreements";
import type { Canal } from "./canals";
import type { ReceivableVintage } from "./claims";
import type { ClimateProfile, Weather } from "./climate";
import type { Debt } from "./debt";
import type { DeveloperCredit } from "./developer-credit";
import type { ExposureBurden } from "./exposure-care";
import type { FloodRecord } from "./flood";
import type { FuelState } from "./fuel";
import type { Point, Rect } from "./geometry";
import type { FiscalState, Governance } from "./governance";
import type { HigherCohort } from "./higher-education";
import type { Aquifer, RiverMonth } from "./hydrology";
import type { Parcel } from "./land";
import type { LayerData } from "./layer";
import type { Bill, Chamber } from "./legislature";
import type { LitterState } from "./litter";
import type { Neighbourhood } from "./neighbourhoods";
import type { ComponentId, Opinion } from "./opinion";
import type { PolicySet } from "./policies";
import type { Exposure } from "./pollution";
import type { StaffPosts } from "./recruitment";
import type { AggregateCity } from "./region";
import type { Condition, Outage } from "./reliability";
import type { Deposit } from "./resources";
import type { RiverBasin } from "./river-basin";
import type { RiverQuality } from "./river-quality";
import type { Network } from "./road-graph";
import type { RoadNode, Roads, RoadSegment } from "./road-graph";
import type { GameSettings } from "./settings";
import type { RevenueSharingRule } from "./sharing";
import type { Utilities } from "./utility-networks";
import type { WasteState } from "./waste";

/** The tile layers every world carries, each one byte per tile. */
export type LayerName =
	| "terrain"
	| "elevation"
	| "vegetation"
	| "zoning"
	| "density"
	| "transport"
	| "soil"
	| "territory";

/**
 * The layers every save holds; the transport layer is painted from the saved roads on restore,
 * and the territory layer is saved only by a world with city limits.
 */
export type SavedLayerName = Exclude<LayerName, "transport" | "territory">;

/**
 * Which territory each tile belongs to, for a world whose city has limits: the territory layer
 * holds each tile's index into `territories`. A world without it is open, every tile the city's.
 */
export interface CityLimits {
	territories: string[];
	/**
	 * The middle of the land the city started with, from which neighbours' bands and their cores
	 * are measured; absent where no neighbour borders the city.
	 */
	centre?: { x: number; y: number };
}

/** The settings of a save from before residents had children at today's rates. */
type SettingsBeforeFertility = Omit<SettingsBeforeShopping, "fertility">;

/** The settings of a save from before residents judged their commute. */
type SettingsBeforeCommute = Omit<SettingsBeforeLandIncome, "commuteOpinion">;

/** The settings of a save from before a city could keep its land premiums for building. */
type SettingsBeforeLandIncome = Omit<SettingsBeforeTruckWear, "landIncome">;

/** The settings of a save from before the town wage level. */
type SettingsBeforeWageLevel = Omit<SettingsBeforeWasteTolerance, "wageLevel">;

/** The settings of a save from before waste was tolerated by class. */
type SettingsBeforeWasteTolerance = Omit<SettingsBeforePropertyTax, "wasteTolerance">;

/** The settings of a save from before the property tax and land valued on the rent paid. */
type SettingsBeforePropertyTax = Omit<SettingsBeforeLitter, "propertyTax" | "landValuation">;

/** The settings of a save from before street litter. */
type SettingsBeforeLitter = Omit<SettingsBeforeTraffic, "streetLitter">;

/** The settings of a save from before errands, vans and queues joined the peak hour. */
type SettingsBeforeTraffic = Omit<GameSettings, "traffic">;

/** The settings of a save from before waste trucks wore the roads. */
type SettingsBeforeTruckWear = Omit<SettingsBeforeWageLevel, "truckWear">;

/** The settings of a save from before waste collection. */
type SettingsBeforeWaste = Omit<SettingsBeforeCommute, "waste" | "transitRiders">;

/** The settings of a save from before sanitation. */
type SettingsBeforeSanitation = Omit<SettingsBeforeWaste, "sanitation">;

/** The settings of a save from before arrivals took the class of the posts they come for. */
type SettingsBeforeArrivals = Omit<SettingsBeforeSanitation, "arrivals">;

/** The settings of a save from before business ownership. */
type SettingsBeforeOwnership = Omit<SettingsBeforeArrivals, "ownership">;

/** The settings of a save from before housing tenure. */
type SettingsBeforeTenure = Omit<SettingsBeforeOwnership, "tenure">;

/** The settings of a save from before households shopped in the region. */
type SettingsBeforeShopping = Omit<SettingsBeforeTenure, "shopping">;

/** The settings of a save from before households and shops bought fuel. */
type SettingsBeforeVehicleFuel = Omit<SettingsBeforeFertility, "vehicleFuel" | "pensions">;

/** The settings of a save from before the world oil price moved. */
type SettingsBeforeOilMarket = Omit<SettingsBeforeVehicleFuel, "oilMarket">;

/** The settings of a save from before students left to study and universities were built. */
type SettingsBeforeUniversities = Omit<
	SettingsBeforeOilMarket,
	"studentMigration" | "universityFunding"
>;

/** The settings of a save from before the city had limits. */
type SettingsBeforeLimits = Omit<
	SettingsBeforeUniversities,
	"cityLimits" | "landPurchase" | "mapSize"
>;

/** What a new world is generated from; the same config always generates the same world. */
export interface WorldConfig {
	seed: Seed;
	width: number;
	height: number;
	/** Meters along each side of a tile; rules read it instead of assuming one scale. */
	tileSizeMeters: number;
	/** Metres above sea level each step of the elevation layer stands for. */
	elevationStep: number;
	/** Most metres a road climbs from one tile to the next, the steepest street traffic takes. */
	roadMaxClimb: number;
	/** Metres below a water surface its bed lies, which reclaiming the tile must fill from. */
	reclaimedWaterDepth: number;
	/** Simulated minutes one tick advances the clock. */
	minutesPerTick: TickLength;
	/** Closed months the history keeps; the oldest record goes when a new month would exceed it. */
	historyMonths: number;
	/** The gameplay rules chosen when the game started, kept for good. */
	settings: GameSettings;
	/** The scenario's monthly normals, which each month's weather is drawn around. */
	climate: ClimateProfile;
	/** What the country grants the founding municipality's treasury, in currency units. */
	startingFunds: number;
	/** What outside investors place with the city's developers when founded, in currency units. */
	startingInvestment: number;
	/** Who moves in from the region and who leaves for it, and what tips the choice. */
	migration: MigrationConfig;
	/**
	 * Whether sewage treatment works pay for the land they stand on, and lagoons smell to the land
	 * round them; saves from before keep both free.
	 */
	worksPayLand?: boolean;
	/**
	 * Whether groundwater differs by place, draws down around crowded wells and costs more to
	 * treat when fouled or salted; saves from before draw evenly and treat it for free.
	 */
	groundwater?: boolean;
	/**
	 * Whether the river comes in carrying the sewage of the region's towns upstream; saves from
	 * before keep it entering clean.
	 */
	upstreamTowns?: boolean;
	/** Capacities and prices of the links to the rest of the world. */
	connections: {
		/** kW the regional grid can deliver into the city. */
		electricityImport: number;
		/** m³ a day the regional water supplier can deliver. */
		waterImport: number;
		/** Mbps the regional backbone carries into the city; older saves take the default. */
		internetImport?: number;
		/** m³ a day the regional city gate can deliver; older saves take the default. */
		gasImport?: number;
		/** Residents who can commute to jobs outside the city. */
		regionalJobs: number;
		/** Workers living in the region who take jobs in the city that its residents leave open. */
		regionalLabor: number;
		/** Jobs the external market will buy the output of from the city's industry. */
		industrialMarket: number;
	};
	prices: PriceList;
}

/**
 * How households weigh the city against the region. Incomes and costs are a household's month in
 * currency units; shares are of the households able to move, each week.
 */
export interface MigrationConfig {
	/** What a household keeps a month in the region after rent, tax and services. */
	referenceIncome: number;
	/**
	 * How sharply households follow the income gap: the share choosing the city is a logistic in
	 * the log of city over region income, so at parity half choose each and 2 doubles the pull.
	 */
	elasticity: number;
	/** Share of the households the city has room and jobs for who decide each week. */
	arrivalShare: number;
	/** Share of households with a reason to leave who go each week. */
	departureShare: number;
	/** What a household spends to move away: the gap must repay it within `paybackMonths`. */
	movingCost: number;
	/** Months of a better regional income a household counts when weighing a move. */
	paybackMonths: number;
}

/**
 * What things cost, in currency units of the single currency every account holds; a rate may be
 * fractional, and what it prices rounds to whole centavos where it is charged.
 */
export interface PriceList {
	/** Per kWh bought from the regional grid. */
	electricityImport: number;
	/** Per m³ bought from the regional supplier. */
	waterImport: number;
	/** Per kWh the municipal utility bills its consumers. */
	electricityTariff: number;
	/** Per m³ the municipal utility bills its consumers. */
	waterTariff: number;
	/** A month's wage for one job, local or regional. */
	wage: number;
	/**
	 * A month's rent per m² of an occupied dwelling, paid by its household to the businesses that
	 * own housing, so a larger home costs more whoever and however many live in it.
	 */
	rentPerSquareMeter: number;
	/** What a migrant household brings in savings, per person. */
	migrantSavings: number;
	/**
	 * A month's cost to a household of one child without a school seat (private school or a
	 * long trip), which a household weighs before moving in.
	 */
	schoolShortfall: number;
	/** A month's cost of one unit of healthcare need no clinic serves, paid out of pocket. */
	healthcareShortfall: number;
	/** What one resident would pay a month for open space within reach, when parks cover them. */
	recreationValue: number;
	/** Per m³ of earth cut or filled when the ground is graded. */
	earthworks: number;
	/** Per m³ of fill that turns water into land. */
	reclamation: number;
	/** Per road tile. */
	road: number;
}

/** A place: the world, a country, a region, a municipality or any level a country defines. */
export interface Territory {
	id: string;
	/** A free label (`country`, `province`, `municipality`…); countries define their own levels. */
	kind: string;
	name: string;
	/** What players call it day to day, where `name` is the formal title: "Buenos Aires". */
	shortName?: string;
	parent: string | null;
	/** The tiles it covers on the map, for the territories the map represents in detail. */
	bounds?: Rect;
}

/** A responsibility a government may hold, which commands require explicitly. */
export type Power =
	| "taxation"
	| "urban-planning"
	| "transportation"
	| "infrastructure"
	| "education"
	| "healthcare"
	| "public-spending"
	| "foreign-policy"
	| "regulation"
	| "policing"
	| "ports"
	| "commuter-rail"
	| "urban-services";

/** The rates a government levies, as fractions of the base they apply to. */
export interface TaxRates {
	/** On wages, paid by households. */
	income: number;
	/** On revenue, paid by businesses. */
	business: number;
	/** On homes' rental value, paid by occupants of the first band ($): the two poorest classes. */
	property1: number;
	/** On homes' rental value, paid by occupants of the second band ($$): working and lower middle. */
	property2: number;
	/** On homes' rental value, paid by occupants of the third band ($$$): the middle class. */
	property3: number;
	/** On homes' rental value, paid by occupants of the fourth band ($$$$): the upper middle class. */
	property4: number;
	/** On homes' rental value, paid by occupants of the fifth band ($$$$$): the new rich and old money. */
	property5: number;
}

/** A kind of tax, named by the base it applies to. */
export type TaxKind = keyof TaxRates;

/** A band of the property tax, from $ to $$$$$. */
export type PropertyBand = "property1" | "property2" | "property3" | "property4" | "property5";

/** An actor with authority over a territory, player-controlled or simulated alike. */
export interface Government {
	id: string;
	name: string;
	jurisdiction: string;
	powers: Power[];
	/** The account it spends from and collects into. */
	account: string;
	taxRates: TaxRates;
	/** The kinds of tax it collects, as its constitution assigns them; it sets rates only on these. */
	levies: TaxKind[];
	/**
	 * For a joint authority, the governments that share it: its powers are exercised together,
	 * so no member holds them alone.
	 */
	members?: string[];
	/** The policies it has in force, written only by the policy commands. */
	policies: PolicySet;
}

/** A holder of money. Money only moves between accounts, never appears or disappears. */
export interface Account {
	id: string;
	name: string;
	/** Whole centavos. */
	balance: number;
	/**
	 * Whether the account may go negative: the external market stands for the rest of the
	 * world's economy, which the city cannot exhaust.
	 */
	unbounded: boolean;
}

/** Where a building is in its lifecycle. */
export type BuildingStatus = "construction" | "operating" | "renovating";

/** One physical building, occupying its footprint's tiles. */
export interface Building {
	id: string;
	type: string;
	x: number;
	y: number;
	width: number;
	height: number;
	/** The account that paid for it, pays its upkeep and its wages. */
	owner: string;
	status: BuildingStatus;
	/** The minute construction ends, while it is under construction or expanding. */
	completesAt?: number;
	/** The type it is growing into while it keeps working as it stands, until `completesAt`. */
	expanding?: string;
	/**
	 * The lot's land beyond the footprint, as rectangles of x, y, width and height laid end to
	 * end: a garden, car park or loading yard by the type's category. None when the lot is the
	 * footprint, as for every building the player places.
	 */
	yard?: number[];
	/** The road component it reaches, or null with no adjacent road. */
	network: number | null;
	/** Whether its road reaches the regional highway, and with it the rest of the world. */
	connected: boolean;
	/** The share of its electricity and water demand being met, each between 0 and 1. */
	service: { electricity: number; water: number };
	residents: number;
	/** Its residents by social class, poorest first, summing to `residents`. */
	classes?: number[];
	/**
	 * The property tax band most of its families pay in, kept until another band clearly leads, so
	 * a near tie does not flip it month to month. Absent while it houses nobody, or untaxed.
	 */
	taxBand?: PropertyBand;
	workers: number;
	/**
	 * The technologies it was built with, which scale its type's figures for good. A building
	 * from before technologies were recorded has none and reads its type's figures unchanged.
	 */
	technology?: string[];
	/** Its wear, read with `conditionAt`; none until it first operates through a month's close. */
	condition?: Condition;
	/** Set while a failure keeps it out of service, until its repair completes. */
	outage?: Outage;
	/** Hours its backup generator ran in `month`, counted from the founding. */
	backup?: { month: number; hours: number };
	/** Set while floodwater keeps it out of service: it works again from minute `until`. */
	flooded?: { until: number };
	/** The share of its jobs closed by water rationing, between 0 and 1; none while unrationed. */
	rationed?: number;
	/** What a storage tank holds now, in m³; none until it first fills. */
	tank?: { stored: number };
	/** A reservoir's storage in m³: what its basin holds full, and what it holds now. */
	reservoir?: { capacity: number; stored: number };
}

/** A link at the map's edge to infrastructure outside the city. */
export interface ExternalConnection {
	id: string;
	kind: "road" | "electricity" | "water";
	/** The road tile it enters through; utility links follow the regional highway. */
	tile: Point;
}

/** The census's view of housing by social class, each list indexed poorest class first. */
export interface HousingStats {
	/** Residents of each class. */
	people: number[];
	/**
	 * Each class's median rent over household income, weighted by its residents and measured at
	 * the month's start; 0 when empty.
	 */
	burden: number[];
	/** The median burden over every resident. */
	cityBurden: number;
	/**
	 * Residents of each class who found no home they could afford within reach of work this month,
	 * housed for now where they were or wherever room was left; migration decides who leaves.
	 */
	unhoused: number[];
	/** Residents of each class who moved to a cheaper home within the city this month. */
	moved: number[];
	/** The share of the city's dwellings standing vacant. */
	vacancy: number;
	/** The rent level's multiple from the share of homes vacant: above 1 when scarce, below when slack. */
	scarcity: number;
}

/** Residents of one territory, counted by the age bands in `AGE_BANDS`. */
export interface Demographics {
	cohorts: number[];
	/**
	 * Residents by qualification id, then by age band: a subset of each band, every person counted
	 * under the most advanced qualification they hold. The rest of a band is unqualified.
	 */
	qualified: Record<string, number[]>;
	/**
	 * Residents by social class, poorest first, summing to the cohorts. A save from before classes
	 * has none, and the population owner splits its residents by the starting mix.
	 */
	classes?: number[];
}

/** An event the scheduler runs at a set minute, ordered by `at` then `seq`. */
export interface ScheduledEvent {
	at: number;
	seq: number;
	type: "construction-complete" | "renovation-complete" | "expansion-complete";
	building: string;
}

/** Supply and demand of one network-distributed utility across the city. */
export interface UtilityStats {
	/** Local production plus the import capacity reachable through the network. */
	supply: number;
	demand: number;
	produced: number;
	imported: number;
	/** Met demand over total demand, 1 when nothing is demanded. */
	satisfaction: number;
}

/** The city's indicators, recomputed by the systems that own each figure. */
/** Where residents' sewage goes, counted in residents, and what reaches the water untreated. */
export interface SanitationStats {
	/** Residents in homes on a sewer that carries their sewage away. */
	sewered: number;
	/** Residents in homes on a cesspit. */
	cesspits: number;
	/** Residents whose cesspit overflows, weighted by the share of their sewage it spills. */
	overflowing: number;
	/** The neighbourhood with the most overflowing residents, by name; "" for unnamed land. */
	worst: string;
	/** m³ a day of sewage reaching the water untreated. */
	untreated: number;
	/** m³ a day sewers collect, and the part their full treatment works send out untreated. */
	collected: number;
	overloaded: number;
	/** mg/L of oxygen demand in the river's worst stretch; none on a map without a river. */
	river?: number;
	/** mg/L where the river enters the map, from the towns upstream; none without a river. */
	entering?: number;
	/** How residents feel about the river they live by, −1 to +0.5; none without a river. */
	riverMood?: number;
	/**
	 * Extra care need a dirty river causes beside it, as a share of all residents' visits, past
	 * what overflowing cesspits already cause; none on a map without a river.
	 */
	riverside?: number;
	/** Residents beside a poor or foul stretch without piped water, who drink from the river. */
	drinkers?: number;
	/** The neighbourhood with the most of them, by name; "" for unnamed land. */
	drinkersWorst?: string;
	/**
	 * Homes on a sewer that lies below its outfall with no lift station to pump it up, so their
	 * sewage backs up beside them, and the residents in them; none before any backs up.
	 */
	belowOutfall?: { homes: number; people: number; worst: string };
	/**
	 * Where the city cleans the river while its outfalls keep fouling it: the grade the outfalls
	 * alone hold the cleaned water to, and the neighbourhood of the outfall adding most there.
	 */
	cleaningFouled?: { grade: "poor" | "foul"; worst: string };
}

/** How the aquifer the city's wells draw from stands, for warning before it runs short. */
export interface GroundwaterStats {
	/** Operating wells drawing from it. */
	wells: number;
	/** Metres its water stands below where it rests unpumped, and how fast it is falling a year. */
	fall: number;
	rate: number;
	/** Years at that pace until wells start yielding less; null while it holds or rises. */
	years: number | null;
	/** The share of their capacity wells yield at its level today. */
	share: number;
}

/** A dredge under way on the river: its first and last stretch, upstream first, and when done. */
export interface RiverDredge {
	from: number;
	to: number;
	done: number;
}

export interface Stats {
	population: number;
	housingCapacity: number;
	laborForce: number;
	jobs: number;
	/** Residents working in the city. */
	employed: number;
	/** Residents working in the region. */
	commuters: number;
	/** Workers from the region filling city jobs no resident took. */
	inboundCommuters: number;
	/**
	 * What the town's jobs pay as a share of the same jobs in the City of Buenos Aires, from the
	 * last monthly settle; absent in a game at the City's pay and before the first month closes.
	 */
	wageLevel?: number;
	/**
	 * The share of its homes' list rent households paid in cash last month: owners and households
	 * sharing a home pay less than list, so land is valued on this share.
	 */
	paidRentShare?: number;
	/**
	 * Car vehicle-km a month of commuting on the map, both ways over the working days, from the
	 * last weekly assignment; regional commutes count up to the highway entry. None before it.
	 */
	commuteCarKm?: number;
	/**
	 * Residents' mean PM2.5 and NOx in µg/m³ and noise in dB(A) at home, reported at each month's
	 * start; none while nobody lives in the city.
	 */
	exposure?: Exposure;
	/** How the city's residents drain, as of the month's first noon; none without sanitation. */
	sanitation?: SanitationStats;
	/** The wells' aquifer, while the city has any wells. */
	groundwater?: GroundwaterStats;
	unemployed: number;
	/** Where each class lives and what its rent costs it; none before the first census. */
	housing?: HousingStats;
	/**
	 * Tiles of dry land within the city's limits, and those with no building, zone or road yet;
	 * none on an open map, where the city has no limits to fill.
	 */
	land?: { area: number; free: number };
	/**
	 * The block green read at the month's start: its tiles, its largest piece and the id of the
	 * neighbourhood that piece lies in; none while the zones leave no block green.
	 */
	blockGreen?: { tiles: number; largest: number; neighbourhood: string };
	electricity: UtilityStats;
	water: UtilityStats;
	/** How many residents (residential) or jobs (commercial, industrial) the market would absorb. */
	demand: { residential: number; commercial: number; industrial: number };
	/** Seats staffed schools teach, pupils of school age, and the pupils those seats hold. */
	education: {
		capacity: number;
		students: number;
		enrolled: number;
		/** Pupils without a seat: no school within reach, or every reachable one full. */
		unmet: ServiceShortfall;
		/**
		 * The month's per-student payments: the pupils enrolled when the month began, and how many
		 * of them a government paid a private school for, and the scholarship increments it paid, in
		 * centavos.
		 */
		funding: { enrolled: number; funded: number; scholarships: number };
		/** The last academic year's exams and what they decided. */
		exams: ExamResults;
		/**
		 * The academic year's exams before the last, for comparing one year with the next; a city
		 * that has closed fewer than two years has none, or one where nobody sat.
		 */
		previousExams?: ExamResults;
		/** Teaching posts, and the residents and regional hires filling them, as of this month. */
		staff?: StaffPosts;
		/**
		 * Pupils a school bus carries beyond walking reach, their km one way a day, and what last
		 * month's school transport cost, in centavos.
		 */
		transport?: { carried: number; km: number; paid: number };
	};
	/** Institutes' and universities' seats and students, and what the last academic year moved. */
	higherEducation?: HigherEducationStats;
	/**
	 * Care the city's health buildings can give, the care residents need and the care given there,
	 * each kind weighted by what a unit of it is worth against a primary visit.
	 */
	healthcare: {
		capacity: number;
		demand: number;
		treated: number;
		unmet: ServiceShortfall;
		/** Care hospitals in the rest of the province gave residents, weighted the same way. */
		referred?: number;
		/** This month's units of each kind: needed, given in the city, given elsewhere, and left. */
		byKind?: CareByKind;
		/** Each health building's share of its capacity in use, which its staff follows. */
		load?: Record<string, number>;
		/** When residents first had to travel to another town for a hospital bed, in game time. */
		firstBedReferral?: number;
		/** Last month's clinical pay above the base wage and supplies, in centavos. */
		spending?: { pay: number; supplies: number };
		/** The extra care long exposure to dirty air and noise adds, by source, as of this month. */
		exposure?: ExposureBurden;
		/** Last month's care bills and who paid them, in centavos. */
		claims: CareClaims;
		/** Clinical posts, and the residents and regional hires filling them, as of this month. */
		staff?: StaffPosts;
		/** Share of workers' days lost to primary and hospital care left untreated, 0 to 0.04. */
		workdaysLost?: number;
	};
}

/** Whole centavos moved last month and this month, per account and reason; positive is income. */
export interface Ledger {
	current: Record<string, Record<string, number>>;
	previous: Record<string, Record<string, number>>;
}

/** Why people joined or left the city: by birth or arrival, or by death, departure or eviction. */
export type PopulationFlow =
	| "births"
	| "deaths"
	| "arrivals"
	| "departures"
	| "evictions"
	| "founding";

/**
 * People who joined or left the city this month and last, by cause, all as positive counts:
 * last month's population plus births and arrivals, minus the rest, is this month's.
 */
export interface PopulationLedger {
	current: Partial<Record<PopulationFlow, number>>;
	previous: Partial<Record<PopulationFlow, number>>;
}

/** Utility volumes consumed and imported over one billing month. */
export interface UtilityMeter {
	importedKWh: number;
	importedWater: number;
	/** kWh consumed, by the account billed for it. */
	electricityByAccount: Record<string, number>;
	/** m³ consumed, by the account billed for it. */
	waterByAccount: Record<string, number>;
	/** m³ wells pumped, by the aquifer they drew from; none before the first well runs. */
	abstraction?: Record<string, number>;
	/** Litres diesel generators burned for the kWh they delivered, by the account that owns them. */
	dieselLitres?: Record<string, number>;
	/** What grid contracts delivered at their price, by the account that holds them. */
	contractCharges?: Record<string, number>;
	/** m³ gas plants burned for the kWh they delivered, by the account that owns them. */
	gasBurned?: Record<string, number>;
	/** m³ aqueduct stations delivered under a bulk-water agreement, by the account that owns them. */
	bulkWater?: Record<string, number>;
}

/**
 * The utility meter by billing period. Utilities measures into `current` and closes it at each
 * month's end, so the economy bills the month in `closed` and never clears what utilities owns.
 */
export interface MeterPeriods {
	current: UtilityMeter;
	/** The last month closed, numbered from the founding; month 0 is the empty period before it. */
	closed: UtilityMeter & { month: number };
}

/**
 * The tick lengths a world can run at: the divisors of an hour, so every hourly system runs every
 * hour and a slower system's interval is always a whole number of ticks.
 */
export const TICK_LENGTHS = [1, 2, 3, 4, 5, 6, 10, 12, 15, 20, 30, 60] as const;

/** Simulated minutes in one tick. */
export type TickLength = (typeof TICK_LENGTHS)[number];

/** A complete world, as saved and restored. */
export interface WorldState {
	version: 76;
	config: WorldConfig;
	/**
	 * The merged content this world was founded with, kept in the save so a game plays by the
	 * same rules for good, whatever packs are installed or updated later.
	 */
	content: ContentSet;
	/** Minutes since the founding. */
	time: number;
	nextId: number;
	nextEventSeq: number;
	random: Record<string, RandomState>;
	layers: Record<SavedLayerName, LayerData> & { territory?: LayerData };
	/** The territories of a world whose city has limits; none in an open world. */
	limits?: CityLimits;
	roads: Roads;
	/** Every utility network's lines, apart from the roads they usually run under. */
	utilities: Utilities;
	territories: Record<string, Territory>;
	/** What simulated governments decided, and the runs of months their rules count. */
	governance: Governance;
	/** The cities around the playable one, simulated in aggregate, by territory id. */
	aggregates: Record<string, AggregateCity>;
	/** Agreements between governments, by id, from proposal to end. */
	agreements: Record<string, Agreement>;
	/** The city's waste, from the day it starts collecting; absent in a game without waste. */
	waste?: WasteState;
	/** Street litter and residents' habit; absent until the first month a game simulates it. */
	litter?: LitterState;
	/**
	 * The minute a city that took up sanitation mid-game stops being spared its costs: until then
	 * no lot waits for a sewer and overflow calls for no extra care. Absent in every other game.
	 */
	sanitationGrace?: number;
	/** The river's water and bed, stretch by stretch; absent in a game without sanitation. */
	riverQuality?: RiverQuality;
	/** Upstream treatment of the river's basin; absent until a basin agreement changes it. */
	riverBasin?: RiverBasin;
	/** Stretches of river being dredged, and the day each dredge is done; absent before any. */
	riverDredging?: RiverDredge[];
	/** Canals dug on the map, each with its mouths and since when its water is still; absent before any. */
	canals?: Canal[];
	/**
	 * Retaining walls by tile as `y × width + x`: a mask of the sides they stand on, north 1, east
	 * 2, south 4, west 8. Absent before any, since natural ground steep enough has none.
	 */
	walls?: Record<string, number>;
	/**
	 * The buildings whose cesspit overflowed at the day's noon reading, each with the share of its
	 * sewage it spilled in tenths, so land beside them is priced alike in a running and a loaded game.
	 */
	sanitationOverflow?: { day: number; buildings: Record<string, number> };
	/** The bodies that vote each government's bills, by id. */
	chambers: Record<string, Chamber>;
	/** Bills pending a vote, and those decided within the last year. */
	bills: Record<string, Bill>;
	/** What residents expect of each outcome, and each government's approval last month. */
	opinion: {
		expectations: Partial<Record<ComponentId, number>>;
		/** What residents expect of each road owner's streets, by owner; none before they are judged. */
		streets?: Record<string, number>;
		/** The city's freedom from waste as residents have lived with it lately; none before it is judged. */
		waste?: number;
		/**
		 * Each district's commute as its residents have lived with it lately, by district: `felt`
		 * with jam minutes counted twice, `free` the part empty roads take; none before it is judged.
		 */
		commute?: Record<string, { felt: number; free: number }>;
		governments: Record<string, Opinion>;
	};
	governments: Record<string, Government>;
	/** The government the player acts as; others are simulated. */
	player: { government: string };
	/** The well-known accounts of the playable city. */
	city: {
		municipality: string;
		households: string;
		businesses: string;
		external: string;
	};
	accounts: Record<string, Account>;
	buildings: Record<string, Building>;
	/** The land leased out, by parcel id; a save from before leases has none. */
	parcels?: Record<string, Parcel>;
	connections: ExternalConnection[];
	population: Record<string, Demographics>;
	events: ScheduledEvent[];
	ledger: Ledger;
	populationFlows: PopulationLedger;
	meter: MeterPeriods;
	/**
	 * A large city's travel times measured a few districts an hour: the snapshot readers use and
	 * the one being measured. Small cities, and saves from before it, measure on demand.
	 */
	travel?: TravelState;
	/**
	 * How the peak hour is assigned, the last finished assignment's flows by direction, and a large
	 * city's week of assignment under way. A save from before it assigns exactly at the next week.
	 */
	traffic?: TrafficState;
	/** What the city's businesses owe outside lenders; a save from before it owes nothing. */
	developerCredit?: DeveloperCredit;
	stats: Stats;
	/** One record per closed month, oldest first, at most `config.historyMonths` of them. */
	history: MonthlyRecord[];
	/** Every government's loans and the revenue record that prices new ones. */
	debt: Debt;
	/** Schools and clinics as the operators that run them, keyed by id. */
	providers: Record<string, Provider>;
	/** Care bills the state advanced to clinics, by the month advanced, still owed by households. */
	advances: ReceivableVintage[];
	/** Pupils grade by grade, in curriculum order, as counts by exam-score band. */
	schools: SchoolGrade[];
	/** Institute and university students by programme and year of study; none before one opens. */
	higherRoll?: HigherCohort[];
	/** The city's students at universities elsewhere, by programme and year; none before any leave. */
	studyingAway?: HigherCohort[];
	/** Students at the city's private universities, by programme and year; none before one opens. */
	privateRoll?: HigherCohort[];
	/** Each private university's intakes and closure, by building id; none before one opens. */
	privateCampuses?: Record<string, PrivateCampus>;
	/** How collected taxes are shared between governments, settled each month. */
	revenueSharing: RevenueSharingRule[];
	/** The month now under way's weather, which the climate system draws as the month begins. */
	weather: Weather;
	/** The world oil price and the local fuel price; absent plays at the base price. */
	fuel?: FuelState;
	/** The city's bus lines and this week's service; absent until the first line is drawn. */
	transit?: TransitState;
	/** The aquifers under the map, top first, as the hydrology system last left them. */
	aquifers: Aquifer[];
	/** This month's river flow and what intakes may take of it. */
	river: RiverMonth;
	/** Finite stocks under the map, hidden from every actor until surveyed or revealed. */
	deposits: Deposit[];
	/** Floods of the last ten years, oldest first. */
	floods: FloodRecord[];
	/** Every named neighbourhood, live or merged into an older one, in founding order. */
	neighbourhoods: Neighbourhood[];
	/** Jobs the outside market buys the output of from the city's industry this month. */
	exportMarket: { jobs: number };
	/**
	 * What the city's jobs pay as a share of the same jobs in the City of Buenos Aires, in a game
	 * where a new town starts poorer; a world without it pays the town's starting level.
	 */
	wageLevel?: number;
	/**
	 * What households in the region have heard of the city's schools and care, which trails the
	 * access residents get; a world without it is heard of as fully served.
	 */
	serviceRepute?: ServiceRepute;
}

/** Shares from 0 to 1 of the school places and care the region believes the city gives. */
export interface ServiceRepute {
	school: number;
	care: number;
}

/** A month's money in and out of one account, in whole centavos, both as positive amounts. */
export interface AccountMonth {
	income: number;
	expenses: number;
}

/**
 * The city as one month closed: the census's counts, the month's population flows and books,
 * balances in whole centavos, and the networks' and markets' load.
 */
export interface MonthlyRecord {
	/** Months since the founding; the first closed month is 1. */
	month: number;
	population: number;
	/** Dwellings let, one household each. */
	households: number;
	housingCapacity: number;
	jobs: number;
	employed: number;
	commuters: number;
	inboundCommuters: number;
	unemployed: number;
	births: number;
	deaths: number;
	arrivals: number;
	departures: number;
	evictions: number;
	/** The player government's balance. */
	treasury: number;
	/** The month's books of the city's own accounts. */
	accounts: { treasury: AccountMonth; households: AccountMonth; businesses: AccountMonth };
	electricity: { supply: number; demand: number };
	water: { supply: number; demand: number };
	demand: Stats["demand"];
	/** Fuel prices at the month's close and what each of the city's accounts spent on fuel; absent before fuel had a price. */
	fuel?: FuelMonth;
}

/**
 * The fuel market at a month's close and the city's exposure to it: what households, shops and
 * the treasury paid for fuel and gas over the month, in centavos, taxes and subsidies included.
 */
export interface FuelMonth {
	/** Currency units per barrel. */
	oil: number;
	/** Currency units per litre, fuel tax and subsidy included. */
	pump: number;
	electricShare: number;
	spending: { households: number; businesses: number; treasury: number };
}

/** Game settings as saved before taxes were assigned to the governments that levy them. */
export type SavedSettingsV14 = Omit<GameSettings, "taxAssignment">;

/** Prices as saved before migration priced service shortfalls and recreation. */
export type SavedPricesV6 = Omit<
	PriceList,
	"schoolShortfall" | "healthcareShortfall" | "recreationValue"
>;

/** Prices as saved before grading had prices. */
export type SavedPricesV2 = Omit<SavedPricesV6, "earthworks" | "reclamation">;

/** Prices as saved before rent was priced per dwelling: a flat rent and consumption per resident. */
export type SavedPricesV1 = Omit<SavedPricesV2, "rentPerSquareMeter"> & {
	rent: number;
	consumption: number;
};

/** The configuration saved from version 14, before taxes were assigned. */
export interface SavedConfigV14 extends Omit<WorldConfig, "settings"> {
	settings: SavedSettingsV14;
}

/** The configuration saved from version 13, before the climate drew the weather. */
export interface SavedConfigV13 extends Omit<WorldConfig, "settings" | "climate"> {
	settings: SavedSettingsV14;
}

/** The configuration saved from version 8, before games had settings. */
export type SavedConfigV8 = Omit<WorldConfig, "settings" | "climate">;

/** The configuration saved from version 7, before the city kept a monthly history. */
export type SavedConfigV7 = Omit<WorldConfig, "settings" | "climate" | "historyMonths">;

/** The configuration saved from version 6, before migration followed household budgets. */
export interface SavedConfigV6 extends Omit<
	WorldConfig,
	"settings" | "climate" | "historyMonths" | "migration" | "connections" | "prices"
> {
	connections: Omit<WorldConfig["connections"], "regionalLabor">;
	prices: SavedPricesV6;
}

/** The configuration saved from version 3, before the road climb limit and reclaimed water depth. */
export type SavedConfigV3 = Omit<SavedConfigV6, "roadMaxClimb" | "reclaimedWaterDepth">;

/** The configuration saved from version 2, before land had a height in metres. */
export interface SavedConfigV2 extends Omit<SavedConfigV3, "elevationStep" | "prices"> {
	prices: SavedPricesV2;
}

/** The configuration saved from version 1, before rent was priced per dwelling. */
export interface SavedConfigV1 extends Omit<SavedConfigV2, "prices"> {
	prices: SavedPricesV1;
}

/** A save whose monthly accounts counted construction as running spending. */
export interface WorldStateV35 extends Omit<
	WorldState,
	"version" | "neighbourhoods" | "governance" | "exportMarket"
> {
	version: 35;
	governance: Omit<Governance, "fiscal"> & {
		fiscal: Record<string, Omit<FiscalState, "capital" | "deficitMonths">>;
	};
}

/** A save from before households shopped in the region: every purchase went to the city's businesses. */
export interface WorldStateV55 extends Omit<WorldState, "version" | "config"> {
	version: 55;
	config: Omit<WorldConfig, "settings"> & { settings: SettingsBeforeShopping };
}

/** A save from before arrivals took the class of the posts they come for: every newcomer joins the Buenos Aires mix. */
export interface WorldStateV60 extends Omit<WorldState, "version" | "config"> {
	version: 60;
	config: Omit<WorldConfig, "settings"> & { settings: SettingsBeforeArrivals };
}

/** A save from before sanitation: no outfalls or treatment works, and streets laid no sewers. */
export interface WorldStateV61 extends Omit<WorldState, "version" | "config"> {
	version: 61;
	config: Omit<WorldConfig, "settings"> & { settings: SettingsBeforeSanitation };
}

/** A save from before bus lines: its content has no bus depot, and it runs no lines. */
export interface WorldStateV63 extends Omit<WorldStateV65, "version"> {
	version: 63;
}

/** A save whose catalog may lack the waste buildings added since it was made. */
export interface WorldStateV64 extends Omit<WorldStateV65, "version"> {
	version: 64;
}

/** A save from before people without a car rode the buses: only drivers weighed them. */
export interface WorldStateV65 extends Omit<WorldState, "version" | "config"> {
	version: 65;
	config: Omit<WorldConfig, "settings"> & {
		settings: Omit<SettingsBeforeCommute, "transitRiders">;
	};
}

/** A save from before residents judged their commute. */
export interface WorldStateV66 extends Omit<WorldState, "version" | "config"> {
	version: 66;
	config: Omit<WorldConfig, "settings"> & { settings: SettingsBeforeCommute };
}

/** A save from before business ownership: residents owned four fifths of every business. */
export interface WorldStateV59 extends Omit<WorldState, "version" | "config"> {
	version: 59;
	config: Omit<WorldConfig, "settings"> & { settings: SettingsBeforeOwnership };
}

/** A save from before housing tenure: every household paid its home's full rent. */
export interface WorldStateV58 extends Omit<WorldState, "version" | "config"> {
	version: 58;
	config: Omit<WorldConfig, "settings"> & { settings: SettingsBeforeTenure };
}

/** A save from before regional supply by aqueduct. */
export interface WorldStateV57 extends Omit<WorldState, "version" | "config"> {
	version: 57;
	config: Omit<WorldConfig, "settings"> & { settings: SettingsBeforeTenure };
}

/** A save from before water storage tanks. */
export interface WorldStateV56 extends Omit<WorldState, "version" | "config"> {
	version: 56;
	config: Omit<WorldConfig, "settings"> & { settings: SettingsBeforeTenure };
}

/** A save from before river reservoirs. */
export interface WorldStateV54 extends Omit<WorldState, "version" | "config"> {
	version: 54;
	config: Omit<WorldConfig, "settings"> & { settings: SettingsBeforeShopping };
}

/** A save from before residents had children at today's rates. */
export interface WorldStateV53 extends Omit<WorldState, "version" | "config"> {
	version: 53;
	config: Omit<WorldConfig, "settings"> & { settings: SettingsBeforeFertility };
}

/** A save from before pensions: residents of pension age had no income. */
export interface WorldStateV52 extends Omit<WorldState, "version" | "config"> {
	version: 52;
	config: Omit<WorldConfig, "settings"> & { settings: Omit<SettingsBeforeFertility, "pensions"> };
}

/** A save from before households and shops bought fuel. */
export interface WorldStateV51 extends Omit<WorldState, "version" | "config"> {
	version: 51;
	config: Omit<WorldConfig, "settings"> & { settings: SettingsBeforeVehicleFuel };
}

/** A save from before the world oil price moved. */
export interface WorldStateV50 extends Omit<WorldState, "version" | "config"> {
	version: 50;
	config: Omit<WorldConfig, "settings"> & { settings: SettingsBeforeOilMarket };
}

/** A save from before students left to study and universities were built. */
export interface WorldStateV49 extends Omit<WorldState, "version" | "config"> {
	version: 49;
	config: Omit<WorldConfig, "settings"> & { settings: SettingsBeforeUniversities };
}

/** A save from before the city had limits, played on the whole of its map. */
export interface WorldStateV48 extends Omit<WorldState, "version" | "config"> {
	version: 48;
	config: Omit<WorldConfig, "settings"> & { settings: SettingsBeforeLimits };
}

/** A save from before the estuary water plants. */
export interface WorldStateV47 extends Omit<WorldState, "version" | "config"> {
	version: 47;
	config: Omit<WorldConfig, "settings"> & { settings: SettingsBeforeLimits };
}

/** A save from before rents fell in a city with many empty homes. */
export interface WorldStateV46 extends Omit<WorldState, "version" | "config"> {
	version: 46;
	config: Omit<WorldConfig, "settings"> & { settings: Omit<SettingsBeforeLimits, "vacancyRents"> };
}

/** A save from before jobs paid for the qualification they use. */
export interface WorldStateV45 extends Omit<WorldState, "version" | "config"> {
	version: 45;
	config: Omit<WorldConfig, "settings"> & {
		settings: Omit<SettingsBeforeLimits, "wages" | "vacancyRents">;
	};
}

/** A save from before long exposure to dirty air and noise added to care need. */
export interface WorldStateV44 extends Omit<WorldState, "version" | "config"> {
	version: 44;
	config: Omit<WorldConfig, "settings"> & {
		settings: Omit<SettingsBeforeLimits, "exposureCare" | "wages" | "vacancyRents">;
	};
}

/** A save from before a town's missing schools and care were felt by the families choosing it. */
export interface WorldStateV43 extends Omit<WorldState, "version" | "config"> {
	version: 43;
	config: Omit<WorldConfig, "settings"> & {
		settings: Omit<
			SettingsBeforeLimits,
			"missingServices" | "exposureCare" | "wages" | "vacancyRents"
		>;
	};
}

/** A save from before residents judged their streets. */
export interface WorldStateV42 extends Omit<WorldState, "version" | "config"> {
	version: 42;
	config: Omit<WorldConfig, "settings"> & {
		settings: Omit<
			GameSettings,
			"streetsOpinion" | "missingServices" | "exposureCare" | "wages" | "vacancyRents"
		>;
	};
}

/** A save from before road wear followed the maintenance budget. */
export interface WorldStateV41 extends Omit<WorldStateV42, "version"> {
	version: 41;
}

/** A save from before generators bought their fuel. */
export interface WorldStateV40 extends Omit<WorldState, "version" | "config"> {
	version: 40;
	config: Omit<WorldConfig, "settings"> & {
		settings: Omit<
			GameSettings,
			| "generationFuel"
			| "streetsOpinion"
			| "missingServices"
			| "exposureCare"
			| "wages"
			| "vacancyRents"
		>;
	};
}

/** A save from before care came in kinds, whose content holds one clinic type of general care. */
export interface WorldStateV39 extends Omit<WorldStateV40, "version"> {
	version: 39;
}

/** A save from before housing pressure was a setting. */
export interface WorldStateV38 extends Omit<WorldState, "version" | "config"> {
	version: 38;
	config: Omit<WorldConfig, "settings"> & {
		settings: Omit<
			GameSettings,
			| "housingPressure"
			| "generationFuel"
			| "streetsOpinion"
			| "missingServices"
			| "exposureCare"
			| "wages"
			| "vacancyRents"
		>;
	};
}

/** A save from before neighbourhoods had names. */

export interface WorldStateV37 extends Omit<WorldState, "version" | "neighbourhoods"> {
	version: 37;
}

/** A save from before the outside market followed the city. */
export interface WorldStateV36 extends Omit<
	WorldState,
	"version" | "neighbourhoods" | "exportMarket"
> {
	version: 36;
}

/** A save from before governments' monthly accounts were recorded. */
export interface WorldStateV34 extends Omit<
	WorldState,
	"version" | "neighbourhoods" | "governance" | "exportMarket"
> {
	version: 34;
	governance: Omit<Governance, "fiscal">;
}

/** A save from before the opposition proposed bills of its own. */
export interface WorldStateV33 extends Omit<
	WorldState,
	"version" | "neighbourhoods" | "governance" | "exportMarket"
> {
	version: 33;
	governance: Omit<Governance, "fiscal">;
}

/** A save from before chambers held elections. */
export interface WorldStateV32 extends Omit<
	WorldState,
	"version" | "neighbourhoods" | "chambers" | "governance" | "exportMarket"
> {
	version: 32;
	chambers: Record<string, Omit<Chamber, "elections">>;
	governance: Omit<Governance, "fiscal">;
}

/** A save from before bills said when they are voted and chambers backed fiscal emergencies. */
export interface WorldStateV31 extends Omit<
	WorldState,
	"version" | "neighbourhoods" | "bills" | "chambers" | "governance" | "exportMarket"
> {
	version: 31;
	bills: Record<string, Omit<Bill, "votesAt" | "nextVoteAt">>;
	chambers: Record<string, Omit<Chamber, "elections">>;
	governance: Omit<Governance, "fiscal">;
}

/** A save from before zone densities: no density layer, and content with no density tiers. */
export interface WorldStateV30 extends Omit<
	WorldState,
	| "version"
	| "neighbourhoods"
	| "bills"
	| "chambers"
	| "content"
	| "governance"
	| "layers"
	| "exportMarket"
> {
	version: 30;
	bills: Record<string, Omit<Bill, "votesAt" | "nextVoteAt">>;
	chambers: Record<string, Omit<Chamber, "elections">>;
	content: Omit<ContentSet, "densities">;
	governance: Omit<Governance, "fiscal">;
	layers: Record<Exclude<SavedLayerName, "density">, LayerData>;
}

/** A save from before chambers voted the player's bills. */
export interface WorldStateV29 extends Omit<
	WorldState,
	| "version"
	| "neighbourhoods"
	| "bills"
	| "chambers"
	| "content"
	| "governance"
	| "layers"
	| "exportMarket"
> {
	version: 29;
	content: Omit<ContentSet, "densities">;
	governance: Omit<Governance, "fiscal">;
	layers: Record<Exclude<SavedLayerName, "density">, LayerData>;
}

/** A save from before floods were kept on record. */
export interface WorldStateV28 extends Omit<
	WorldState,
	| "version"
	| "neighbourhoods"
	| "bills"
	| "chambers"
	| "content"
	| "floods"
	| "governance"
	| "layers"
	| "exportMarket"
> {
	version: 28;
	content: Omit<ContentSet, "densities">;
	governance: Omit<Governance, "fiscal">;
	layers: Record<Exclude<SavedLayerName, "density">, LayerData>;
}

/** A save from before utility networks: power and water ran along every road. */
export interface WorldStateV27 extends Omit<
	WorldState,
	| "version"
	| "neighbourhoods"
	| "bills"
	| "chambers"
	| "content"
	| "floods"
	| "governance"
	| "layers"
	| "utilities"
	| "exportMarket"
> {
	version: 27;
	content: Omit<ContentSet, "densities">;
	governance: Omit<Governance, "fiscal">;
	layers: Record<Exclude<SavedLayerName, "density">, LayerData>;
}

/** A save from before deposits: nothing lay under its map. */
export interface WorldStateV26 extends Omit<
	WorldState,
	| "version"
	| "neighbourhoods"
	| "bills"
	| "chambers"
	| "content"
	| "deposits"
	| "floods"
	| "governance"
	| "layers"
	| "utilities"
	| "exportMarket"
> {
	version: 26;
	content: Omit<ContentSet, "densities">;
	governance: Omit<Governance, "fiscal">;
	layers: Record<Exclude<SavedLayerName, "density">, LayerData>;
}

/** A save from before residents judged their governments. */
export interface WorldStateV25 extends Omit<
	WorldState,
	| "version"
	| "neighbourhoods"
	| "bills"
	| "chambers"
	| "content"
	| "deposits"
	| "floods"
	| "governance"
	| "layers"
	| "opinion"
	| "utilities"
	| "exportMarket"
> {
	version: 25;
	content: Omit<ContentSet, "densities">;
	governance: Omit<Governance, "fiscal">;
	layers: Record<Exclude<SavedLayerName, "density">, LayerData>;
}

/** A save from before governments made agreements. */
export interface WorldStateV24 extends Omit<
	WorldState,
	| "version"
	| "neighbourhoods"
	| "agreements"
	| "bills"
	| "chambers"
	| "content"
	| "deposits"
	| "floods"
	| "governance"
	| "layers"
	| "opinion"
	| "utilities"
	| "exportMarket"
> {
	version: 24;
	content: Omit<ContentSet, "densities">;
	governance: Omit<Governance, "fiscal">;
	layers: Record<Exclude<SavedLayerName, "density">, LayerData>;
}

/** A save from before soil: its layers hold no soil classes. */
export interface WorldStateV23 extends Omit<
	WorldState,
	| "version"
	| "neighbourhoods"
	| "agreements"
	| "bills"
	| "chambers"
	| "content"
	| "deposits"
	| "floods"
	| "governance"
	| "layers"
	| "opinion"
	| "utilities"
	| "exportMarket"
> {
	version: 23;
	content: Omit<ContentSet, "densities">;
	governance: Omit<Governance, "fiscal">;
	layers: Record<Exclude<SavedLayerName, "soil" | "density">, LayerData>;
}

/** A save from before the cities around the playable one were simulated. */
export interface WorldStateV22 extends Omit<
	WorldState,
	| "version"
	| "neighbourhoods"
	| "aggregates"
	| "agreements"
	| "bills"
	| "chambers"
	| "content"
	| "deposits"
	| "floods"
	| "governance"
	| "layers"
	| "opinion"
	| "utilities"
	| "exportMarket"
> {
	version: 22;
	content: Omit<ContentSet, "densities">;
	governance: Omit<Governance, "fiscal">;
	layers: Record<Exclude<SavedLayerName, "soil" | "density">, LayerData>;
}

/** A save from before pupils sat exams grade by grade. */
export interface WorldStateV21 extends Omit<
	WorldState,
	| "version"
	| "neighbourhoods"
	| "aggregates"
	| "agreements"
	| "bills"
	| "chambers"
	| "content"
	| "deposits"
	| "floods"
	| "governance"
	| "layers"
	| "opinion"
	| "schools"
	| "utilities"
	| "exportMarket"
> {
	version: 21;
	content: Omit<ContentSet, "densities">;
	governance: Omit<Governance, "fiscal">;
	layers: Record<Exclude<SavedLayerName, "soil" | "density">, LayerData>;
}

/** A save from before the hydrology system kept aquifers and a river. */
export interface WorldStateV20 extends Omit<
	WorldState,
	| "version"
	| "neighbourhoods"
	| "aggregates"
	| "agreements"
	| "aquifers"
	| "bills"
	| "chambers"
	| "content"
	| "deposits"
	| "floods"
	| "governance"
	| "layers"
	| "opinion"
	| "river"
	| "schools"
	| "utilities"
	| "exportMarket"
> {
	version: 20;
	content: Omit<ContentSet, "densities">;
	governance: Omit<Governance, "fiscal">;
	layers: Record<Exclude<SavedLayerName, "soil" | "density">, LayerData>;
}

/** A save from before the state advanced care bills households could not pay. */
export interface WorldStateV19 extends Omit<
	WorldState,
	| "version"
	| "neighbourhoods"
	| "advances"
	| "aggregates"
	| "agreements"
	| "aquifers"
	| "bills"
	| "chambers"
	| "content"
	| "deposits"
	| "floods"
	| "governance"
	| "layers"
	| "opinion"
	| "river"
	| "schools"
	| "utilities"
	| "exportMarket"
> {
	version: 19;
	content: Omit<ContentSet, "densities">;
	governance: Omit<Governance, "fiscal">;
	layers: Record<Exclude<SavedLayerName, "soil" | "density">, LayerData>;
}

/** A save from before simulated governments followed rules. */
export interface WorldStateV18 extends Omit<
	WorldState,
	| "version"
	| "neighbourhoods"
	| "advances"
	| "aggregates"
	| "agreements"
	| "aquifers"
	| "bills"
	| "chambers"
	| "content"
	| "deposits"
	| "floods"
	| "governance"
	| "layers"
	| "opinion"
	| "river"
	| "schools"
	| "utilities"
	| "exportMarket"
> {
	version: 18;
	content: Omit<ContentSet, "densities">;
	layers: Record<Exclude<SavedLayerName, "soil" | "density">, LayerData>;
}

/** A save from before roads were a graph of segments: it holds the transport layer instead. */
export interface WorldStateV17 extends Omit<
	WorldState,
	| "version"
	| "neighbourhoods"
	| "advances"
	| "aggregates"
	| "agreements"
	| "aquifers"
	| "bills"
	| "chambers"
	| "content"
	| "deposits"
	| "floods"
	| "governance"
	| "layers"
	| "opinion"
	| "river"
	| "roads"
	| "schools"
	| "utilities"
	| "exportMarket"
> {
	version: 17;
	content: Omit<ContentSet, "densities">;
	layers: Record<Exclude<LayerName, "soil" | "density" | "territory">, LayerData>;
}

/** A save from before schools and clinics belonged to providers. */
export interface WorldStateV16 extends Omit<
	WorldState,
	| "version"
	| "neighbourhoods"
	| "advances"
	| "aggregates"
	| "agreements"
	| "aquifers"
	| "bills"
	| "chambers"
	| "content"
	| "deposits"
	| "floods"
	| "governance"
	| "layers"
	| "opinion"
	| "providers"
	| "river"
	| "roads"
	| "schools"
	| "utilities"
	| "exportMarket"
> {
	version: 16;
	content: Omit<ContentSet, "densities">;
	layers: Record<Exclude<LayerName, "soil" | "density" | "territory">, LayerData>;
}

/** A save from before it embedded its content: it plays by the core pack. */
export interface WorldStateV15 extends Omit<
	WorldState,
	| "version"
	| "neighbourhoods"
	| "advances"
	| "aggregates"
	| "agreements"
	| "aquifers"
	| "bills"
	| "chambers"
	| "content"
	| "deposits"
	| "floods"
	| "governance"
	| "layers"
	| "opinion"
	| "providers"
	| "river"
	| "roads"
	| "schools"
	| "utilities"
	| "exportMarket"
> {
	version: 15;
	layers: Record<Exclude<LayerName, "soil" | "density" | "territory">, LayerData>;
}

/** A save from before taxes were assigned to the governments that levy them and shared. */
export interface WorldStateV14 extends Omit<
	WorldState,
	| "version"
	| "neighbourhoods"
	| "advances"
	| "aggregates"
	| "agreements"
	| "aquifers"
	| "bills"
	| "chambers"
	| "config"
	| "content"
	| "deposits"
	| "floods"
	| "governance"
	| "governments"
	| "layers"
	| "opinion"
	| "providers"
	| "revenueSharing"
	| "river"
	| "roads"
	| "schools"
	| "utilities"
	| "exportMarket"
> {
	version: 14;
	config: SavedConfigV14;
	governments: Record<string, Omit<Government, "levies">>;
	layers: Record<Exclude<LayerName, "soil" | "density" | "territory">, LayerData>;
}

/** A save from before the climate drew each month's weather. */
export interface WorldStateV13 extends Omit<
	WorldState,
	| "version"
	| "neighbourhoods"
	| "advances"
	| "aggregates"
	| "agreements"
	| "aquifers"
	| "bills"
	| "chambers"
	| "config"
	| "content"
	| "deposits"
	| "floods"
	| "governance"
	| "governments"
	| "layers"
	| "opinion"
	| "providers"
	| "revenueSharing"
	| "river"
	| "roads"
	| "schools"
	| "utilities"
	| "weather"
	| "exportMarket"
> {
	version: 13;
	config: SavedConfigV13;
	governments: Record<string, Omit<Government, "levies">>;
	layers: Record<Exclude<LayerName, "soil" | "density" | "territory">, LayerData>;
}

/** A save from before governments could borrow. */
export interface WorldStateV12 extends Omit<
	WorldState,
	| "version"
	| "neighbourhoods"
	| "advances"
	| "aggregates"
	| "agreements"
	| "aquifers"
	| "bills"
	| "chambers"
	| "config"
	| "content"
	| "debt"
	| "deposits"
	| "floods"
	| "governance"
	| "governments"
	| "layers"
	| "opinion"
	| "providers"
	| "revenueSharing"
	| "river"
	| "roads"
	| "schools"
	| "utilities"
	| "weather"
	| "exportMarket"
> {
	version: 12;
	config: SavedConfigV13;
	governments: Record<string, Omit<Government, "levies">>;
	layers: Record<Exclude<LayerName, "soil" | "density" | "territory">, LayerData>;
}

/** A save from before residents held qualifications. */
export interface WorldStateV11 extends Omit<
	WorldState,
	| "version"
	| "neighbourhoods"
	| "advances"
	| "aggregates"
	| "agreements"
	| "aquifers"
	| "bills"
	| "chambers"
	| "config"
	| "content"
	| "debt"
	| "deposits"
	| "floods"
	| "governance"
	| "governments"
	| "layers"
	| "opinion"
	| "population"
	| "providers"
	| "revenueSharing"
	| "river"
	| "roads"
	| "schools"
	| "utilities"
	| "weather"
	| "exportMarket"
> {
	version: 11;
	config: SavedConfigV13;
	governments: Record<string, Omit<Government, "levies">>;
	layers: Record<Exclude<LayerName, "soil" | "density" | "territory">, LayerData>;
	population: Record<string, Omit<Demographics, "qualified">>;
}

/** A save from before the meter kept billing periods. */
export interface WorldStateV10 extends Omit<
	WorldState,
	| "version"
	| "neighbourhoods"
	| "advances"
	| "aggregates"
	| "agreements"
	| "aquifers"
	| "bills"
	| "chambers"
	| "config"
	| "content"
	| "debt"
	| "deposits"
	| "floods"
	| "governance"
	| "governments"
	| "layers"
	| "meter"
	| "opinion"
	| "population"
	| "providers"
	| "revenueSharing"
	| "river"
	| "roads"
	| "schools"
	| "utilities"
	| "weather"
	| "exportMarket"
> {
	version: 10;
	config: SavedConfigV13;
	governments: Record<string, Omit<Government, "levies">>;
	layers: Record<Exclude<LayerName, "soil" | "density" | "territory">, LayerData>;
	meter: UtilityMeter;
	population: Record<string, Omit<Demographics, "qualified">>;
}

/** A save from before governments held policies. */
export interface WorldStateV9 extends Omit<
	WorldState,
	| "version"
	| "neighbourhoods"
	| "advances"
	| "aggregates"
	| "agreements"
	| "aquifers"
	| "bills"
	| "chambers"
	| "config"
	| "content"
	| "debt"
	| "deposits"
	| "floods"
	| "governance"
	| "governments"
	| "layers"
	| "meter"
	| "opinion"
	| "population"
	| "providers"
	| "revenueSharing"
	| "river"
	| "roads"
	| "schools"
	| "utilities"
	| "weather"
	| "exportMarket"
> {
	version: 9;
	config: SavedConfigV13;
	governments: Record<string, Omit<Government, "policies" | "levies">>;
	layers: Record<Exclude<LayerName, "soil" | "density" | "territory">, LayerData>;
	meter: UtilityMeter;
	population: Record<string, Omit<Demographics, "qualified">>;
}

/** A save from before games had settings chosen at the start. */
export interface WorldStateV8 extends Omit<
	WorldState,
	| "version"
	| "neighbourhoods"
	| "advances"
	| "aggregates"
	| "agreements"
	| "aquifers"
	| "bills"
	| "chambers"
	| "config"
	| "content"
	| "debt"
	| "deposits"
	| "floods"
	| "governance"
	| "governments"
	| "layers"
	| "meter"
	| "opinion"
	| "population"
	| "providers"
	| "revenueSharing"
	| "river"
	| "roads"
	| "schools"
	| "utilities"
	| "weather"
	| "exportMarket"
> {
	version: 8;
	config: SavedConfigV8;
	governments: Record<string, Omit<Government, "policies" | "levies">>;
	layers: Record<Exclude<LayerName, "soil" | "density" | "territory">, LayerData>;
	meter: UtilityMeter;
	population: Record<string, Omit<Demographics, "qualified">>;
}

/** A save from before the city kept a monthly history. */
export interface WorldStateV7 extends Omit<
	WorldState,
	| "version"
	| "neighbourhoods"
	| "advances"
	| "aggregates"
	| "agreements"
	| "aquifers"
	| "bills"
	| "chambers"
	| "config"
	| "content"
	| "debt"
	| "deposits"
	| "floods"
	| "governance"
	| "governments"
	| "history"
	| "layers"
	| "meter"
	| "opinion"
	| "population"
	| "providers"
	| "revenueSharing"
	| "river"
	| "roads"
	| "schools"
	| "utilities"
	| "weather"
	| "exportMarket"
> {
	version: 7;
	config: SavedConfigV7;
	governments: Record<string, Omit<Government, "policies" | "levies">>;
	layers: Record<Exclude<LayerName, "soil" | "density" | "territory">, LayerData>;
	meter: UtilityMeter;
	population: Record<string, Omit<Demographics, "qualified">>;
}

/**
 * A save from before migration followed household budgets: no migration settings, no regional
 * labour pool, no service shortfall or recreation prices, and no inbound commuters.
 */
export interface WorldStateV6 extends Omit<
	WorldState,
	| "version"
	| "neighbourhoods"
	| "advances"
	| "aggregates"
	| "agreements"
	| "aquifers"
	| "bills"
	| "chambers"
	| "config"
	| "content"
	| "debt"
	| "deposits"
	| "floods"
	| "governance"
	| "governments"
	| "history"
	| "layers"
	| "meter"
	| "opinion"
	| "population"
	| "providers"
	| "revenueSharing"
	| "river"
	| "roads"
	| "schools"
	| "stats"
	| "utilities"
	| "weather"
	| "exportMarket"
> {
	version: 6;
	config: SavedConfigV6;
	governments: Record<string, Omit<Government, "policies" | "levies">>;
	layers: Record<Exclude<LayerName, "soil" | "density" | "territory">, LayerData>;
	meter: UtilityMeter;
	population: Record<string, Omit<Demographics, "qualified">>;
	stats: Omit<Stats, "inboundCommuters">;
}

/** A save from before money was kept in whole centavos: balances and ledger held currency units. */
export interface WorldStateV5 extends Omit<
	WorldState,
	| "version"
	| "neighbourhoods"
	| "advances"
	| "aggregates"
	| "agreements"
	| "aquifers"
	| "bills"
	| "chambers"
	| "config"
	| "content"
	| "debt"
	| "deposits"
	| "floods"
	| "governance"
	| "governments"
	| "history"
	| "layers"
	| "meter"
	| "opinion"
	| "population"
	| "providers"
	| "revenueSharing"
	| "river"
	| "roads"
	| "schools"
	| "stats"
	| "utilities"
	| "weather"
	| "exportMarket"
> {
	version: 5;
	config: SavedConfigV6;
	governments: Record<string, Omit<Government, "policies" | "levies">>;
	layers: Record<Exclude<LayerName, "soil" | "density" | "territory">, LayerData>;
	meter: UtilityMeter;
	population: Record<string, Omit<Demographics, "qualified">>;
	stats: Omit<Stats, "inboundCommuters">;
}

/** A save from before population changes were booked by cause. */
export interface WorldStateV4 extends Omit<
	WorldState,
	| "version"
	| "neighbourhoods"
	| "advances"
	| "aggregates"
	| "agreements"
	| "aquifers"
	| "bills"
	| "chambers"
	| "config"
	| "content"
	| "debt"
	| "deposits"
	| "floods"
	| "governance"
	| "governments"
	| "history"
	| "layers"
	| "meter"
	| "opinion"
	| "population"
	| "populationFlows"
	| "providers"
	| "revenueSharing"
	| "river"
	| "roads"
	| "schools"
	| "stats"
	| "utilities"
	| "weather"
	| "exportMarket"
> {
	version: 4;
	config: SavedConfigV6;
	governments: Record<string, Omit<Government, "policies" | "levies">>;
	layers: Record<Exclude<LayerName, "soil" | "density" | "territory">, LayerData>;
	meter: UtilityMeter;
	population: Record<string, Omit<Demographics, "qualified">>;
	stats: Omit<Stats, "inboundCommuters">;
}

/**
 * A save from before the road climb limit and the reclaimed water depth were part of the world's
 * configuration.
 */
export interface WorldStateV3 extends Omit<
	WorldState,
	| "version"
	| "neighbourhoods"
	| "advances"
	| "aggregates"
	| "agreements"
	| "aquifers"
	| "bills"
	| "chambers"
	| "config"
	| "content"
	| "debt"
	| "deposits"
	| "floods"
	| "governance"
	| "governments"
	| "history"
	| "layers"
	| "meter"
	| "opinion"
	| "population"
	| "populationFlows"
	| "providers"
	| "revenueSharing"
	| "river"
	| "roads"
	| "schools"
	| "stats"
	| "utilities"
	| "weather"
	| "exportMarket"
> {
	version: 3;
	config: SavedConfigV3;
	governments: Record<string, Omit<Government, "policies" | "levies">>;
	layers: Record<Exclude<LayerName, "soil" | "density" | "territory">, LayerData>;
	meter: UtilityMeter;
	population: Record<string, Omit<Demographics, "qualified">>;
	stats: Omit<Stats, "inboundCommuters">;
}

/**
 * A save from before land had a height in metres: its elevation layer held unitless noise from
 * 0 to 255, and grading had no prices.
 */
export interface WorldStateV2 extends Omit<
	WorldState,
	| "version"
	| "neighbourhoods"
	| "advances"
	| "aggregates"
	| "agreements"
	| "aquifers"
	| "bills"
	| "chambers"
	| "config"
	| "content"
	| "debt"
	| "deposits"
	| "floods"
	| "governance"
	| "governments"
	| "history"
	| "layers"
	| "meter"
	| "opinion"
	| "population"
	| "populationFlows"
	| "providers"
	| "revenueSharing"
	| "river"
	| "roads"
	| "schools"
	| "stats"
	| "utilities"
	| "weather"
	| "exportMarket"
> {
	version: 2;
	config: SavedConfigV2;
	governments: Record<string, Omit<Government, "policies" | "levies">>;
	layers: Record<Exclude<LayerName, "soil" | "density" | "territory">, LayerData>;
	meter: UtilityMeter;
	population: Record<string, Omit<Demographics, "qualified">>;
	stats: Omit<Stats, "inboundCommuters">;
}

/**
 * A save from before rent was priced per dwelling and spending followed income: `prices.rent`
 * and `prices.consumption` each charged every resident a flat amount.
 */
export interface WorldStateV1 extends Omit<
	WorldState,
	| "version"
	| "neighbourhoods"
	| "advances"
	| "aggregates"
	| "agreements"
	| "aquifers"
	| "bills"
	| "chambers"
	| "config"
	| "content"
	| "debt"
	| "deposits"
	| "floods"
	| "governance"
	| "governments"
	| "history"
	| "layers"
	| "meter"
	| "opinion"
	| "population"
	| "populationFlows"
	| "providers"
	| "revenueSharing"
	| "river"
	| "roads"
	| "schools"
	| "stats"
	| "utilities"
	| "weather"
	| "exportMarket"
> {
	version: 1;
	config: SavedConfigV1;
	governments: Record<string, Omit<Government, "policies" | "levies">>;
	layers: Record<Exclude<LayerName, "soil" | "density" | "territory">, LayerData>;
	meter: UtilityMeter;
	population: Record<string, Omit<Demographics, "qualified">>;
	stats: Omit<Stats, "inboundCommuters">;
}

/** A save from before waste collection: buildings made no waste and nobody collected it. */
export interface WorldStateV62 extends Omit<WorldState, "version" | "config"> {
	version: 62;
	config: Omit<WorldConfig, "settings"> & { settings: SettingsBeforeWaste };
}

/** A save from before a city could keep its land premiums for building. */
export interface WorldStateV67 extends Omit<WorldState, "version" | "config"> {
	version: 67;
	config: Omit<WorldConfig, "settings"> & { settings: SettingsBeforeLandIncome };
}

/** A save from before waste trucks wore the roads. */
export interface WorldStateV68 extends Omit<WorldState, "version" | "config"> {
	version: 68;
	config: Omit<WorldConfig, "settings"> & { settings: SettingsBeforeTruckWear };
}

/**
 * A save from before building lots: buildings stood on their footprints alone, and the zoned
 * strips between them belonged to no lot.
 */
export interface WorldStateV69 extends Omit<WorldState, "version" | "config"> {
	version: 69;
	config: Omit<WorldConfig, "settings"> & { settings: SettingsBeforeWageLevel };
}

/** A save from before the property tax: no government holds a property rate. */
export interface WorldStateV73 extends Omit<
	WorldState,
	"version" | "config" | "governments" | "litter"
> {
	version: 73;
	config: Omit<WorldConfig, "settings"> & { settings: SettingsBeforePropertyTax };
	governments: Record<
		string,
		Omit<Government, "taxRates"> & { taxRates: Omit<TaxRates, PropertyBand> }
	>;
}

/** A save from before the town wage level: its jobs pay the City of Buenos Aires' wages from the start. */
export interface WorldStateV71 extends Omit<WorldState, "version" | "config"> {
	version: 71;
	config: Omit<WorldConfig, "settings"> & { settings: SettingsBeforeWageLevel };
}

/** A save from before the calibrated peak hour: its peak held commutes alone. */
export interface WorldStateV75 extends Omit<WorldState, "version" | "config"> {
	version: 75;
	config: Omit<WorldConfig, "settings"> & { settings: SettingsBeforeTraffic };
}

/** A save from before street litter: no litter state, and its settings lack the switch. */
export interface WorldStateV74 extends Omit<WorldState, "version" | "config" | "litter"> {
	version: 74;
	config: Omit<WorldConfig, "settings"> & { settings: SettingsBeforeLitter };
}

/** A save from before waste was tolerated by class: everyone put up with it alike. */
export interface WorldStateV72 extends Omit<WorldState, "version" | "config"> {
	version: 72;
	config: Omit<WorldConfig, "settings"> & { settings: SettingsBeforeWasteTolerance };
}

/** A save from before streets had numbers: its segments carry none. */
export interface WorldStateV70 extends Omit<WorldState, "version" | "roads" | "config"> {
	version: 70;
	roads: Network<RoadNode, Omit<RoadSegment, "street" | "name">>;
	config: Omit<WorldConfig, "settings"> & { settings: SettingsBeforeWageLevel };
}

/** Any save the engine can resume; older shapes are migrated forward on restore. */
export type SavedWorldState =
	| WorldState
	| WorldStateV75
	| WorldStateV74
	| WorldStateV73
	| WorldStateV72
	| WorldStateV71
	| WorldStateV70
	| WorldStateV69
	| WorldStateV68
	| WorldStateV67
	| WorldStateV66
	| WorldStateV65
	| WorldStateV64
	| WorldStateV63
	| WorldStateV56
	| WorldStateV61
	| WorldStateV62
	| WorldStateV60
	| WorldStateV59
	| WorldStateV58
	| WorldStateV57
	| WorldStateV55
	| WorldStateV54
	| WorldStateV53
	| WorldStateV52
	| WorldStateV51
	| WorldStateV50
	| WorldStateV49
	| WorldStateV48
	| WorldStateV47
	| WorldStateV46
	| WorldStateV45
	| WorldStateV44
	| WorldStateV43
	| WorldStateV42
	| WorldStateV41
	| WorldStateV40
	| WorldStateV39
	| WorldStateV38
	| WorldStateV37
	| WorldStateV36
	| WorldStateV35
	| WorldStateV34
	| WorldStateV33
	| WorldStateV32
	| WorldStateV31
	| WorldStateV30
	| WorldStateV29
	| WorldStateV28
	| WorldStateV27
	| WorldStateV26
	| WorldStateV25
	| WorldStateV24
	| WorldStateV23
	| WorldStateV22
	| WorldStateV21
	| WorldStateV20
	| WorldStateV19
	| WorldStateV18
	| WorldStateV17
	| WorldStateV16
	| WorldStateV15
	| WorldStateV14
	| WorldStateV13
	| WorldStateV12
	| WorldStateV11
	| WorldStateV10
	| WorldStateV9
	| WorldStateV8
	| WorldStateV7
	| WorldStateV6
	| WorldStateV5
	| WorldStateV4
	| WorldStateV3
	| WorldStateV2
	| WorldStateV1;

/**
 * The operator of one or more schools or clinics. Capacity, staffing and enrolment are derived
 * from its buildings each day; the record keeps who runs it, who pays its costs and who
 * regulates it.
 */
export interface Provider {
	id: string;
	kind: "education" | "health";
	/** The account that pays its buildings' wages and upkeep and receives its payments. */
	account: string;
	/** A public provider is paid for through its government's own budget; a private one by contract. */
	operator: "public" | "private";
	/** The government that licenses it and holds the service's power over its territory. */
	regulator: string;
	/** Its buildings, in the order they joined. */
	buildings: string[];
	/** Minutes since the founding at which it opened. */
	founded: number;
}

/** A month of care of every kind. */
export interface CareByKind {
	primary: KindCare;
	emergency: KindCare;
	diagnostics: KindCare;
	inpatient: KindCare;
	surgery: KindCare;
	intensive: KindCare;
}

/**
 * One kind of care in a month, in its own units: what residents needed, what the city's buildings
 * gave, what hospitals elsewhere in the province took, and what was left, by why.
 */
export interface KindCare {
	need: number;
	treated: number;
	referred: number;
	unreached: number;
	full: number;
	/** City capacity standing idle for want of a module it depends on, such as beds without an emergency department. */
	blocked: number;
}

/** People a school or clinic did not serve, by why: none within reach, or every one reached full. */
export interface ServiceShortfall {
	unreached: number;
	full: number;
}

/** A month of care bills: what clinics charged and how it was paid, in centavos. */
export interface CareClaims {
	charged: number;
	privatePays: number;
	publicPays: number;
	/** What households paid at once. */
	paidNow: number;
	/** What the state advanced to clinics for households, to be repaid in instalments. */
	advanced: number;
	/** What nobody paid, which clinics forgo. */
	unpaid: number;
	repaid: number;
	writtenOff: number;
	/** Advances households still owe after this month. */
	owed: number;
}

/** One grade of one stage, and of one track in a tracked stage, by exam-score band. */
export interface SchoolGrade {
	stage: string;
	/** The grade within its stage, from 1. */
	grade: number;
	track: string | null;
	bands: number[];
}

/** An academic year's exams: who sat them, how they progressed, and who graduated with what. */
export interface ExamResults {
	sitting: number;
	promoted: number;
	repeating: number;
	droppedOut: number;
	/** Graduates of each stage's final grade, by the qualification they earned. */
	graduates: Record<string, number>;
	/** Graduates who scored in the honours band. */
	honours: number;
	/** Pupils who reached each scholarship tier at the exams, held for the year that follows. */
	scholars?: Record<string, number>;
	/** Pupils entering a tracked stage who took the general track for want of room in their own. */
	withoutRoom?: number;
}

/**
 * The road costs one measurement of travel times reads: every segment's ends, minutes and metres
 * in id order, each district's entry node, and the network's size when it was taken.
 */
export interface TravelSnapshot {
	/** Each road link; `free` is its minutes on empty roads, absent from snapshots saved before it. */
	links: Array<[from: string, to: string, minutes: number, meters: number, free?: number]>;
	sources: Array<string | null>;
	segments: number;
	nodes: number;
}

/** City bus lines as drawn, and the service each runs this week. */
export interface TransitState {
	lines: Record<string, BusLine>;
	/** Frozen at each week's start; traffic, riders and the buses on the roads read only this. */
	service: BusService[];
	/** A car's running cost per km as the week began, which commuters weigh the bus against. */
	carPerKm?: number;
	/** The corridor the transport advisor last proposed a line for, open until a line serves it. */
	corridor?: CorridorAdvice;
	/**
	 * Corridors already proposed, keyed "from-to", with their drivers when proposed: one is
	 * proposed again only once its drivers grow by half.
	 */
	proposed?: Record<string, number>;
}

/** A corridor worth a line, as the advisor proposes it: its ends, its drivers and the line. */
export interface CorridorAdvice {
	/** District indexes, `from` below `to`. */
	from: number;
	to: number;
	/** Drivers a working day the suggested line would take out of their cars. */
	drivers: number;
	/** Free-flow minutes by car between them. */
	minutes: number;
	/** The suggested line's road nodes and buses an hour, which the page opens as a draft. */
	waypoints: string[];
	frequency: number;
}

/** A bus line as the player drew it, with what it carried and cost last. */
export interface BusLine {
	/** "tl-<n>". */
	id: string;
	/**
	 * What riders call it, numbered in the order lines are built; a line saved before numbering
	 * reads the number in its id.
	 */
	number?: number;
	/** A name the player gave it, shown after its number; absent while it has none. */
	name?: string;
	/** The government that runs and pays for it. */
	operator: string;
	/** The bus depot building its buses are kept at. */
	depot: string;
	/** The road nodes the player picked, in order; the route runs through them. */
	waypoints: string[];
	/** Road segments in running order from the first waypoint. */
	route: string[];
	/** Road nodes the line stops at, in running order. */
	stops: string[];
	/** Buses an hour each way at the peak; off-peak runs half. */
	frequency: number;
	/** Buses the line owns. */
	fleet: number;
	/** Rides a working day, from the last week's traffic. */
	ridersPerDay: number;
	/** The last closed month's costs and fares, in centavos; zeros before the first. */
	lastMonth: { crew: number; fuel: number; maintenance: number; renewal: number; fares: number };
	/** How full its buses ran at last week's peak, the cue to change its frequency. */
	load: "empty" | "fine" | "full";
	/** Rides a working day it would carry with room for everyone, from the last week. */
	wanted?: number;
	/** Minutes last week's peak traffic added to its round trip over empty streets. */
	late?: number;
}

/** One line's service for a week: its stops, the minutes between them and what it runs. */
export interface BusService {
	line: string;
	stops: string[];
	/** Riding minutes from each stop to the next, dwell included. */
	legs: number[];
	route: string[];
	/** Buses an hour each way at the peak, as many as the fleet sustains. */
	frequency: number;
	/** Route length one way. */
	km: number;
	/** Minutes out and back. */
	cycle: number;
	/** The share of the riders who would take it that it has room for at the peak; 1 when absent. */
	carried?: number;
}

/** The peak-hour assignment's method, its last flows and a large city's week under way. */
export interface TrafficState {
	method: "exact" | "junction";
	/** Each segment's peak-hour passenger-car units, `[forward, back]`, from the last assignment. */
	flows: Record<string, [number, number]>;
	/** Averaging rounds behind `flows`, which sets how much the next round moves them. */
	rounds: number;
	/** Sampled homes' far trips by their own routes and from their junctions, averaged like flows. */
	samples?: number[];
	run: TrafficRun | null;
}

/**
 * A week of junction assignment frozen at its start: the network, where trips start and end, and
 * the gravity model's column weights. Each hour routes a share of its `units`; arrays are flat.
 */
export interface TrafficRun {
	/** The segment behind each edge. */
	segments: string[];
	nodes: number;
	/** `[from, to, freeFlowMinutes, capacity, meters]` per edge. */
	links: number[];
	/** Each district's junction node, or -1 to route its homes one by one. */
	junctions: number[];
	/** `[district, node, share, toSink]` per home node, by district then node. */
	homes: number[];
	/** `[district, node, share]` per job node, by district then node. */
	pulls: number[];
	/** Each district's gravity weight as a destination. */
	columns: number[];
	/** Peak-hour commuter cars each district sends to jobs in the city. */
	productions: number[];
	/** Peak-hour cars from the regional entry to each district's jobs. */
	inbound: number[];
	/** The regional entry's node, or -1. */
	sink: number;
	/** Units routed so far, over every round. */
	done: number;
	/** Averaging rounds behind `flows`, which sets how much the next round moves them. */
	rounds: number;
	/** Extra free-flow time per unit of traffic past capacity; absent keeps the BPR curve. */
	queueSlope?: number;
	/** The flows this week's rounds average into, `[forward…, back…]` per edge. */
	flows: number[];
	/** This round's load so far, laid out as `flows`. */
	load: number[];
	/**
	 * This round's vehicle-metres so far: `[routed whole, far from junctions, sampled homes' own
	 * routes, the same trips from their junctions]`; the samples scale the far trips' length.
	 */
	driven: number[];
	/** Vehicle-metres the last finished round's trips drove. */
	drove: number;
	/** Sampled homes' far trips by their own routes and from their junctions, averaged like flows. */
	samples: number[];
}

/** The travel times readers use, and the next ones, measured up to row `cursor`. */
export interface TravelState {
	measured: TravelSnapshot | null;
	next: TravelSnapshot | null;
	cursor: number;
	/** Whether the measurement under way already restarted for a road change; it restarts once. */
	restarted?: boolean;
}

/** What a town's institutes and universities teach, whom they graduated and who moved for it. */
/**
 * A private university's standing: the consecutive intakes too few could pay for, and once it
 * announces it will close, the time it closes, after which it teaches nobody.
 */
export interface PrivateCampus {
	shortIntakes: number;
	/** Minutes since the founding at which it closes; null while it is not closing. */
	closing: number | null;
	closed: boolean;
}

export interface HigherEducationStats {
	/** Seats staffed institutes and universities hold within reach of students' homes. */
	seats: number;
	students: number;
	/** The city's students at universities elsewhere. */
	away?: number;
	/** Secondary graduates who left at the last academic year's close to study elsewhere. */
	leftToStudy?: number;
	/** Graduates who studied away and came back for a job asking for their degree. */
	returned?: number;
	/** Students from the region who came to live in the city for a first-year seat. */
	regional?: number;
	/** The city's university graduates who left for want of a job asking for their degree. */
	drained?: number;
	/** Share of lecturing posts filled, 1 when the province staffs them or any staff is allowed. */
	staffed: number;
	/** Students admitted at the last academic year's close, from the city and the region. */
	entrants: number;
	/** Graduates of the last academic year's close, by the qualification they now hold. */
	graduates: Record<string, number>;
	/** Whether the province runs the institutes, which it does for a town of 5,000 or more. */
	funded: boolean;
	/** The governments' last monthly grant for running institutes and universities, in centavos. */
	grant?: number;
	/** Students at the city's private universities. */
	privateStudents?: number;
	/** Households' last monthly tuition to private universities, in centavos. */
	tuition?: number;
	/** Private universities that announced they will close, with the time each closes. */
	closing?: Array<{ building: string; at: number }>;
	/** Private universities still admitting whose last intake was short, one away from closing. */
	shortIntake?: number;
	/** Students moved to public seats or sent to study away when a private university closed. */
	transferred?: number;
	/** Physicians training as specialists on the city's wards. */
	residency?: ResidencyStats;
}

/**
 * The city's residencies: places on its wards, physicians in them, those who started at the last
 * academic year's close, the specialists working and those surgery and intensive care need, and
 * the clinical staff, in posts, that supervising specialists spend teaching.
 */
export interface ResidencyStats {
	places: number;
	residents: number;
	entrants: number;
	specialists: number;
	needed: number;
	teaching: number;
}
