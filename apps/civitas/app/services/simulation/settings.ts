/**
 * Per-game settings: the gameplay rules a player chooses when a game starts, saved with it in
 * `config.settings` and kept for good. Three presets fill every setting; the catalog describes
 * each one so a new-game screen can offer the presets and an advanced panel without its own rules.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";

import type { Fertility } from "./demography";

/** The named starting points a new game offers. */
export type PresetId = "realistic" | "relaxed" | "sandbox";

/**
 * Every per-game setting. Each key belongs to the system that reads it; a key nothing reads
 * yet is saved anyway, so a game keeps the rule its player chose once that system lands.
 */
export interface GameSettings {
	/** The preset the settings started from; changed keys keep its name. */
	preset: PresetId;
	/** `sandbox` lets the player act as every government; `municipal` as the city's only. */
	mode: "sandbox" | "municipal";
	/** `bills`: the player's tax rates, laws and borrowing pass the city chamber's vote; `decree`: they apply at once. */
	legislature: "bills" | "decree";
	/** `proposes`: opposition blocs propose tax changes of their own when their trigger holds; `silent`: only the player proposes. */
	opposition: "proposes" | "silent";
	/** `shared` assigns taxes as the scenario's constitution does and shares them back; `local` lets the city levy every tax. */
	taxAssignment: "shared" | "local";
	landTenure: "leasehold" | "freehold";
	leaseYearsResidential: number;
	leaseYearsCommercial: number;
	leaseYearsIndustrial: number;
	leaseRenewal: "unless-planned" | "always-revert";
	renewalPrice: "premium" | "free";
	leaseResale: "free" | "transfer-duty" | "forbidden";
	/** The duty's share of a resale price, charged when `leaseResale` is `transfer-duty`. */
	leaseTransferDuty: number;
	groundRent: "none" | "share-of-premium";
	landPricing: "tender" | "posted";
	/** A tender's reserve as a share of the lot's assessed value. */
	reservePrice: number;
	/** `monthly`: the premium is paid in instalments over the lease; `upfront`: all at its start. */
	premiumPayment: "monthly" | "upfront";
	/**
	 * `building`: land premiums go to the government's capital fund, spent only on building and
	 * land; `spendable`: they join the treasury and pay running costs too.
	 */
	landIncome: "building" | "spendable";
	startYear: number;
	retireTechnology: "by-era" | "never";
	privateRenovation: "when-it-pays" | "on-order";
	failures: "off" | "rare" | "normal" | "frequent";
	/**
	 * How fast buildings and roads wear: `slow` at half the pace, and `original`, for saves from
	 * before version 41, by the rules they were played with.
	 */
	wear: "on" | "slow" | "off" | "original";
	/**
	 * Whether the waste trucks' early-morning passes wear the roads they drive, as heavy vehicles
	 * do; `off` keeps the wear of saves from before trucks joined the roads.
	 */
	truckWear: "on" | "off";
	repairs: "crews-and-depots" | "instant";
	busOperation: "public" | "contracted";
	/**
	 * Who rides the buses: every commuter for whom the bus beats their other way to work, or
	 * only drivers, as games saved before people without a car rode played.
	 */
	transitRiders: "everyone" | "drivers";
	/**
	 * What the morning peak holds and how roads slow under it: commutes, errands and vans, with
	 * queues past capacity and more drivers on longer trips; `light` keeps older saves' commutes alone.
	 */
	traffic: "calibrated" | "light";
	weather: "normal" | "steady";
	climateTrend: "none" | "warming";
	hazards: "on" | "off";
	hazardFrequency: "rare" | "frequent";
	resourceDiscovery: "survey" | "revealed";
	/**
	 * Whether sewers, treatment works and cesspits are simulated: `modelled` lets streets lay
	 * sewers once the city has an outfall; saves from before it play with it off.
	 */
	sanitation: "modelled" | "off";
	/**
	 * Which new buildings developers start only where a sewer reaches the lot, in a game that
	 * simulates sanitation: homes above 150 residents a hectare, every zoned building, or none.
	 * Standing buildings keep working whatever it says.
	 */
	sewerRequirement: "dense" | "everywhere" | "nowhere";
	/** Whether schools and clinics need qualified teachers and clinical staff to serve anyone. */
	staffing: "qualified" | "any";
	/** Whether streets lay fibre and buildings draw on it; saves from before it play with it on. */
	internet: "on" | "off";
	/** Whether streets lay gas mains, or every building heats with power; older saves play with it on. */
	gas: "on" | "off";
	/**
	 * How the outside market and the region follow the city: `fixed` keeps them constant, the others
	 * let them grow with it at a capped yearly rate; saves from before it play `fixed`.
	 */
	growthPace: "fixed" | "slow" | "normal" | "fast";
	/** How hard rent burden pushes households to cheaper homes and out of the city. */
	housingPressure: "full" | "soft" | "off";
	/**
	 * How the world oil price moves, which every fuel and gas price follows: `steady` holds it at
	 * the base, `normal` drifts with occasional shocks, `volatile` doubles the noise and triples
	 * the shocks; saves from before it play `steady`.
	 */
	oilMarket: "steady" | "normal" | "volatile";
	/**
	 * Whether households buy the fuel their cars burn commuting and shops the fuel their freight
	 * burns; saves from before it play with both free.
	 */
	vehicleFuel: "bought" | "free";
	/**
	 * Whether residents of pension age draw a national pension paid from outside the city; saves
	 * from before it pay none.
	 */
	pensions: "national" | "none";
	/** Whether diesel generators buy the fuel they burn; saves from before it play with it free. */
	generationFuel: "bought" | "free";
	/** Whether residents judge the state of the streets they drive; saves from before it leave them out. */
	streetsOpinion: "judged" | "ignored";
	/**
	 * How much a town without schools or care loses as word of it spreads: `felt` up to about a
	 * quarter of its residents by 10,000, `light` a few percent; saves from before it play `light`.
	 */
	missingServices: "felt" | "light";
	/** Whether long exposure to dirty air and noise adds to care need; saves from before it ignore it. */
	exposureCare: "counted" | "ignored";
	/**
	 * Whether a job pays for the qualification it uses or every job pays the same; saves from
	 * before it keep the same wage for every job.
	 */
	wages: "qualified" | "flat";
	/**
	 * Whether rents fall below their level while many homes stand empty; saves from before it
	 * hold rents at the level.
	 */
	vacancyRents: "fall" | "hold";
	/**
	 * Where the city may build: `open` on the whole map; `province` within its limits, adding land
	 * bought from the province; `neighbours` also from neighbouring municipalities that agree.
	 */
	cityLimits: "open" | "province" | "neighbours";
	/** What land bought to extend the city's limits costs: `half` asks half its price. */
	landPurchase: "full" | "half";
	/** The map a new game is founded on; a world's own size is in its config. */
	mapSize: MapSize;
	/**
	 * Whether secondary graduates with no university within reach leave to study and come back
	 * for the jobs that await them; saves from before it keep every student at home.
	 */
	studentMigration: "counted" | "ignored";
	/** Which government pays a large city's university to run: the nation, the province or the city. */
	universityFunding: "nation" | "province" | "city";
	/** How many children residents have: as Argentines do today, or at the higher rates of saves from before it. */
	fertility: Fertility;
	/**
	 * Whether households buy locally only as far as the city's shops serve them, spending the rest
	 * in the region; saves from before it buy everything from the city's businesses.
	 */
	shopping: "local-shops" | "anywhere";
	/**
	 * Whether each class owns, rents or lives informally in the city's shares, so only renters pay
	 * rent in cash and owners pay their building's fees; saves from before it pay every home's rent.
	 */
	tenure: "census" | "everyone-rents";
	/**
	 * Who owns the city's businesses: mostly owners outside it, so residents take a fifth of the
	 * dividends, or, in saves from before it, residents themselves, taking four fifths.
	 */
	ownership: "mostly-outside" | "residents";
	/**
	 * Which classes newcomers belong to: the class the posts they come for pay, so a city's jobs
	 * shape its classes, or, in saves from before it, the City of Buenos Aires' own mix.
	 */
	arrivals: "open-posts" | "city-mix";
	/**
	 * Whether buildings make waste the city must collect and bury; `off` makes none, as games did
	 * before waste and as saves from before it play until their player turns it on.
	 */
	waste: "collected" | "off";
	/**
	 * Whether residents judge how long they take to get to work; saves from before it leave it
	 * out, and new games too until residents without a car can ride the buses.
	 */
	commuteOpinion: "judged" | "ignored";
	/**
	 * What a new town pays: less than the City of Buenos Aires, rising as its jobs and labour
	 * market earn it, or, in saves from before it, the City's own pay from the start.
	 */
	wageLevel: "town" | "city";
	/**
	 * Who puts up with uncollected waste: by class, so the poor keep coming for work while the
	 * better-off stop coming and leave, or, in saves from before it, everyone alike.
	 */
	wasteTolerance: "by-class" | "everyone";
	/**
	 * What land is valued on: as a city grows past a small town, the rent its residents actually
	 * pay at its wage level, or, in saves from before it, every home renting at full list price.
	 */
	landValuation: "rent-paid" | "list-rent";
	/**
	 * Whether the city levies a yearly property tax on homes' rental value, which occupants pay
	 * beside their rent; saves from before it levy none.
	 */
	propertyTax: "levied" | "none";
	/**
	 * Whether people drop litter where they walk, which sweeping, bins and a taught habit keep off
	 * the streets; saves from before it play without it.
	 */
	streetLitter: "simulated" | "off";
}

/** The maps a new game may be founded on, by tiles of 10 m along each side. */
export type MapSize = "full" | "large" | "medium" | "classic";

/** Each map size's tiles across and down: the full map is real Buenos Aires at 10 m a tile. */
export const MAP_SIZES: Readonly<Record<MapSize, { width: number; height: number }>> = {
	full: { width: 1_420, height: 1_420 },
	large: { width: 1_024, height: 1_024 },
	medium: { width: 512, height: 512 },
	classic: { width: 128, height: 96 },
};

/** The settings a player chooses, with the preset's name kept apart. */
export type SettingKey = Exclude<keyof GameSettings, "preset">;

/** What a new-game screen groups its advanced panel by. */
export type SettingGroup =
	| "government"
	| "land"
	| "technology"
	| "infrastructure"
	| "transport"
	| "environment"
	| "services"
	| "economy";

/** A setting picked from a fixed list of values. */
export interface ChoiceSetting {
	key: SettingKey;
	group: SettingGroup;
	kind: "choice";
	options: readonly string[];
	/** The decision record that defines the rule. */
	record: string;
}

/** A setting set to a number in a range, in `step`s from `min`. */
export interface NumberSetting {
	key: SettingKey;
	group: SettingGroup;
	kind: "number";
	min: number;
	max: number;
	step: number;
	unit: "years" | "share" | "year";
	record: string;
}

/** One setting's description, in the order an advanced panel shows them. */
export type SettingDefinition = ChoiceSetting | NumberSetting;

/** Builds a choice entry; the options read in the order a panel lists them. */
function choice(
	key: SettingKey,
	group: SettingGroup,
	record: string,
	options: readonly string[],
): ChoiceSetting {
	return { key, group, kind: "choice", options, record };
}

/** Builds a number entry. */
function number(
	key: SettingKey,
	group: SettingGroup,
	record: string,
	range: { min: number; max: number; step: number; unit: NumberSetting["unit"] },
): NumberSetting {
	return { key, group, kind: "number", ...range, record };
}

/**
 * Every setting, in display order. A system that reads a new rule adds its key here, to
 * `GameSettings` and to each preset; the catalog test fails until all three agree.
 */
export const SETTINGS: readonly SettingDefinition[] = [
	choice("mode", "government", "ADR-028", ["municipal", "sandbox"]),
	choice("taxAssignment", "government", "ADR-031", ["shared", "local"]),
	choice("legislature", "government", "ADR-029", ["bills", "decree"]),
	choice("opposition", "government", "ADR-049", ["proposes", "silent"]),
	choice("landTenure", "land", "ADR-015", ["leasehold", "freehold"]),
	number("leaseYearsResidential", "land", "ADR-015", { min: 1, max: 999, step: 1, unit: "years" }),
	number("leaseYearsCommercial", "land", "ADR-015", { min: 1, max: 999, step: 1, unit: "years" }),
	number("leaseYearsIndustrial", "land", "ADR-015", { min: 1, max: 999, step: 1, unit: "years" }),
	choice("leaseRenewal", "land", "ADR-015", ["unless-planned", "always-revert"]),
	choice("renewalPrice", "land", "ADR-015", ["premium", "free"]),
	choice("leaseResale", "land", "ADR-015", ["free", "transfer-duty", "forbidden"]),
	number("leaseTransferDuty", "land", "ADR-015", { min: 0, max: 0.5, step: 0.005, unit: "share" }),
	choice("groundRent", "land", "ADR-015", ["none", "share-of-premium"]),
	choice("landPricing", "land", "ADR-015", ["tender", "posted"]),
	number("reservePrice", "land", "ADR-015", { min: 0, max: 1, step: 0.05, unit: "share" }),
	choice("premiumPayment", "land", "ADR-015", ["monthly", "upfront"]),
	choice("landIncome", "land", "ADR-015", ["building", "spendable"]),
	number("startYear", "technology", "ADR-016", { min: 1850, max: 2100, step: 1, unit: "year" }),
	choice("retireTechnology", "technology", "ADR-016", ["by-era", "never"]),
	choice("privateRenovation", "technology", "ADR-016", ["when-it-pays", "on-order"]),
	choice("failures", "infrastructure", "ADR-018", ["off", "rare", "normal", "frequent"]),
	choice("wear", "infrastructure", "ADR-018", ["on", "slow", "off", "original"]),
	choice("repairs", "infrastructure", "ADR-018", ["crews-and-depots", "instant"]),
	choice("truckWear", "infrastructure", "ADR-057", ["on", "off"]),
	choice("busOperation", "transport", "ADR-021", ["public", "contracted"]),
	choice("transitRiders", "transport", "ADR-062", ["everyone", "drivers"]),
	choice("traffic", "transport", "ADR-066", ["calibrated", "light"]),
	choice("weather", "environment", "ADR-036", ["normal", "steady"]),
	choice("climateTrend", "environment", "ADR-036", ["none", "warming"]),
	choice("hazards", "environment", "ADR-038", ["on", "off"]),
	choice("hazardFrequency", "environment", "ADR-038", ["rare", "frequent"]),
	choice("resourceDiscovery", "environment", "ADR-037", ["survey", "revealed"]),
	choice("sanitation", "environment", "ADR-040", ["modelled", "off"]),
	choice("sewerRequirement", "environment", "ADR-040", ["dense", "everywhere", "nowhere"]),
	choice("staffing", "services", "ADR-033", ["qualified", "any"]),
	choice("growthPace", "economy", "ADR-054", ["fixed", "slow", "normal", "fast"]),
	choice("internet", "infrastructure", "ADR-044", ["on", "off"]),
	choice("gas", "infrastructure", "ADR-044", ["on", "off"]),
	choice("housingPressure", "land", "ADR-051", ["full", "soft", "off"]),
	choice("oilMarket", "economy", "ADR-045", ["steady", "normal", "volatile"]),
	choice("generationFuel", "economy", "ADR-045", ["bought", "free"]),
	choice("vehicleFuel", "economy", "ADR-045", ["bought", "free"]),
	choice("pensions", "economy", "ADR-051", ["national", "none"]),
	choice("streetsOpinion", "government", "ADR-029", ["judged", "ignored"]),
	choice("missingServices", "services", "ADR-034", ["felt", "light"]),
	choice("exposureCare", "services", "ADR-035", ["counted", "ignored"]),
	choice("wages", "economy", "ADR-051", ["qualified", "flat"]),
	choice("vacancyRents", "land", "ADR-051", ["fall", "hold"]),
	choice("cityLimits", "land", "ADR-055", ["open", "province", "neighbours"]),
	choice("landPurchase", "land", "ADR-055", ["full", "half"]),
	choice("mapSize", "land", "ADR-055", ["full", "large", "medium", "classic"]),
	choice("studentMigration", "services", "ADR-034", ["counted", "ignored"]),
	choice("universityFunding", "services", "ADR-034", ["nation", "province", "city"]),
	choice("fertility", "economy", "ADR-034", ["today", "high"]),
	choice("shopping", "economy", "ADR-051", ["local-shops", "anywhere"]),
	choice("tenure", "economy", "ADR-051", ["census", "everyone-rents"]),
	choice("ownership", "economy", "ADR-051", ["mostly-outside", "residents"]),
	choice("arrivals", "economy", "ADR-051", ["open-posts", "city-mix"]),
	choice("waste", "services", "ADR-057", ["collected", "off"]),
	choice("commuteOpinion", "government", "ADR-063", ["judged", "ignored"]),
	choice("wageLevel", "economy", "ADR-051", ["town", "city"]),
	choice("wasteTolerance", "government", "ADR-057", ["by-class", "everyone"]),
	choice("landValuation", "land", "ADR-015", ["rent-paid", "list-rent"]),
	choice("propertyTax", "government", "ADR-031", ["levied", "none"]),
	choice("streetLitter", "government", "ADR-065", ["simulated", "off"]),
];

/** Each record's own defaults: the game as the decision records describe it. */
const REALISTIC: GameSettings = {
	preset: "realistic",
	mode: "municipal",
	taxAssignment: "shared",
	legislature: "bills",
	opposition: "proposes",
	landTenure: "leasehold",
	leaseYearsResidential: 99,
	leaseYearsCommercial: 60,
	leaseYearsIndustrial: 30,
	leaseRenewal: "unless-planned",
	renewalPrice: "premium",
	leaseResale: "free",
	leaseTransferDuty: 0.02,
	groundRent: "none",
	landPricing: "tender",
	reservePrice: 0.7,
	premiumPayment: "monthly",
	landIncome: "building",
	startYear: 2025,
	retireTechnology: "by-era",
	privateRenovation: "when-it-pays",
	failures: "normal",
	wear: "on",
	repairs: "crews-and-depots",
	truckWear: "on",
	busOperation: "public",
	transitRiders: "everyone",
	traffic: "calibrated",
	weather: "normal",
	climateTrend: "none",
	hazards: "on",
	hazardFrequency: "rare",
	resourceDiscovery: "survey",
	sanitation: "modelled",
	sewerRequirement: "dense",
	staffing: "qualified",
	internet: "on",
	gas: "on",
	growthPace: "fixed",
	housingPressure: "full",
	oilMarket: "normal",
	generationFuel: "bought",
	vehicleFuel: "bought",
	pensions: "national",
	streetsOpinion: "judged",
	missingServices: "felt",
	exposureCare: "counted",
	wages: "qualified",
	vacancyRents: "fall",
	cityLimits: "neighbours",
	landPurchase: "full",
	mapSize: "full",
	studentMigration: "counted",
	universityFunding: "nation",
	fertility: "today",
	shopping: "local-shops",
	tenure: "census",
	ownership: "mostly-outside",
	arrivals: "open-posts",
	waste: "collected",
	commuteOpinion: "ignored",
	wageLevel: "town",
	wasteTolerance: "by-class",
	landValuation: "rent-paid",
	propertyTax: "levied",
	streetLitter: "simulated",
};

/**
 * The PRESETS a new game offers. Relaxed softens every system's surprises, asks 40% of land's
 * value and sells land beyond the limits at half price from the province alone; Sandbox also
 * gives the player every government and the whole map, and switches surprises and wear off.
 */
export const PRESETS: Readonly<Record<PresetId, GameSettings>> = {
	realistic: REALISTIC,
	relaxed: {
		...REALISTIC,
		preset: "relaxed",
		taxAssignment: "local",
		legislature: "decree",
		opposition: "silent",
		renewalPrice: "free",
		landPricing: "posted",
		reservePrice: 0.4,
		retireTechnology: "never",
		failures: "rare",
		wear: "slow",
		housingPressure: "soft",
		missingServices: "light",
		weather: "steady",
		oilMarket: "steady",
		resourceDiscovery: "revealed",
		cityLimits: "province",
		landPurchase: "half",
		sewerRequirement: "nowhere",
	},
	sandbox: {
		...REALISTIC,
		preset: "sandbox",
		mode: "sandbox",
		taxAssignment: "local",
		legislature: "decree",
		opposition: "silent",
		renewalPrice: "free",
		landPricing: "posted",
		reservePrice: 0.4,
		retireTechnology: "never",
		failures: "off",
		wear: "off",
		repairs: "instant",
		weather: "steady",
		oilMarket: "steady",
		hazards: "off",
		resourceDiscovery: "revealed",
		sanitation: "off",
		sewerRequirement: "nowhere",
		staffing: "any",
		internet: "off",
		gas: "off",
		housingPressure: "off",
		missingServices: "light",
		cityLimits: "open",
		waste: "off",
	},
};

/** What a new game plays by unless its player picks otherwise. */
export const DEFAULT_SETTINGS: GameSettings = PRESETS.realistic;

/** Why one key of a settings object was refused. */
export interface SettingIssue {
	key: string;
	problem: "missing" | "unknown-setting" | "unknown-option" | "out-of-range" | "wrong-type";
}

/** Settings a game cannot start with, listing every problem at once. */
export class InvalidSettings extends Error {
	readonly issues: SettingIssue[];

	constructor(issues: SettingIssue[]) {
		super(`Invalid game settings: ${issues.map((issue) => issue.key).join(", ")}`);
		this.name = "InvalidSettings";
		this.issues = issues;
	}
}

/** Whether a value fits its setting: a listed option, or a number on the range's steps. */
function checkValue(setting: SettingDefinition, value: unknown): SettingIssue["problem"] | null {
	if (setting.kind === "choice") {
		if (typeof value !== "string") return "wrong-type";
		return setting.options.includes(value) ? null : "unknown-option";
	}
	if (typeof value !== "number" || !Number.isFinite(value)) return "wrong-type";
	if (value < setting.min || value > setting.max) return "out-of-range";
	let steps = (value - setting.min) / setting.step;
	return Math.abs(steps - Math.round(steps)) < 1e-9 ? null : "out-of-range";
}

/**
 * Checks settings read from outside the engine (a new-game form, a stored choice) against the
 * catalog. Every key must be present and valid, and no other key may appear.
 */
export function parseSettings(input: unknown): Result<GameSettings, InvalidSettings> {
	if (typeof input !== "object" || input === null || Array.isArray(input)) {
		return failure(new InvalidSettings([{ key: "settings", problem: "wrong-type" }]));
	}
	let record = input as Record<string, unknown>;
	let issues: SettingIssue[] = [];
	if (!Object.hasOwn(record, "preset")) issues.push({ key: "preset", problem: "missing" });
	else if (!Object.hasOwn(PRESETS, String(record["preset"]))) {
		issues.push({ key: "preset", problem: "unknown-option" });
	}
	for (let setting of SETTINGS) {
		if (!Object.hasOwn(record, setting.key)) {
			issues.push({ key: setting.key, problem: "missing" });
			continue;
		}
		let problem = checkValue(setting, record[setting.key]);
		if (problem !== null) issues.push({ key: setting.key, problem });
	}
	let known = new Set<string>(["preset", ...SETTINGS.map((setting) => setting.key)]);
	for (let key of Object.keys(record)) {
		if (!known.has(key)) issues.push({ key, problem: "unknown-setting" });
	}
	if (issues.length > 0) return failure(new InvalidSettings(issues));
	return success({ ...(record as unknown as GameSettings) });
}

/**
 * A preset with the advanced panel's changes applied, checked as a whole.
 *
 * @example settingsFor("relaxed", { busOperation: "contracted" })
 */
export function settingsFor(
	preset: PresetId,
	overrides: Partial<Omit<GameSettings, "preset">> = {},
): Result<GameSettings, InvalidSettings> {
	return parseSettings({ ...PRESETS[preset], ...overrides, preset });
}
