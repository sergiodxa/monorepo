/**
 * The advisors' matters: what each advisor can raise, the engine messages that raise it and the
 * figures its lines may quote. The page keeps which matters are open and for how long; this
 * module only reads the engine's own reasons, so the engine explains itself unchanged.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { WorldChange } from "../simulation/changes";
import type { Message, MessageId, ParamKind } from "../simulation/messages";
import type { ResidencyStats, Stats } from "../simulation/types";

import { BUILDING_TYPES } from "../simulation/catalog";
import { GENERATOR_LITRES_PER_KWH, dieselPrice } from "../simulation/fuel";

/** The seven advisors, each owning one area of the city. */
export const ADVISORS = [
	"treasury",
	"utilities",
	"streets",
	"services",
	"planning",
	"environment",
	"politics",
] as const;

/** One of the advisors. */
export type AdvisorId = (typeof ADVISORS)[number];

/** A problem to act on, something coming, or good news. */
export type Tone = "problem" | "warning" | "good";

/**
 * How pressing a matter's lines sound: `first` when it opens, `lasting` once it has held a full
 * month, `severe` past its own threshold.
 */
export type Level = "first" | "lasting" | "severe";

/** Which advisor answers a piece of advice that costs money or needs a law. */
export type Rejoinder = "cost" | "law";

/** What an advisor can raise and what its lines may quote. */
export interface Matter {
	advisor: AdvisorId;
	tone: Tone;
	/** The levels it has lines for; every matter has `first`. */
	levels: ReadonlyArray<Level>;
	/** The figures its lines quote, by the kind the page formats them as. */
	params: Readonly<Record<string, ParamKind>>;
	rejoinder?: Rejoinder;
}

/** Problems and warnings: lines for when they open and once they have lasted a month. */
const OPEN_AND_LASTING: ReadonlyArray<Level> = ["first", "lasting"];

/** Problems with a severe threshold of their own. */
const ALL_LEVELS: ReadonlyArray<Level> = ["first", "lasting", "severe"];

/** Good news, said once. */
const ONCE: ReadonlyArray<Level> = ["first"];

/** Every matter, by `<advisor>.<matter>` id. */
export const MATTERS = {
	"treasury.in-the-red": {
		advisor: "treasury",
		tone: "problem",
		levels: OPEN_AND_LASTING,
		params: { reason: "reason" },
	},
	"treasury.oil-up": {
		advisor: "treasury",
		tone: "warning",
		levels: ONCE,
		params: { change: "share" },
	},
	"treasury.oil-down": {
		advisor: "treasury",
		tone: "good",
		levels: ONCE,
		params: { change: "share" },
	},
	"treasury.families-fuel": {
		advisor: "treasury",
		tone: "warning",
		levels: ONCE,
		params: { change: "share", amount: "centavos" },
	},
	"treasury.running-cost": {
		advisor: "treasury",
		tone: "warning",
		levels: ONCE,
		params: { building: "building", cost: "currency", surplus: "currency" },
	},
	"treasury.surplus": { advisor: "treasury", tone: "good", levels: ONCE, params: {} },
	"treasury.renovation-pays": {
		advisor: "treasury",
		tone: "good",
		levels: ONCE,
		params: { building: "building", days: "count" },
	},
	"utilities.power-shortage": {
		advisor: "utilities",
		tone: "problem",
		levels: ALL_LEVELS,
		params: {},
		rejoinder: "cost",
	},
	"utilities.water-shortage": {
		advisor: "utilities",
		tone: "problem",
		levels: ALL_LEVELS,
		params: {},
		rejoinder: "cost",
	},
	"utilities.power-apart": {
		advisor: "utilities",
		tone: "problem",
		levels: OPEN_AND_LASTING,
		params: {},
	},
	"utilities.water-apart": {
		advisor: "utilities",
		tone: "problem",
		levels: OPEN_AND_LASTING,
		params: {},
	},
	"utilities.river-low": {
		advisor: "utilities",
		tone: "problem",
		levels: ALL_LEVELS,
		params: {},
		rejoinder: "cost",
	},
	"utilities.water-inland": {
		advisor: "utilities",
		tone: "warning",
		levels: OPEN_AND_LASTING,
		params: { direction: "direction", distance: "number" },
	},
	"utilities.river-tight": {
		advisor: "utilities",
		tone: "warning",
		levels: OPEN_AND_LASTING,
		params: {},
		rejoinder: "cost",
	},
	"utilities.power-line-full": {
		advisor: "utilities",
		tone: "problem",
		levels: ALL_LEVELS,
		params: {},
		rejoinder: "cost",
	},
	"utilities.water-line-full": {
		advisor: "utilities",
		tone: "problem",
		levels: ALL_LEVELS,
		params: {},
		rejoinder: "cost",
	},
	"utilities.power-line-largest": {
		advisor: "utilities",
		tone: "problem",
		levels: OPEN_AND_LASTING,
		params: {},
		rejoinder: "cost",
	},
	"utilities.water-line-largest": {
		advisor: "utilities",
		tone: "problem",
		levels: OPEN_AND_LASTING,
		params: {},
		rejoinder: "cost",
	},
	"utilities.power-holding-growth": {
		advisor: "utilities",
		tone: "problem",
		levels: OPEN_AND_LASTING,
		params: {},
		rejoinder: "cost",
	},
	"utilities.water-holding-growth": {
		advisor: "utilities",
		tone: "problem",
		levels: OPEN_AND_LASTING,
		params: {},
		rejoinder: "cost",
	},
	"utilities.plant-down": {
		advisor: "utilities",
		tone: "problem",
		levels: ONCE,
		params: { building: "building" },
	},
	"streets.bus-suggested": {
		advisor: "streets",
		tone: "good",
		levels: OPEN_AND_LASTING,
		params: { from: "name", to: "name", drivers: "count", minutes: "number" },
	},
	"streets.bus-none": {
		advisor: "streets",
		tone: "good",
		levels: ONCE,
		params: { reason: "name" },
	},
	"streets.bus-crowded": {
		advisor: "streets",
		tone: "warning",
		levels: OPEN_AND_LASTING,
		params: { line: "name", riders: "count", buses: "count" },
	},
	"streets.bus-empty": {
		advisor: "streets",
		tone: "warning",
		levels: ONCE,
		params: { line: "name", riders: "count", buses: "count" },
	},
	"streets.bus-late": {
		advisor: "streets",
		tone: "warning",
		levels: OPEN_AND_LASTING,
		params: { line: "name", minutes: "number" },
	},
	"streets.no-road": {
		advisor: "streets",
		tone: "problem",
		levels: OPEN_AND_LASTING,
		params: {},
	},
	"streets.road-closed": { advisor: "streets", tone: "problem", levels: ONCE, params: {} },
	"streets.potholes": {
		advisor: "streets",
		tone: "problem",
		levels: ALL_LEVELS,
		params: { carDamage: "centavos" },
		rejoinder: "cost",
	},
	"streets.truck-wear": {
		advisor: "streets",
		tone: "problem",
		levels: OPEN_AND_LASTING,
		params: { street: "name", passes: "count", built: "count" },
	},
	"streets.jammed": {
		advisor: "streets",
		tone: "problem",
		levels: OPEN_AND_LASTING,
		params: { street: "name", cars: "count", capacity: "count", minutes: "number" },
	},
	"streets.repaved": {
		advisor: "streets",
		tone: "good",
		levels: ONCE,
		params: { patched: "count", resurfaced: "count" },
	},
	"streets.roads-worn": {
		advisor: "streets",
		tone: "warning",
		levels: OPEN_AND_LASTING,
		params: {},
		rejoinder: "cost",
	},
	"services.leaving-school": {
		advisor: "services",
		tone: "problem",
		levels: OPEN_AND_LASTING,
		params: { people: "count" },
		rejoinder: "cost",
	},
	"services.leaving-care": {
		advisor: "services",
		tone: "problem",
		levels: OPEN_AND_LASTING,
		params: { people: "count" },
		rejoinder: "cost",
	},
	"services.leaving-both": {
		advisor: "services",
		tone: "problem",
		levels: OPEN_AND_LASTING,
		params: { people: "count" },
		rejoinder: "cost",
	},
	"services.fewer-school": {
		advisor: "services",
		tone: "warning",
		levels: OPEN_AND_LASTING,
		params: {},
		rejoinder: "cost",
	},
	"services.fewer-care": {
		advisor: "services",
		tone: "warning",
		levels: OPEN_AND_LASTING,
		params: {},
		rejoinder: "cost",
	},
	"services.fewer-both": {
		advisor: "services",
		tone: "warning",
		levels: OPEN_AND_LASTING,
		params: {},
		rejoinder: "cost",
	},
	"services.school-too-far": {
		advisor: "services",
		tone: "problem",
		levels: OPEN_AND_LASTING,
		params: { pupils: "count" },
		rejoinder: "cost",
	},
	"services.school-too-far-by-bus": {
		advisor: "services",
		tone: "problem",
		levels: OPEN_AND_LASTING,
		params: { pupils: "count" },
		rejoinder: "cost",
	},
	"planning.building": {
		advisor: "planning",
		tone: "good",
		levels: ONCE,
		params: { zone: "zone" },
	},
	"planning.no-land": {
		advisor: "planning",
		tone: "problem",
		levels: OPEN_AND_LASTING,
		params: {},
	},
	"planning.no-room": {
		advisor: "planning",
		tone: "warning",
		levels: ALL_LEVELS,
		params: { share: "share" },
	},
	"planning.shopping-away": {
		advisor: "planning",
		tone: "warning",
		levels: ALL_LEVELS,
		params: { share: "share", amount: "centavos" },
	},
	"planning.waiting-for-sewer": {
		advisor: "planning",
		tone: "warning",
		levels: OPEN_AND_LASTING,
		params: { lots: "count" },
	},
	"planning.leaving-waste": {
		advisor: "planning",
		tone: "problem",
		levels: OPEN_AND_LASTING,
		params: { people: "count", dirty: "share" },
	},
	"planning.litter": {
		advisor: "planning",
		tone: "warning",
		levels: ALL_LEVELS,
		params: { street: "name", cause: "name", dirt: "share" },
	},
	"planning.waste-uncollected": {
		advisor: "planning",
		tone: "warning",
		levels: ALL_LEVELS,
		params: { districts: "count", days: "number" },
	},
	"planning.site-filling": {
		advisor: "planning",
		tone: "warning",
		levels: ALL_LEVELS,
		params: { building: "building", years: "number" },
	},
	"planning.water-near": {
		advisor: "planning",
		tone: "warning",
		levels: OPEN_AND_LASTING,
		params: {},
		rejoinder: "cost",
	},
	"planning.block-green": {
		advisor: "planning",
		tone: "warning",
		levels: OPEN_AND_LASTING,
		params: { neighbourhood: "name" },
	},
	"planning.rents-falling": {
		advisor: "planning",
		tone: "warning",
		levels: OPEN_AND_LASTING,
		params: {},
	},
	"planning.bad-sites": {
		advisor: "planning",
		tone: "problem",
		levels: OPEN_AND_LASTING,
		params: {},
	},
	"planning.developers-short": {
		advisor: "planning",
		tone: "problem",
		levels: OPEN_AND_LASTING,
		params: {},
	},
	"planning.newcomers": {
		advisor: "planning",
		tone: "good",
		levels: ONCE,
		params: { people: "count" },
	},
	"planning.no-homes": {
		advisor: "planning",
		tone: "problem",
		levels: OPEN_AND_LASTING,
		params: {},
	},
	"planning.no-jobs": {
		advisor: "planning",
		tone: "problem",
		levels: OPEN_AND_LASTING,
		params: {},
	},
	"planning.region-better": {
		advisor: "planning",
		tone: "problem",
		levels: OPEN_AND_LASTING,
		params: {},
	},
	"planning.priced-out": {
		advisor: "planning",
		tone: "problem",
		levels: OPEN_AND_LASTING,
		params: { people: "count" },
	},
	"planning.unemployment": {
		advisor: "planning",
		tone: "problem",
		levels: OPEN_AND_LASTING,
		params: { people: "count" },
	},
	"planning.buildings-worn": {
		advisor: "planning",
		tone: "warning",
		levels: OPEN_AND_LASTING,
		params: {},
		rejoinder: "cost",
	},
	"treasury.emergency": {
		advisor: "treasury",
		tone: "problem",
		levels: ALL_LEVELS,
		params: {},
	},
	"treasury.outside-tax": {
		advisor: "treasury",
		tone: "warning",
		levels: ONCE,
		params: { government: "government", tax: "tax" },
	},
	"utilities.cut-off": {
		advisor: "utilities",
		tone: "problem",
		levels: ONCE,
		params: { people: "count" },
	},
	"utilities.diesel-loss": {
		advisor: "utilities",
		tone: "warning",
		levels: OPEN_AND_LASTING,
		params: {},
		rejoinder: "cost",
	},
	"utilities.fuel-exposed": {
		advisor: "utilities",
		tone: "warning",
		levels: OPEN_AND_LASTING,
		params: { share: "share", amount: "centavos" },
	},
	"utilities.diesel-large": {
		advisor: "utilities",
		tone: "warning",
		levels: OPEN_AND_LASTING,
		params: { saving: "centavos" },
		rejoinder: "cost",
	},
	"services.first-bed": { advisor: "services", tone: "warning", levels: ONCE, params: {} },
	"services.word-spreading": {
		advisor: "services",
		tone: "warning",
		levels: OPEN_AND_LASTING,
		params: {},
		rejoinder: "cost",
	},
	"services.care-unmet": {
		advisor: "services",
		tone: "problem",
		levels: OPEN_AND_LASTING,
		params: { kind: "careKind" },
		rejoinder: "cost",
	},
	"services.care-referred": {
		advisor: "services",
		tone: "warning",
		levels: OPEN_AND_LASTING,
		params: { kind: "careKind" },
		rejoinder: "cost",
	},
	"services.care-blocked": {
		advisor: "services",
		tone: "problem",
		levels: OPEN_AND_LASTING,
		params: { kind: "careKind" },
		rejoinder: "cost",
	},
	"services.schools-full": {
		advisor: "services",
		tone: "problem",
		levels: OPEN_AND_LASTING,
		params: { pupils: "count" },
		rejoinder: "cost",
	},
	"services.teachers-from-region": {
		advisor: "services",
		tone: "warning",
		levels: OPEN_AND_LASTING,
		params: { people: "count" },
	},
	"services.river-drinkers": {
		advisor: "services",
		tone: "problem",
		levels: ALL_LEVELS,
		params: { people: "count", neighbourhood: "name" },
	},
	"services.clinicians-from-region": {
		advisor: "services",
		tone: "warning",
		levels: OPEN_AND_LASTING,
		params: { people: "count" },
	},
	"services.exams-better": { advisor: "services", tone: "good", levels: ONCE, params: {} },
	"services.exams-worse": { advisor: "services", tone: "warning", levels: ONCE, params: {} },
	"services.graduates-idle": {
		advisor: "services",
		tone: "warning",
		levels: OPEN_AND_LASTING,
		params: { people: "count" },
	},
	"services.university-struggling": {
		advisor: "services",
		tone: "warning",
		levels: OPEN_AND_LASTING,
		params: { count: "count" },
	},
	"services.university-closing": {
		advisor: "services",
		tone: "warning",
		levels: OPEN_AND_LASTING,
		params: { count: "count" },
	},
	"services.specialists-untrained": {
		advisor: "services",
		tone: "warning",
		levels: OPEN_AND_LASTING,
		params: { people: "count" },
	},
	"services.specialists-training": {
		advisor: "services",
		tone: "warning",
		levels: OPEN_AND_LASTING,
		params: { people: "count", residents: "count" },
	},
	"services.students-leave": {
		advisor: "services",
		tone: "warning",
		levels: OPEN_AND_LASTING,
		params: { people: "count" },
	},
	"services.graduates-drained": {
		advisor: "services",
		tone: "warning",
		levels: OPEN_AND_LASTING,
		params: { people: "count" },
	},
	"planning.no-affordable-home": {
		advisor: "planning",
		tone: "problem",
		levels: OPEN_AND_LASTING,
		params: { people: "count" },
	},
	"environment.flood-storm": {
		advisor: "environment",
		tone: "problem",
		levels: ONCE,
		params: { buildings: "count" },
	},
	"environment.flood-surge": {
		advisor: "environment",
		tone: "problem",
		levels: ONCE,
		params: { buildings: "count" },
	},
	"environment.flood-displaced": {
		advisor: "environment",
		tone: "problem",
		levels: ONCE,
		params: { people: "count" },
	},
	"environment.subsidy-drag": {
		advisor: "environment",
		tone: "warning",
		levels: OPEN_AND_LASTING,
		params: { drag: "share" },
	},
	"environment.river-dirty": {
		advisor: "environment",
		tone: "warning",
		levels: ALL_LEVELS,
		params: {},
	},
	"utilities.treatment-full": {
		advisor: "utilities",
		tone: "warning",
		levels: ALL_LEVELS,
		params: { volume: "count" },
	},
	"utilities.sewage-below-outfall": {
		advisor: "utilities",
		tone: "problem",
		levels: ALL_LEVELS,
		params: { homes: "count", people: "count", neighbourhood: "name" },
		rejoinder: "cost",
	},
	"utilities.groundwater-falling": {
		advisor: "utilities",
		tone: "warning",
		levels: ALL_LEVELS,
		params: { fall: "count", years: "count" },
	},
	"environment.river-dirty-upstream": {
		advisor: "environment",
		tone: "warning",
		levels: ALL_LEVELS,
		params: {},
	},
	"environment.cleaning-fouled": {
		advisor: "environment",
		tone: "warning",
		levels: ALL_LEVELS,
		params: { neighbourhood: "name" },
	},
	"environment.cesspits-overflow": {
		advisor: "environment",
		tone: "problem",
		levels: ALL_LEVELS,
		params: { people: "count" },
	},
	"environment.air": {
		advisor: "environment",
		tone: "warning",
		levels: OPEN_AND_LASTING,
		params: {},
	},
	"environment.exposure-industry": {
		advisor: "environment",
		tone: "warning",
		levels: ALL_LEVELS,
		params: {},
	},
	"environment.exposure-traffic": {
		advisor: "environment",
		tone: "warning",
		levels: ALL_LEVELS,
		params: {},
	},
	"environment.exposure-other": {
		advisor: "environment",
		tone: "warning",
		levels: ALL_LEVELS,
		params: {},
	},
	"environment.noise": {
		advisor: "environment",
		tone: "warning",
		levels: OPEN_AND_LASTING,
		params: {},
	},
	"politics.opposition-raise": {
		advisor: "politics",
		tone: "warning",
		levels: ONCE,
		params: { tax: "tax" },
	},
	"politics.opposition-cut": {
		advisor: "politics",
		tone: "warning",
		levels: ONCE,
		params: { tax: "tax" },
	},
	"politics.opposition-passed": {
		advisor: "politics",
		tone: "warning",
		levels: ONCE,
		params: { tax: "tax" },
	},
	"politics.demand-building": {
		advisor: "politics",
		tone: "warning",
		levels: ONCE,
		params: { building: "building" },
	},
	"politics.demand-set-aside": {
		advisor: "politics",
		tone: "warning",
		levels: ONCE,
		params: { building: "building" },
	},
	"politics.demand-maintenance": {
		advisor: "politics",
		tone: "warning",
		levels: ONCE,
		params: {},
	},
	"politics.maintenance-fixed": {
		advisor: "politics",
		tone: "warning",
		levels: ONCE,
		params: {},
	},
	"politics.opposition-policy": {
		advisor: "politics",
		tone: "warning",
		levels: ONCE,
		params: { policy: "policy" },
	},
	"politics.opposition-policy-passed": {
		advisor: "politics",
		tone: "warning",
		levels: ONCE,
		params: { policy: "policy" },
	},
	"politics.veto-overridden": { advisor: "politics", tone: "problem", levels: ONCE, params: {} },
	"politics.bill-passed": { advisor: "politics", tone: "good", levels: ONCE, params: {} },
	"politics.bill-failed": { advisor: "politics", tone: "problem", levels: ONCE, params: {} },
	"politics.approval-low": {
		advisor: "politics",
		tone: "problem",
		levels: OPEN_AND_LASTING,
		params: {},
	},
	"politics.agreement-offer": {
		advisor: "politics",
		tone: "warning",
		levels: ONCE,
		params: {},
	},
	"services.university-offered": { advisor: "services", tone: "good", levels: ONCE, params: {} },
} as const satisfies Readonly<Record<string, Matter>>;

/** A matter's id. */
export type MatterId = keyof typeof MATTERS;

/** An engine message id other than a refusal of the player's command. */
export type ReportId = Exclude<MessageId, `command.${string}`>;

/**
 * Every matter each engine report can raise. A command refusal raises none: it answers a click
 * and stays a plain notice beside the tool.
 */
export const MESSAGE_MATTERS: Readonly<Record<ReportId, ReadonlyArray<MatterId>>> = {
	"development.started": ["planning.building"],
	"development.water-near": ["planning.water-near"],
	"development.sewer-needed": ["planning.waiting-for-sewer"],
	"development.water-inland": ["utilities.water-inland"],
	"development.stalled": [
		"planning.no-land",
		"planning.bad-sites",
		"planning.developers-short",
		"streets.no-road",
		"utilities.power-holding-growth",
		"utilities.water-holding-growth",
	],
	"migration.arrived": ["planning.newcomers"],
	"migration.no-arrivals.no-vacant-dwelling": ["planning.no-homes"],
	"migration.no-arrivals.no-open-job": ["planning.no-jobs"],
	"migration.no-arrivals.region-pays-better": ["planning.region-better"],
	"migration.left.region-pays-better": ["planning.region-better"],
	"migration.services.fewer-arrivals": [
		"services.fewer-school",
		"services.fewer-care",
		"services.fewer-both",
	],
	"migration.left.services-missing": [
		"services.leaving-school",
		"services.leaving-care",
		"services.leaving-both",
	],
	"migration.services.no-school-in-reach": ["services.school-too-far"],
	"migration.services.no-school-by-bus": ["services.school-too-far-by-bus"],
	"migration.services.care-unmet": ["services.care-unmet"],
	"migration.services.care-referred": ["services.care-referred"],
	"migration.services.care-blocked": ["services.care-blocked"],
	"migration.services.first-bed-referral": ["services.first-bed"],
	"migration.services.word-spreading": ["services.word-spreading"],
	"migration.services.care-exposure": [
		"environment.exposure-industry",
		"environment.exposure-traffic",
		"environment.exposure-other",
	],
	"migration.left.savings-exhausted": ["planning.unemployment"],
	"migration.left.priced-out": ["planning.priced-out"],
	"utility.regional": ["utilities.power-shortage", "utilities.water-shortage"],
	"utility.isolated": ["utilities.power-shortage", "utilities.water-shortage"],
	"utility.stranded": ["utilities.power-apart", "utilities.water-apart"],
	"utility.unjoined": ["utilities.power-apart", "utilities.water-apart"],
	"utility.at-capacity": ["utilities.power-line-full", "utilities.water-line-full"],
	"utility.at-largest": ["utilities.power-line-largest", "utilities.water-line-largest"],
	"utility.river": ["utilities.river-low", "utilities.river-tight"],
	"economy.largest-outflow": ["treasury.in-the-red"],
	"economy.largest-inflow": ["treasury.surplus"],
	"economy.graduates-idle": ["services.graduates-idle"],
	"economy.shopping-away": ["planning.shopping-away"],
	"fuel.oil-supply-cut": ["treasury.oil-up"],
	"fuel.oil-glut": ["treasury.oil-down"],
	"fuel.oil-moved": ["treasury.oil-up", "treasury.oil-down"],
	"fuel.treasury-exposed": ["utilities.fuel-exposed"],
	"fuel.subsidy-drag": ["environment.subsidy-drag"],
	"fuel.households-jump": ["treasury.families-fuel"],
	"reliability.month": ["streets.roads-worn", "planning.buildings-worn"],
	"reliability.plant-failed": ["utilities.plant-down"],
	"reliability.road-failed": ["streets.road-closed"],
	"reliability.potholes": ["streets.potholes"],
	"reliability.road-works": ["streets.repaved"],
	"reliability.truck-wear": ["streets.truck-wear"],
	"traffic.worst-stretch": ["streets.jammed"],
	"renewal.worth-it": ["treasury.renovation-pays"],
	"finance.running-cost": ["treasury.running-cost"],
	"waste.backlog": ["planning.waste-uncollected"],
	"litter.dirty-street": ["planning.litter"],
	"commute.far": [],
	"commute.jammed": [],
	"migration.left.waste-uncollected": ["planning.leaving-waste"],
	"waste.site-filling": ["planning.site-filling"],
	"transit.corridor": ["streets.bus-suggested"],
	"transit.no-corridor": ["streets.bus-none"],
	"transit.line-full": ["streets.bus-crowded"],
	"transit.line-empty": ["streets.bus-empty"],
	"transit.line-late": ["streets.bus-late"],
};

/** Litter at which the dirtiest street's matter turns severe. */
const SEVERE_LITTER = 0.4;

/** A matter an engine report raises, with the figures its lines quote. */
export interface Raised {
	matter: MatterId;
	/** Past the matter's own severe threshold. */
	severe: boolean;
	params: Readonly<Record<string, string | number>>;
}

/**
 * What the page knows beyond the report itself: last month's net, in centavos, and the player's
 * government, whose fiscal state, approval and pending answers the advisors speak of.
 */
export interface RaiseContext {
	net?: number;
	government?: string;
}

/** The engine changes that raise matters, each with every matter it can raise. */
export const CHANGE_MATTERS = {
	fiscal: ["treasury.emergency"],
	decision: ["treasury.outside-tax"],
	breakdown: ["utilities.cut-off"],
	ledger: ["utilities.diesel-loss", "utilities.diesel-large"],
	flood: ["environment.flood-storm", "environment.flood-surge", "environment.flood-displaced"],
	bill: [
		"politics.opposition-raise",
		"politics.opposition-cut",
		"politics.opposition-passed",
		"politics.demand-building",
		"politics.demand-set-aside",
		"politics.demand-maintenance",
		"politics.maintenance-fixed",
		"politics.opposition-policy",
		"politics.opposition-policy-passed",
		"politics.veto-overridden",
		"politics.bill-passed",
		"politics.bill-failed",
		"treasury.outside-tax",
	],
	opinion: ["politics.approval-low"],
	agreement: ["politics.agreement-offer", "services.university-offered"],
} as const satisfies Partial<Record<WorldChange["type"], ReadonlyArray<MatterId>>>;

/** Every matter the month's statistics can raise. */
export const STATS_MATTERS: ReadonlyArray<MatterId> = [
	"services.schools-full",
	"services.teachers-from-region",
	"services.clinicians-from-region",
	"services.exams-better",
	"services.exams-worse",
	"planning.no-affordable-home",
	"planning.rents-falling",
	"environment.air",
	"environment.noise",
	"environment.cesspits-overflow",
	"environment.river-dirty",
	"environment.river-dirty-upstream",
	"environment.cleaning-fouled",
	"utilities.treatment-full",
	"utilities.sewage-below-outfall",
	"utilities.groundwater-falling",
	"services.river-drinkers",
	"services.students-leave",
	"services.graduates-drained",
	"planning.no-room",
	"planning.block-green",
	"services.university-closing",
	"services.specialists-untrained",
	"services.specialists-training",
	"services.university-struggling",
];

/** Residents' PM2.5 above this, µg/m³, is air worth a word: well over the metro background. */
const POOR_AIR_PM25 = 25;

/** Residents' noise above this, dB(A), is louder than a quiet residential street. */
const LOUD_NOISE = 55;

/**
 * Tiles of one piece of block green from which a street through it is worth suggesting: a
 * 60 by 60 metre patch, enough for a short street with lots on both sides.
 */
const BLOCK_GREEN_STREET = 36;

/** Share of homes standing empty above which rents start to fall. */
const EMPTY_HOMES = 0.05;

/** Above this share of household spending going to the region, a town has almost no shops. */
const SHOPPING_AWAY_SEVERE = 0.5;

/** Below this share of the land inside the limits still free, the city is running out of room. */
const NO_ROOM_SHARE = 0.05;

/** Below this share of free land, no room is severe: the city must buy land to grow at all. */
const NO_ROOM_SEVERE = 0.01;

/** mg/L of oxygen demand above which a stretch of river reads poor, and foul. */
const RIVER_POOR = 6;
const RIVER_FOUL = 12;

/** mg/L the city must add to the river for its own outfalls to be the ones named for its dirt. */
const CITY_SHARE_NOTICED = 1;

/** Homes backing up below their outfall from which the utilities advisor calls it severe. */
const BELOW_OUTFALL_SEVERE = 50;

/** Residents living beside an overflowing cesspit from which the environment advisor says so. */
const OVERFLOW_NOTICED = 50;

/** Share of residents living beside an overflowing cesspit at which it is severe. */
const OVERFLOW_SEVERE = 0.05;

/** Residents drinking from the river from which the clinics talk of it, and it turns severe. */
const DRINKERS_NOTICED = 50;
const DRINKERS_SEVERE = 500;

/** Approval under which the opposition starts proposing tax cuts. */
const LOW_APPROVAL = 0.4;

/** A change in the exam pass share this large, either way, is news. */
const EXAM_SHIFT = 0.05;

/** A service counts as missing below this share of what is needed. */
const MISSING_SHARE = 0.95;

/** Service at or below this share is severe. */
const SEVERE_SERVICE = 0.5;

/** Condition below this share wears a road or building. */
const WORN_CONDITION = 0.7;

/** At this share of potholed segments broken up, potholes are severe. */
const SEVERE_BROKEN_SHARE = 0.25;

/** A raised matter with no figures. */
function raise(matter: MatterId, severe = false, params: Raised["params"] = {}): Raised {
	return { matter, severe, params };
}

/** The matter of a school share and a care share, or none when neither is missing. */
function serviceMatter<School extends MatterId, Care extends MatterId, Both extends MatterId>(
	school: number,
	care: number,
	ids: { school: School; care: Care; both: Both },
): School | Care | Both | null {
	let schoolMissing = school < MISSING_SHARE;
	let careMissing = care < MISSING_SHARE;
	if (schoolMissing && careMissing) return ids.both;
	if (schoolMissing) return ids.school;
	if (careMissing) return ids.care;
	return null;
}

/** The matters a care report raises: care missing, sent away or idle, and the first bed referral. */
function careRaised(report: Message): ReadonlyArray<Raised> {
	switch (report.id) {
		case "migration.services.care-unmet":
			return [raise("services.care-unmet", false, { kind: report.params.kind })];
		case "migration.services.care-referred":
			return [raise("services.care-referred", false, { kind: report.params.kind })];
		case "migration.services.care-blocked":
			return [raise("services.care-blocked", false, { kind: report.params.kind })];
		case "migration.services.first-bed-referral":
			return [raise("services.first-bed")];
		default:
			return [];
	}
}

/** A month of diesel generation at an average 10 MW, in kWh: the load a grid contract M carries. */
const LARGE_DIESEL_KWH = 10_000 * 24 * 30;

/**
 * What a month's diesel bill of `fuel` centavos would have cost less as contract M's power, in
 * centavos, once the generators average 10 MW; null below that, where contract S fits instead.
 */
function dieselSaving(fuel: number): number | null {
	let kWh = fuel / 100 / (GENERATOR_LITRES_PER_KWH * dieselPrice());
	if (kWh < LARGE_DIESEL_KWH) return null;
	let price = BUILDING_TYPES.gridContractMedium?.capabilities?.electricityPrice ?? 0;
	return Math.round(fuel - kWh * price * 100);
}

/** The extra care from dirty air and noise from which the environment advisor warns of it. */
const EXPOSURE_WARNING = 0.05;

/** The extra care from dirty air and noise from which the warning is severe. */
const EXPOSURE_SEVERE = 0.15;

/**
 * The warning for care that dirty air and noise add, named after its largest source so the
 * advice fits it; industry, power plants included, wins a tie.
 */
function exposureRaised(params: {
	extra: number;
	traffic: number;
	industry: number;
	other: number;
}): ReadonlyArray<Raised> {
	let { extra, traffic, industry, other } = params;
	if (extra < EXPOSURE_WARNING) return [];
	let matter: MatterId = "environment.exposure-industry";
	if (traffic > industry && traffic >= other) matter = "environment.exposure-traffic";
	else if (other > industry && other > traffic) matter = "environment.exposure-other";
	return [raise(matter, extra >= EXPOSURE_SEVERE)];
}

/** Days of a district's own waste waiting uncollected past which its residents start burning it. */
const WASTE_BURNING_DAYS = 7;

/**
 * Reports that always raise one matter with no figures of its own, looked up before the reports
 * whose figures decide what they raise.
 */
const PLAIN_RAISES: Readonly<Partial<Record<Message["id"], MatterId>>> = {
	"development.water-near": "planning.water-near",
	"migration.no-arrivals.no-vacant-dwelling": "planning.no-homes",
	"migration.no-arrivals.no-open-job": "planning.no-jobs",
	"migration.services.word-spreading": "services.word-spreading",
	"reliability.road-failed": "streets.road-closed",
};

/**
 * The matters the fuel, shopping and running-cost reports raise, null for any other report. A move in the oil
 * price is quoted by its size; its direction picks rising or falling.
 */
function raisedByMarkets(report: Message): ReadonlyArray<Raised> | null {
	switch (report.id) {
		case "fuel.oil-supply-cut":
		case "fuel.oil-glut":
		case "fuel.oil-moved": {
			let { change } = report.params;
			let matter: MatterId = change > 0 ? "treasury.oil-up" : "treasury.oil-down";
			return [raise(matter, false, { change: Math.abs(change) })];
		}
		case "fuel.treasury-exposed":
			return [raise("utilities.fuel-exposed", false, { ...report.params })];
		case "fuel.subsidy-drag":
			return [raise("environment.subsidy-drag", false, { drag: report.params.drag })];
		case "fuel.households-jump":
			return [raise("treasury.families-fuel", false, { ...report.params })];
		case "economy.shopping-away": {
			let { share, amount } = report.params;
			return [raise("planning.shopping-away", share > SHOPPING_AWAY_SEVERE, { share, amount })];
		}
		case "finance.running-cost":
			return [raise("treasury.running-cost", false, { ...report.params })];
		default:
			return null;
	}
}

/**
 * The matters a utility, sewer or waste report raises, or null for a report of another kind. A
 * backlog past a week, when districts start burning it, and a full site are severe.
 */
function raisedByUtilities(report: Message): ReadonlyArray<Raised> | null {
	switch (report.id) {
		case "waste.backlog": {
			let { districts, days } = report.params;
			return [raise("planning.waste-uncollected", days > WASTE_BURNING_DAYS, { districts, days })];
		}
		case "litter.dirty-street":
			return [raise("planning.litter", report.params.dirt >= SEVERE_LITTER, { ...report.params })];
		case "migration.left.waste-uncollected":
			return [raise("planning.leaving-waste", false, { ...report.params })];
		case "waste.site-filling": {
			let { building, share, years } = report.params;
			return [raise("planning.site-filling", share >= 1, { building, years })];
		}
		case "development.sewer-needed":
			return [raise("planning.waiting-for-sewer", false, { lots: report.params.lots })];
		case "utility.regional":
		case "utility.isolated": {
			let { utility, served } = report.params;
			if (served >= 1) return [];
			let matter: MatterId =
				utility === "electricity" ? "utilities.power-shortage" : "utilities.water-shortage";
			return [raise(matter, served <= SEVERE_SERVICE)];
		}
		case "utility.stranded":
		case "utility.unjoined": {
			let matter: MatterId =
				report.params.utility === "electricity" ? "utilities.power-apart" : "utilities.water-apart";
			return [raise(matter, false)];
		}
		case "utility.at-capacity": {
			let { utility, served } = report.params;
			let matter: MatterId =
				utility === "electricity" ? "utilities.power-line-full" : "utilities.water-line-full";
			return [raise(matter, served <= SEVERE_SERVICE)];
		}
		case "utility.river": {
			let { allowance, capacity, served } = report.params;
			if (capacity > allowance && served < 1) {
				return [raise("utilities.river-low", served <= SEVERE_SERVICE)];
			}
			return [raise("utilities.river-tight")];
		}
		case "utility.at-largest":
			return [
				raise(
					report.params.utility === "electricity"
						? "utilities.power-line-largest"
						: "utilities.water-line-largest",
				),
			];
		default:
			return null;
	}
}

/** The matters a bus report raises, each carrying its figures as reported, or null otherwise. */
function raisedByTransit(report: Message): ReadonlyArray<Raised> | null {
	switch (report.id) {
		case "transit.corridor":
			return [raise("streets.bus-suggested", false, { ...report.params })];
		case "transit.no-corridor":
			return [raise("streets.bus-none", false, { ...report.params })];
		case "transit.line-full":
			return [raise("streets.bus-crowded", false, { ...report.params })];
		case "transit.line-empty":
			return [raise("streets.bus-empty", false, { ...report.params })];
		case "transit.line-late":
			return [raise("streets.bus-late", false, { ...report.params })];
		default:
			return null;
	}
}

/**
 * The matters one engine report raises. Each has a figure that shows it is really happening:
 * service under one, a month in the red, a zone that started nothing; a report that shows the
 * city doing fine raises only good news or nothing.
 */
export function raisedBy(report: Message, context: RaiseContext = {}): ReadonlyArray<Raised> {
	let plain = PLAIN_RAISES[report.id];
	if (plain !== undefined) return [raise(plain)];
	let markets = raisedByMarkets(report);
	if (markets !== null) return markets;
	let utilities = raisedByUtilities(report);
	if (utilities !== null) return utilities;
	let transit = raisedByTransit(report);
	if (transit !== null) return transit;
	switch (report.id) {
		case "development.started":
			return [raise("planning.building", false, { zone: report.params.zone })];
		case "development.water-inland":
			return [
				raise("utilities.water-inland", false, {
					direction: report.params.direction,
					distance: report.params.distance,
				}),
			];
		case "development.stalled": {
			let { lots, open, noRoad, site, funds, electricity, water } = report.params;
			let raised: Array<Raised> = [];
			if (lots === 0 || (open === 0 && noRoad + site + funds + electricity + water === 0)) {
				raised.push(raise("planning.no-land"));
			}
			if (site > 0) raised.push(raise("planning.bad-sites"));
			if (funds > 0) raised.push(raise("planning.developers-short"));
			if (noRoad > 0) raised.push(raise("streets.no-road"));
			if (electricity > 0) raised.push(raise("utilities.power-holding-growth"));
			if (water > 0) raised.push(raise("utilities.water-holding-growth"));
			return raised;
		}
		case "migration.services.care-exposure":
			return exposureRaised(report.params);
		case "migration.arrived":
			return report.params.people > 0
				? [raise("planning.newcomers", false, { people: report.params.people })]
				: [];
		case "migration.no-arrivals.region-pays-better":
		case "migration.left.region-pays-better":
			return [raise("planning.region-better")];
		case "migration.services.fewer-arrivals": {
			let matter = serviceMatter(report.params.school, report.params.care, {
				school: "services.fewer-school",
				care: "services.fewer-care",
				both: "services.fewer-both",
			});
			return matter ? [raise(matter)] : [];
		}
		case "migration.left.services-missing": {
			let matter = serviceMatter(report.params.school, report.params.care, {
				school: "services.leaving-school",
				care: "services.leaving-care",
				both: "services.leaving-both",
			});
			return matter ? [raise(matter, false, { people: report.params.people })] : [];
		}
		case "migration.services.no-school-in-reach":
			return [raise("services.school-too-far", false, { pupils: report.params.pupils })];
		case "migration.services.no-school-by-bus":
			return [raise("services.school-too-far-by-bus", false, { pupils: report.params.pupils })];
		case "migration.left.priced-out":
			return [raise("planning.priced-out", false, { people: report.params.people })];
		case "migration.left.savings-exhausted":
			return [raise("planning.unemployment", false, { people: report.params.people })];
		case "economy.largest-outflow":
			return context.net !== undefined && context.net < 0
				? [raise("treasury.in-the-red", false, { reason: report.params.reason })]
				: [];
		case "economy.graduates-idle":
			return [raise("services.graduates-idle", false, { people: report.params.people })];
		case "economy.largest-inflow":
			return context.net !== undefined && context.net > 0 ? [raise("treasury.surplus")] : [];
		case "reliability.month": {
			let raised: Array<Raised> = [];
			if (report.params.roads < WORN_CONDITION) raised.push(raise("streets.roads-worn"));
			if (report.params.buildings < WORN_CONDITION) raised.push(raise("planning.buildings-worn"));
			return raised;
		}
		case "reliability.plant-failed":
			return [raise("utilities.plant-down", false, { building: report.params.building })];
		case "reliability.potholes": {
			let { segments, broken, carDamage } = report.params;
			if (segments === 0) return [];
			return [raise("streets.potholes", broken / segments >= SEVERE_BROKEN_SHARE, { carDamage })];
		}
		case "reliability.truck-wear":
			return [raise("streets.truck-wear", false, { ...report.params })];
		case "traffic.worst-stretch":
			return [raise("streets.jammed", false, { ...report.params })];
		case "reliability.road-works": {
			let { patched, resurfaced } = report.params;
			return patched + resurfaced > 0
				? [raise("streets.repaved", false, { patched, resurfaced })]
				: [];
		}
		case "renewal.worth-it":
			return [
				raise("treasury.renovation-pays", false, {
					building: report.params.building,
					days: report.params.days,
				}),
			];
		default:
			return careRaised(report);
	}
}

/**
 * The matters one engine change raises. Fiscal state, approval and agreements count only for the
 * player's government when the page names it, and another government's tax change only then.
 */
export function raisedByChange(
	change: WorldChange,
	context: RaiseContext = {},
): ReadonlyArray<Raised> {
	let ours = (government: string) =>
		context.government === undefined || context.government === government;
	let outside = (government: string) =>
		context.government !== undefined && context.government !== government;
	switch (change.type) {
		case "fiscal": {
			let { emergency, reserveMonths } = change.fiscal;
			if (!emergency || !ours(change.government)) return [];
			return [raise("treasury.emergency", reserveMonths !== null && reserveMonths < 1)];
		}
		case "breakdown": {
			let { electricity, water } = change.alert.without;
			let people = Math.max(electricity, water);
			return people > 0 ? [raise("utilities.cut-off", false, { people })] : [];
		}
		case "ledger": {
			let fuel = 0;
			for (let lines of Object.values(change.ledger.previous)) {
				fuel += Math.abs(lines["generation-fuel"] ?? 0);
			}
			if (fuel <= 0) return [];
			let saving = dieselSaving(fuel);
			if (saving === null) return [raise("utilities.diesel-loss")];
			return [raise("utilities.diesel-large", false, { saving })];
		}
		case "flood": {
			let { kind, buildings, displaced } = change.record;
			if (buildings.length === 0) return [];
			let matter: MatterId =
				kind === "storm" ? "environment.flood-storm" : "environment.flood-surge";
			let raised = [raise(matter, false, { buildings: buildings.length })];
			if (displaced > 0) {
				raised.push(raise("environment.flood-displaced", false, { people: displaced }));
			}
			return raised;
		}
		case "decision": {
			let { government, action } = change.decision;
			return action.kind === "tax-rate" && outside(government)
				? [raise("treasury.outside-tax", false, { government, tax: action.tax })]
				: [];
		}
		case "bill": {
			let { status, command } = change.bill;
			if (status === "passed" && command.type === "set-tax-rate" && outside(command.actor)) {
				return [
					raise("treasury.outside-tax", false, { government: command.actor, tax: command.tax }),
				];
			}
			return billMatters(change.bill);
		}
		case "opinion":
			return ours(change.government) && change.opinion.approval < LOW_APPROVAL
				? [raise("politics.approval-low")]
				: [];
		case "agreement": {
			let { status, counterparty, kind } = change.agreement;
			if (status !== "proposed" || context.government !== counterparty) return [];
			return [
				raise(kind === "firm-request" ? "services.university-offered" : "politics.agreement-offer"),
			];
		}
		default:
			return [];
	}
}

/** The bill a `bill` change carries. */
type Bill = Extract<WorldChange, { type: "bill" }>["bill"];

/**
 * What a bill's news raises: an opposition bill on a tax, a building or maintenance when it is
 * announced, passes or overrides a veto, and the executive's own bill when the chamber decides it.
 */
function billMatters(bill: Bill): ReadonlyArray<Raised> {
	if (bill.sponsor === undefined) {
		if (bill.status === "passed") return [raise("politics.bill-passed")];
		if (bill.status === "failed") return [raise("politics.bill-failed")];
		return [];
	}
	if (bill.status === "overridden") return [raise("politics.veto-overridden")];
	if (bill.demand !== undefined) return demandMatters(bill, bill.demand.building);
	if (bill.trigger?.kind === "discontent") {
		let policy = bill.trigger.policy;
		if (bill.status === "announced")
			return [raise("politics.opposition-policy", false, { policy })];
		if (bill.status === "passed") {
			return [raise("politics.opposition-policy-passed", false, { policy })];
		}
		return [];
	}
	if (bill.command.type === "enact-policy") {
		if (bill.status === "announced") return [raise("politics.demand-maintenance")];
		if (bill.status === "passed") return [raise("politics.maintenance-fixed")];
		return [];
	}
	if (bill.command.type !== "set-tax-rate") return [];
	let tax = bill.command.tax;
	if (bill.status === "announced") {
		let matter: MatterId =
			bill.trigger?.kind === "unpopular" ? "politics.opposition-cut" : "politics.opposition-raise";
		return [raise(matter, false, { tax })];
	}
	if (bill.status === "passed") return [raise("politics.opposition-passed", false, { tax })];
	return [];
}

/** What an opposition demand for a building raises: when it is announced, and when it passes. */
function demandMatters(bill: Bill, building: string): ReadonlyArray<Raised> {
	if (bill.status === "announced") return [raise("politics.demand-building", false, { building })];
	if (bill.status === "passed") return [raise("politics.demand-set-aside", false, { building })];
	return [];
}

/** The pass share of a year's exams, or null when nobody sat. */
function passShare(exams: { sitting: number; promoted: number } | undefined): number | null {
	return exams !== undefined && exams.sitting > 0 ? exams.promoted / exams.sitting : null;
}

/**
 * The specialists surgery and intensive care lack: untrained where no ward has residency places,
 * in training where residents are on the wards.
 */
function raisedByResidency(residency: ResidencyStats | undefined): Raised[] {
	if (residency === undefined) return [];
	let people = Math.round(residency.needed - residency.specialists);
	if (people <= 0) return [];
	if (residency.places === 0) return [raise("services.specialists-untrained", false, { people })];
	let residents = Math.round(residency.residents);
	return [raise("services.specialists-training", false, { people, residents })];
}

/**
 * Overflowing cesspits once enough residents live beside one to be talked of, severe once they
 * are a twentieth of those draining at all.
 */
function raisedBySanitation(sanitation: Stats["sanitation"]): Raised[] {
	if (sanitation === undefined) return [];
	let people = Math.round(sanitation.overflowing);
	if (people < OVERFLOW_NOTICED) return [];
	let residents = sanitation.sewered + sanitation.cesspits;
	let severe = residents > 0 && people / residents >= OVERFLOW_SEVERE;
	return [raise("environment.cesspits-overflow", severe, { people })];
}

/**
 * The river once its worst stretch reads poor, severe once foul, and as coming dirty from
 * upstream when the city adds under `CITY_SHARE_NOTICED` to it; cleaning it where outfalls keep
 * it poor, severe where they keep it foul; residents drinking from it
 * without piped water, severe once many or once it is foul; homes whose sewer lies below its
 * outfall with no lift station, severe from `BELOW_OUTFALL_SEVERE`; and treatment works sending
 * sewage out raw once they are full, severe once they pass on half of what reaches them.
 */
function raisedByRiver(sanitation: Stats["sanitation"]): Raised[] {
	if (sanitation === undefined) return [];
	let raised: Raised[] = [];
	let river = sanitation.river ?? 0;
	let entering = sanitation.entering ?? 0;
	if (river > RIVER_POOR) {
		let upstream = river - entering < CITY_SHARE_NOTICED;
		let severe = river > RIVER_FOUL;
		if (upstream) raised.push(raise("environment.river-dirty-upstream", severe));
		else raised.push(raise("environment.river-dirty", severe));
	}
	let fouled = sanitation.cleaningFouled;
	if (fouled !== undefined) {
		let severe = fouled.grade === "foul";
		raised.push(raise("environment.cleaning-fouled", severe, { neighbourhood: fouled.worst }));
	}
	let people = Math.round(sanitation.drinkers ?? 0);
	if (people >= DRINKERS_NOTICED) {
		let severe = people >= DRINKERS_SEVERE || river > RIVER_FOUL;
		let neighbourhood = sanitation.drinkersWorst ?? "";
		raised.push(raise("services.river-drinkers", severe, { people, neighbourhood }));
	}
	let below = sanitation.belowOutfall;
	if (below !== undefined && below.homes > 0) {
		let severe = below.homes >= BELOW_OUTFALL_SEVERE;
		let { homes, worst: neighbourhood } = below;
		let people = Math.round(below.people);
		raised.push(raise("utilities.sewage-below-outfall", severe, { homes, people, neighbourhood }));
	}
	let volume = Math.round(sanitation.overloaded);
	if (volume > 0) {
		let severe = sanitation.overloaded * 2 >= sanitation.collected;
		raised.push(raise("utilities.treatment-full", severe, { volume }));
	}
	return raised;
}

/**
 * The matters the month's statistics raise: full schools, staff hired from the region, the last
 * exams against the year before, residents who found no home they could afford, and the air and
 * noise residents live with.
 */
export function raisedByStats(stats: Stats): ReadonlyArray<Raised> {
	let raised: Array<Raised> = [];
	let { education, healthcare, housing, exposure } = stats;
	let pupils = Math.round(education.unmet.full);
	if (pupils > 0) raised.push(raise("services.schools-full", false, { pupils }));
	let teachers = Math.round(education.staff?.regional ?? 0);
	if (teachers > 0) {
		raised.push(raise("services.teachers-from-region", false, { people: teachers }));
	}
	let clinicians = Math.round(healthcare.staff?.regional ?? 0);
	if (clinicians > 0) {
		raised.push(raise("services.clinicians-from-region", false, { people: clinicians }));
	}
	let latest = passShare(education.exams);
	let before = passShare(education.previousExams);
	if (latest !== null && before !== null) {
		if (latest - before >= EXAM_SHIFT) raised.push(raise("services.exams-better"));
		if (before - latest >= EXAM_SHIFT) raised.push(raise("services.exams-worse"));
	}
	let land = stats.land;
	if (land !== undefined && land.area > 0 && land.free / land.area < NO_ROOM_SHARE) {
		let share = land.free / land.area;
		raised.push(raise("planning.no-room", share < NO_ROOM_SEVERE, { share }));
	}
	let green = stats.blockGreen;
	if (green !== undefined && green.largest >= BLOCK_GREEN_STREET) {
		raised.push(raise("planning.block-green", false, { neighbourhood: green.neighbourhood }));
	}
	let struggling = stats.higherEducation?.shortIntake ?? 0;
	if (struggling > 0) {
		raised.push(raise("services.university-struggling", false, { count: struggling }));
	}
	let closing = stats.higherEducation?.closing?.length ?? 0;
	if (closing > 0) raised.push(raise("services.university-closing", false, { count: closing }));
	raised.push(...raisedByResidency(stats.higherEducation?.residency));
	let leaving = Math.round(stats.higherEducation?.leftToStudy ?? 0);
	if (leaving > 0) raised.push(raise("services.students-leave", false, { people: leaving }));
	let drained = Math.round(stats.higherEducation?.drained ?? 0);
	if (drained > 0) raised.push(raise("services.graduates-drained", false, { people: drained }));
	if (housing !== undefined && housing.vacancy > EMPTY_HOMES && housing.scarcity < 1) {
		raised.push(raise("planning.rents-falling"));
	}
	let unhoused = Math.round(housing?.unhoused.reduce((sum, people) => sum + people, 0) ?? 0);
	if (unhoused > 0) {
		raised.push(raise("planning.no-affordable-home", false, { people: unhoused }));
	}
	if (exposure !== undefined && exposure.pm25 > POOR_AIR_PM25)
		raised.push(raise("environment.air"));
	if (exposure !== undefined && exposure.noise > LOUD_NOISE)
		raised.push(raise("environment.noise"));
	raised.push(...raisedBySanitation(stats.sanitation), ...raisedByRiver(stats.sanitation));
	raised.push(...raisedByGroundwater(stats.groundwater));
	return raised;
}

/** Metres below its natural level from which a falling aquifer is worth a word on its own. */
const GROUNDWATER_FALL_NOTICED = 5;

/** Metres a year of fall from which pumping is plainly outrunning what refills the aquifer. */
const GROUNDWATER_OUTRUN_RATE = 0.25;

/** Years left before wells yield less under which a falling aquifer is severe. */
const GROUNDWATER_YEARS_SEVERE = 5;

/**
 * The wells' aquifer falling: raised once pumping outruns its refill by
 * `GROUNDWATER_OUTRUN_RATE` a year, or once it stands `GROUNDWATER_FALL_NOTICED` below its rest;
 * severe once wells yield less, or will within `GROUNDWATER_YEARS_SEVERE` years at this pace.
 */
function raisedByGroundwater(groundwater: Stats["groundwater"]): Raised[] {
	if (groundwater === undefined || groundwater.wells === 0) return [];
	let { fall, rate, years, share } = groundwater;
	let outrun = rate >= GROUNDWATER_OUTRUN_RATE && fall >= 1;
	if (!outrun && fall < GROUNDWATER_FALL_NOTICED) return [];
	let severe = share < 1 || (years !== null && years < GROUNDWATER_YEARS_SEVERE);
	let params = {
		fall: Math.round(fall),
		years: years === null ? 0 : Math.max(1, Math.round(years)),
	};
	return [raise("utilities.groundwater-falling", severe, params)];
}

/**
 * The level a matter speaks at: severe when the report says so and the matter has severe lines,
 * lasting once it has held a month, else first.
 */
export function levelOf(matter: MatterId, severe: boolean, heldMonths: number): Level {
	let levels: ReadonlyArray<Level> = MATTERS[matter].levels;
	if (severe && levels.includes("severe")) return "severe";
	if (heldMonths >= 1 && levels.includes("lasting")) return "lasting";
	return "first";
}

/**
 * Which of `count` variants a matter says in a period, the same on every replay and different
 * from one period to the next, so the same problem does not always sound the same.
 */
export function variant(matter: MatterId, level: Level, period: number, count: number): number {
	let hash = 2166136261;
	for (let character of `${matter}:${level}:${period}`) {
		hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
	}
	return (hash >>> 0) % count;
}
