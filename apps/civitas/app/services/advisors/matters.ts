/**
 * The advisors' matters: what each advisor can raise, the engine messages that raise it and the
 * figures its lines may quote. The page keeps which matters are open and for how long; this
 * module only reads the engine's own reasons, so the engine explains itself unchanged.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Message, MessageId, ParamKind } from "../simulation/messages";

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
	"utilities.river-low": {
		advisor: "utilities",
		tone: "problem",
		levels: ALL_LEVELS,
		params: {},
		rejoinder: "cost",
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
	"migration.services.care-unmet": [],
	"migration.services.care-referred": [],
	"migration.services.care-blocked": [],
	"migration.services.first-bed-referral": [],
	"migration.left.savings-exhausted": ["planning.unemployment"],
	"migration.left.priced-out": ["planning.priced-out"],
	"utility.regional": ["utilities.power-shortage", "utilities.water-shortage"],
	"utility.isolated": ["utilities.power-shortage", "utilities.water-shortage"],
	"utility.at-capacity": ["utilities.power-line-full", "utilities.water-line-full"],
	"utility.at-largest": ["utilities.power-line-largest", "utilities.water-line-largest"],
	"utility.river": ["utilities.river-low", "utilities.river-tight"],
	"economy.largest-outflow": ["treasury.in-the-red"],
	"economy.largest-inflow": ["treasury.surplus"],
	"reliability.month": ["streets.roads-worn", "planning.buildings-worn"],
	"reliability.plant-failed": ["utilities.plant-down"],
	"reliability.road-failed": ["streets.road-closed"],
	"reliability.potholes": ["streets.potholes"],
	"reliability.road-works": ["streets.repaved"],
	"renewal.worth-it": ["treasury.renovation-pays"],
};

/** A matter an engine report raises, with the figures its lines quote. */
export interface Raised {
	matter: MatterId;
	/** Past the matter's own severe threshold. */
	severe: boolean;
	params: Readonly<Record<string, string | number>>;
}

/** What the page knows beyond the report itself: last month's net, in centavos. */
export interface RaiseContext {
	net?: number;
}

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

/**
 * The matters one engine report raises. Each has a figure that shows it is really happening:
 * service under one, a month in the red, a zone that started nothing; a report that shows the
 * city doing fine raises only good news or nothing.
 */
export function raisedBy(report: Message, context: RaiseContext = {}): ReadonlyArray<Raised> {
	switch (report.id) {
		case "development.started":
			return [raise("planning.building", false, { zone: report.params.zone })];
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
		case "migration.arrived":
			return report.params.people > 0
				? [raise("planning.newcomers", false, { people: report.params.people })]
				: [];
		case "migration.no-arrivals.no-vacant-dwelling":
			return [raise("planning.no-homes")];
		case "migration.no-arrivals.no-open-job":
			return [raise("planning.no-jobs")];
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
		case "utility.regional":
		case "utility.isolated": {
			let { utility, served } = report.params;
			if (served >= 1) return [];
			let matter: MatterId =
				utility === "electricity" ? "utilities.power-shortage" : "utilities.water-shortage";
			return [raise(matter, served <= SEVERE_SERVICE)];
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
		case "economy.largest-outflow":
			return context.net !== undefined && context.net < 0
				? [raise("treasury.in-the-red", false, { reason: report.params.reason })]
				: [];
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
		case "reliability.road-failed":
			return [raise("streets.road-closed")];
		case "reliability.potholes": {
			let { segments, broken, carDamage } = report.params;
			if (segments === 0) return [];
			return [raise("streets.potholes", broken / segments >= SEVERE_BROKEN_SHARE, { carDamage })];
		}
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
			return [];
	}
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
