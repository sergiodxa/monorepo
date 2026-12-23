/**
 * Coverage of the advisors: every engine report raises a known matter, and every matter has its
 * lines, levels and advice in every language, quoting only the figures it carries.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { WorldChange } from "../simulation/changes";
import type { Stats } from "../simulation/types";

import { localeFor } from "../../../resources/components/game/language";
import en from "../../../resources/locales/advisors/en";
import es from "../../../resources/locales/advisors/es";
import { MESSAGES, message } from "../simulation/messages";

import type { Level, MatterId, ReportId } from "./matters";

import {
	ADVISORS,
	CHANGE_MATTERS,
	MATTERS,
	MESSAGE_MATTERS,
	STATS_MATTERS,
	levelOf,
	raisedBy,
	raisedByChange,
	raisedByStats,
	variant,
} from "./matters";

/** A language's advisor lines, read loosely so a missing entry fails a test instead of typing. */
interface Bundle {
	people: Record<string, unknown>;
	matters: Record<string, Record<string, Record<string, unknown> | undefined> | undefined>;
}

/** The languages the advisors speak. */
const BUNDLES: ReadonlyArray<[string, Bundle]> = [
	["en", en],
	["es", es],
];

/** Every matter id. */
const MATTER_IDS = Object.keys(MATTERS) as Array<MatterId>;

/** The variables a line uses, `{$name}`. */
function variables(line: string): Set<string> {
	return new Set([...line.matchAll(/\{\$(\w+)/g)].map((match) => match[1] ?? ""));
}

/** A matter's entry in a bundle. */
function entryOf(bundle: Bundle, matter: MatterId): Record<string, unknown> | undefined {
	let [advisor, name] = matter.split(".") as [string, string];
	return bundle.matters[advisor]?.[name];
}

describe("advisor coverage", () => {
	test("every engine report other than a command refusal maps to its matters", () => {
		let reports = Object.keys(MESSAGES).filter((id) => !id.startsWith("command."));
		expect(Object.keys(MESSAGE_MATTERS).sort()).toEqual(reports.sort());
	});

	test("every matter is raised by some report, change or statistic", () => {
		let raised = new Set<MatterId>([
			...Object.values(MESSAGE_MATTERS).flat(),
			...Object.values(CHANGE_MATTERS).flat(),
			...STATS_MATTERS,
		]);
		expect(MATTER_IDS.filter((matter) => !raised.has(matter))).toEqual([]);
	});

	test.each(BUNDLES)("%s names every advisor", (_, bundle) => {
		expect(Object.keys(bundle.people).sort()).toEqual([...ADVISORS].sort());
	});

	test.each(BUNDLES)("%s has every matter's levels, advice and no others", (_, bundle) => {
		for (let matter of MATTER_IDS) {
			let entry = entryOf(bundle, matter);
			expect(entry, matter).toBeDefined();
			let { levels, tone } = MATTERS[matter];
			let expected: Array<string> = [...levels];
			if (tone !== "good" || entry?.advice !== undefined) expected.push("advice");
			expect(Object.keys(entry ?? {}).sort(), matter).toEqual(expected.sort());
			for (let level of levels) {
				let lines = Object.values((entry?.[level] ?? {}) as Record<string, string>);
				expect(lines.length, `${matter} ${level}`).toBeGreaterThanOrEqual(
					level === "first" ? 3 : 2,
				);
			}
		}
	});

	test.each(BUNDLES)("%s lines quote only their matter's figures", (_, bundle) => {
		for (let matter of MATTER_IDS) {
			let allowed = new Set(Object.keys(MATTERS[matter].params));
			let entry = entryOf(bundle, matter) ?? {};
			let lines = Object.values(entry).flatMap((value) =>
				typeof value === "string" ? [value] : Object.values(value as Record<string, string>),
			);
			for (let line of lines) {
				for (let name of variables(line)) expect(allowed, `${matter}: ${line}`).toContain(name);
			}
		}
	});

	test("both languages give a matter the same variants", () => {
		for (let matter of MATTER_IDS) {
			for (let level of MATTERS[matter].levels) {
				let english = Object.keys((entryOf(en, matter)?.[level] ?? {}) as object);
				let spanish = Object.keys((entryOf(es, matter)?.[level] ?? {}) as object);
				expect(spanish, `${matter} ${level}`).toEqual(english);
			}
		}
	});
});

describe("advisor lines render", () => {
	test.each(["en", "es"] as const)("%s writes every line with one and with many", (language) => {
		let { t } = localeFor(language);
		let bundle: Bundle = language === "en" ? en : es;
		for (let matter of MATTER_IDS) {
			let [advisor, name] = matter.split(".") as [string, string];
			let entry = entryOf(bundle, matter) ?? {};
			for (let count of [1, 3]) {
				let params = Object.fromEntries(
					Object.entries(MATTERS[matter].params).map(([param, kind]) => [
						param,
						kind === "count" ? count : "x",
					]),
				);
				for (let [part, value] of Object.entries(entry)) {
					let keys = typeof value === "string" ? [""] : Object.keys(value as object);
					for (let key of keys) {
						let path = `advisors.matters.${advisor}.${name}.${part}${key ? `.${key}` : ""}`;
						let line = t(path as never, params as never);
						expect(line, path).not.toMatch(/[{}]|^\s*$/);
						expect(line, path).not.toBe(path);
					}
				}
			}
		}
	});
});

test("plural lines say one differently from many", () => {
	for (let language of ["en", "es"] as const) {
		let { t } = localeFor(language);
		let one = t("advisors.matters.planning.newcomers.first.a" as never, { people: 1 } as never);
		let many = t("advisors.matters.planning.newcomers.first.a" as never, { people: 3 } as never);
		expect(one, language).not.toBe(many);
		expect(many, language).toContain("3");
	}
});

test.each(["en", "es"] as const)("%s gives every advisor three quiet lines", (language) => {
	let { t } = localeFor(language);
	for (let advisor of ADVISORS) {
		for (let key of ["a", "b", "c"]) {
			let path = `advisors.people.${advisor}.quiet.${key}`;
			let line = t(path as never);
			expect(line, path).not.toMatch(/[{}]|^\s*$/);
			expect(line, path).not.toBe(path);
		}
	}
});

test.each(BUNDLES)("%s labels each advisor's area in two words at most", (_, bundle) => {
	for (let person of Object.values(bundle.people) as Array<{ area: string }>) {
		expect(person.area.split(/\s+/).length, person.area).toBeLessThanOrEqual(2);
	}
});

test("the badge counts one and many", () => {
	for (let language of ["en", "es"] as const) {
		let { t } = localeFor(language);
		let one = t("advisors.ui.badge" as never, { count: 1 } as never);
		let many = t("advisors.ui.badge" as never, { count: 3 } as never);
		expect(one, language).not.toBe(many);
		expect(many, language).toContain("3");
	}
});

describe("raisedBy", () => {
	test("raises only the matters its report lists", () => {
		let samples = [
			message("utility.regional", {
				utility: "water",
				demand: 10,
				available: 4,
				served: 0.4,
				imported: 0,
				importCapacity: 0,
			}),
			message("migration.left.services-missing", { people: 3, school: 0.5, care: 1 }),
			message("reliability.potholes", { segments: 4, broken: 1, carDamage: 100 }),
		];
		for (let report of samples) {
			for (let raised of raisedBy(report)) {
				expect(MESSAGE_MATTERS[report.id as ReportId]).toContain(raised.matter);
			}
		}
	});

	test("a city with no shore hears which way the sea lies", () => {
		let report = message("development.water-inland", { direction: "east", distance: 0.8 });
		expect(raisedBy(report)).toEqual([
			{
				matter: "utilities.water-inland",
				severe: false,
				params: { direction: "east", distance: 0.8 },
			},
		]);
	});

	test("a utility serving everyone raises nothing, and under half is severe", () => {
		let report = (served: number) =>
			message("utility.isolated", {
				utility: "electricity",
				network: 2,
				demand: 10,
				available: 10 * served,
				served,
			});
		expect(raisedBy(report(1))).toEqual([]);
		expect(raisedBy(report(0.4))).toEqual([
			{ matter: "utilities.power-shortage", severe: true, params: {} },
		]);
		expect(raisedBy(report(0.8))[0]?.severe).toBe(false);
	});

	test("a source joined to nothing of the city's raises its utility's apart matter", () => {
		let stranded = message("utility.stranded", {
			utility: "water",
			network: 3,
			capacity: 150,
			demand: 0,
		});
		let unjoined = message("utility.unjoined", { utility: "electricity", sources: 1 });

		expect(raisedBy(stranded)).toEqual([
			{ matter: "utilities.water-apart", severe: false, params: {} },
		]);
		expect(raisedBy(unjoined)).toEqual([
			{ matter: "utilities.power-apart", severe: false, params: {} },
		]);
	});

	test("a river short of the intakes' capacity is a problem while water runs short, else a warning", () => {
		let river = (allowance: number, served: number) =>
			raisedBy(message("utility.river", { allowance, firm: 30, capacity: 150, served }));
		expect(river(30, 0.8)).toEqual([{ matter: "utilities.river-low", severe: false, params: {} }]);
		expect(river(30, 0.4)[0]?.severe).toBe(true);
		expect(river(30, 1)).toEqual([{ matter: "utilities.river-tight", severe: false, params: {} }]);
		expect(river(200, 1)).toEqual([{ matter: "utilities.river-tight", severe: false, params: {} }]);
	});

	test("graduates in posts below their studies reach the services advisor with their count", () => {
		expect(raisedBy(message("economy.graduates-idle", { people: 12 }))).toEqual([
			{ matter: "services.graduates-idle", severe: false, params: { people: 12 } },
		]);
	});

	test("water nearly committed warns the planner that growth will stop", () => {
		expect(raisedBy(message("development.water-near", { committed: 80, available: 100 }))).toEqual([
			{ matter: "planning.water-near", severe: false, params: {} },
		]);
	});

	test("word of missing services spreading raises its own warning", () => {
		let spreading = message("migration.services.word-spreading", {
			school: 0.5,
			care: 1,
			fewer: 0.3,
		});
		expect(raisedBy(spreading)[0]?.matter).toBe("services.word-spreading");
	});

	test("care that dirty air and noise add reaches the environment advisor from 5%, naming its source", () => {
		let exposure = (extra: number, traffic: number, industry: number, other: number) =>
			raisedBy(message("migration.services.care-exposure", { extra, traffic, industry, other }));
		expect(exposure(0.03, 0, 1, 0)).toEqual([]);
		expect(exposure(0.06, 0.2, 0.7, 0.1)).toEqual([
			{ matter: "environment.exposure-industry", severe: false, params: {} },
		]);
		expect(exposure(0.2, 0.7, 0.2, 0.1)).toEqual([
			{ matter: "environment.exposure-traffic", severe: true, params: {} },
		]);
		expect(exposure(0.06, 0.1, 0.1, 0.8)[0]?.matter).toBe("environment.exposure-other");
	});

	test("families leaving follow the service that is missing", () => {
		let leaving = (school: number, care: number) =>
			raisedBy(message("migration.left.services-missing", { people: 2, school, care }))[0]?.matter;
		expect(leaving(0.5, 1)).toBe("services.leaving-school");
		expect(leaving(1, 0.5)).toBe("services.leaving-care");
		expect(leaving(0.5, 0.5)).toBe("services.leaving-both");
		expect(leaving(1, 1)).toBeUndefined();
	});

	test("the treasury speaks of the month's balance only when the page knows it", () => {
		let outflow = message("economy.largest-outflow", {
			account: "treasury",
			amount: 100,
			reason: "wages",
		});
		expect(raisedBy(outflow)).toEqual([]);
		expect(raisedBy(outflow, { net: -5 })[0]?.matter).toBe("treasury.in-the-red");
		expect(raisedBy(outflow, { net: 5 })).toEqual([]);
	});

	test("a stalled zone with no lot raises nowhere to build", () => {
		let stalled = message("development.stalled", {
			zone: "residential",
			lots: 0,
			noRoad: 0,
			site: 0,
			noDemand: 0,
			electricity: 0,
			water: 0,
			funds: 0,
			open: 0,
			powerCommitted: 0,
			powerAvailable: 0,
			waterCommitted: 0,
			waterAvailable: 0,
			fundsBalance: 0,
			fundsCost: 0,
		});
		expect(raisedBy(stalled).map((raised) => raised.matter)).toEqual(["planning.no-land"]);
	});
});

describe("levels and variants", () => {
	test("a matter speaks at the highest level it has lines for", () => {
		let cases: Array<[MatterId, boolean, number, Level]> = [
			["utilities.power-shortage", true, 0, "severe"],
			["utilities.power-shortage", false, 1, "lasting"],
			["planning.no-land", true, 0, "first"],
			["planning.newcomers", false, 3, "first"],
		];
		for (let [matter, severe, held, level] of cases) {
			expect(levelOf(matter, severe, held), matter).toBe(level);
		}
	});

	test("a variant is the same on every replay and stays in range", () => {
		let picks = Array.from({ length: 12 }, (_, period) =>
			variant("planning.no-land", "first", period, 6),
		);
		expect(picks).toEqual(
			Array.from({ length: 12 }, (_, period) => variant("planning.no-land", "first", period, 6)),
		);
		expect(picks.every((pick) => pick >= 0 && pick < 6)).toBe(true);
		expect(new Set(picks).size).toBeGreaterThan(1);
	});
});

/** A bill change with the fields its matters read. */
function billChange(bill: Partial<Extract<WorldChange, { type: "bill" }>["bill"]>): WorldChange {
	return {
		type: "bill",
		bill: {
			id: "b",
			chamber: "c",
			kind: "law",
			command: { type: "set-tax-rate", actor: "city", tax: "income", rate: 0.1 },
			submittedAt: 0,
			votesAt: 0,
			status: "pending",
			...bill,
		},
	} as WorldChange;
}

describe("raisedByChange", () => {
	test("a firm asking for a site is Julián's news, and a government's offer is politics'", () => {
		let offer = (kind: string): WorldChange =>
			({
				type: "agreement",
				agreement: { kind, status: "proposed", counterparty: "city" },
			}) as unknown as WorldChange;
		let matters = (kind: string) =>
			raisedByChange(offer(kind), { government: "city" }).map((raised) => raised.matter);

		expect(matters("firm-request")).toEqual(["services.university-offered"]);
		expect(matters("transit-service")).toEqual(["politics.agreement-offer"]);
	});

	test("a flood names its cause and the displaced only when there are some", () => {
		let flood = (kind: "storm" | "surge", displaced: number): WorldChange => ({
			type: "flood",
			record: {
				kind,
				start: 0,
				magnitude: 1,
				tiles: 3,
				deepest: 0.4,
				buildings: [{ id: "a", depth: 0.4 }],
				displaced,
			},
		});
		expect(raisedByChange(flood("storm", 0)).map((raised) => raised.matter)).toEqual([
			"environment.flood-storm",
		]);
		expect(raisedByChange(flood("surge", 4)).map((raised) => raised.matter)).toEqual([
			"environment.flood-surge",
			"environment.flood-displaced",
		]);
	});

	test("an opposition bill speaks of its tax, building or maintenance, and the executive's own of its vote", () => {
		let matters = (bill: Parameters<typeof billChange>[0]) =>
			raisedByChange(billChange(bill)).map((raised) => raised.matter);
		let deficit = { kind: "deficit" } as never;
		let unpopular = { kind: "unpopular" } as never;
		expect(matters({ sponsor: "o", status: "announced", trigger: deficit })).toEqual([
			"politics.opposition-raise",
		]);
		expect(matters({ sponsor: "o", status: "announced", trigger: unpopular })).toEqual([
			"politics.opposition-cut",
		]);
		expect(matters({ sponsor: "o", status: "passed" })).toEqual(["politics.opposition-passed"]);
		expect(matters({ status: "failed" })).toEqual(["politics.bill-failed"]);
		let demand = {
			service: "school",
			building: "school",
			site: { x: 1, y: 1 },
			cost: 1,
			capacity: 1,
		} as never;
		expect(matters({ sponsor: "o", status: "announced", demand })).toEqual([
			"politics.demand-building",
		]);
		expect(matters({ sponsor: "o", status: "passed", demand })).toEqual([
			"politics.demand-set-aside",
		]);
		let maintenance = {
			type: "enact-policy",
			actor: "city",
			policy: "asset-maintenance/full",
		} as never;
		expect(matters({ sponsor: "o", status: "announced", command: maintenance })).toEqual([
			"politics.demand-maintenance",
		]);
		expect(matters({ sponsor: "o", status: "passed", command: maintenance })).toEqual([
			"politics.maintenance-fixed",
		]);
		expect(matters({ status: "pending" })).toEqual([]);
	});

	test("the fiscal emergency speaks only for the player's government, severe under a month", () => {
		let fiscal = (government: string, reserveMonths: number): WorldChange => ({
			type: "fiscal",
			government,
			fiscal: {
				net: -1,
				spending: 10,
				capital: 0,
				reserve: 5,
				reserveMonths,
				deficitMonths: 3,
				emergency: true,
			},
		});
		expect(raisedByChange(fiscal("city", 2), { government: "city" })).toEqual([
			{ matter: "treasury.emergency", severe: false, params: {} },
		]);
		expect(raisedByChange(fiscal("city", 0.5), { government: "city" })[0]?.severe).toBe(true);
		expect(raisedByChange(fiscal("province", 0.5), { government: "city" })).toEqual([]);
	});

	test("another government's tax change reaches the treasury, never the player's own", () => {
		let decision = (government: string): WorldChange => ({
			type: "decision",
			decision: {
				at: 0,
				government,
				rule: "balance-budget",
				action: { kind: "tax-rate", tax: "income", from: 0.1, to: 0.12 },
				measured: 0,
				threshold: 0,
			},
		});
		expect(raisedByChange(decision("province"), { government: "city" })).toEqual([
			{
				matter: "treasury.outside-tax",
				severe: false,
				params: { government: "province", tax: "income" },
			},
		]);
		expect(raisedByChange(decision("city"), { government: "city" })).toEqual([]);
		expect(raisedByChange(decision("province"))).toEqual([]);
		let passed = billChange({
			status: "passed",
			command: { type: "set-tax-rate", actor: "province", tax: "business", rate: 0.05 },
		});
		expect(raisedByChange(passed, { government: "city" })[0]?.matter).toBe("treasury.outside-tax");
	});

	test("diesel fuel on last month's ledger raises the loss", () => {
		let ledger = (fuel: number): WorldChange => ({
			type: "ledger",
			ledger: { current: {}, previous: { utility: { "generation-fuel": fuel } } },
		});
		expect(raisedByChange(ledger(-500))[0]?.matter).toBe("utilities.diesel-loss");
		expect(raisedByChange(ledger(0))).toEqual([]);
		let large = raisedByChange(ledger(-500_000_000));
		expect(large[0]?.matter).toBe("utilities.diesel-large");
		expect(large[0]?.params?.saving).toBeGreaterThan(0);
	});

	test("raises only the matters its change lists", () => {
		let changes: Array<WorldChange> = [
			billChange({ sponsor: "o", status: "overridden" }),
			{ type: "opinion", government: "city", opinion: { approval: 0.2, components: {} } },
		];
		for (let change of changes) {
			for (let raised of raisedByChange(change)) {
				expect(CHANGE_MATTERS[change.type as keyof typeof CHANGE_MATTERS]).toContain(raised.matter);
			}
		}
	});
});

describe("raisedByStats", () => {
	/** Statistics of a quiet city, with the fields the matters read. */
	function stats(overrides: Partial<Stats["education"]> = {}): Stats {
		let exams = { sitting: 0, promoted: 0, repeating: 0, droppedOut: 0, graduates: {}, honours: 0 };
		return {
			education: { unmet: { unreached: 0, full: 0 }, exams, ...overrides },
			healthcare: {},
		} as unknown as Stats;
	}

	test("a quiet city raises nothing", () => {
		expect(raisedByStats(stats())).toEqual([]);
	});

	test("overflowing cesspits are raised once 50 residents live beside one, severe at a twentieth", () => {
		let sanitation = (overflowing: number, cesspits: number) =>
			raisedByStats({
				...stats(),
				sanitation: { sewered: 0, cesspits, overflowing, worst: "", untreated: 0 },
			} as unknown as Stats).map(({ matter, severe, params }) => ({ matter, severe, params }));
		expect(sanitation(49.4, 10_000)).toEqual([]);
		expect(sanitation(60, 10_000)).toEqual([
			{ matter: "environment.cesspits-overflow", severe: false, params: { people: 60 } },
		]);
		expect(sanitation(500, 10_000)).toEqual([
			{ matter: "environment.cesspits-overflow", severe: true, params: { people: 500 } },
		]);
	});

	test("a dirty river and full treatment works are raised, severe when foul or mostly raw", () => {
		let raised = (river: number, overloaded: number) =>
			raisedByStats({
				...stats(),
				sanitation: {
					sewered: 1000,
					cesspits: 0,
					overflowing: 0,
					worst: "",
					untreated: overloaded,
					collected: 200,
					overloaded,
					river,
				},
			} as unknown as Stats).map(({ matter, severe }) => `${matter}${severe ? "!" : ""}`);
		expect(raised(5, 0)).toEqual([]);
		expect(raised(8, 50)).toEqual(["environment.river-dirty", "utilities.treatment-full"]);
		expect(raised(15, 120)).toEqual(["environment.river-dirty!", "utilities.treatment-full!"]);
	});

	test("a river that comes in dirty is blamed on the towns upstream, not the city's outfall", () => {
		let raised = (river: number, entering: number) =>
			raisedByStats({
				...stats(),
				sanitation: {
					sewered: 1000,
					cesspits: 0,
					overflowing: 0,
					worst: "",
					untreated: 0,
					collected: 200,
					overloaded: 0,
					river,
					entering,
				},
			} as unknown as Stats).map(({ matter, severe }) => `${matter}${severe ? "!" : ""}`);
		expect(raised(8, 7.5)).toEqual(["environment.river-dirty-upstream"]);
		expect(raised(14, 13.5)).toEqual(["environment.river-dirty-upstream!"]);
		expect(raised(8, 3)).toEqual(["environment.river-dirty"]);
	});

	test("cleaning a river its outfalls keep fouling is raised, severe when they keep it foul", () => {
		let raised = (grade: "poor" | "foul" | null) =>
			raisedByStats({
				...stats(),
				sanitation: {
					sewered: 1000,
					cesspits: 0,
					overflowing: 0,
					worst: "",
					untreated: 0,
					collected: 200,
					overloaded: 0,
					river: 2,
					...(grade === null ? {} : { cleaningFouled: { grade, worst: "La Costa" } }),
				},
			} as unknown as Stats);
		expect(raised(null)).toEqual([]);
		expect(raised("poor")).toEqual([
			{
				matter: "environment.cleaning-fouled",
				severe: false,
				params: { neighbourhood: "La Costa" },
			},
		]);
		expect(raised("foul")[0]?.severe).toBe(true);
	});

	test("people drinking from the river are raised from fifty, severe when many or the river foul", () => {
		let raised = (drinkers: number, river: number) =>
			raisedByStats({
				...stats(),
				sanitation: {
					sewered: 0,
					cesspits: 1000,
					overflowing: 0,
					worst: "",
					untreated: 0,
					collected: 0,
					overloaded: 0,
					river,
					drinkers,
					drinkersWorst: "La Ribera",
				},
			} as unknown as Stats).filter(({ matter }) => matter === "services.river-drinkers");
		expect(raised(49, 8)).toEqual([]);
		expect(raised(80, 8)).toEqual([
			{
				matter: "services.river-drinkers",
				severe: false,
				params: { people: 80, neighbourhood: "La Ribera" },
			},
		]);
		expect(raised(80, 15)[0]?.severe).toBe(true);
		expect(raised(600, 8)[0]?.severe).toBe(true);
	});

	test("homes backing up below their outfall are raised from one, severe from fifty", () => {
		let raised = (homes: number) =>
			raisedByStats({
				...stats(),
				sanitation: {
					sewered: 1000,
					cesspits: 0,
					overflowing: 0,
					worst: "",
					untreated: 0,
					collected: 0,
					overloaded: 0,
					...(homes > 0 ? { belowOutfall: { homes, people: homes * 3.4, worst: "El Bajo" } } : {}),
				},
			} as unknown as Stats).filter(({ matter }) => matter === "utilities.sewage-below-outfall");
		expect(raised(0)).toEqual([]);
		expect(raised(5)).toEqual([
			{
				matter: "utilities.sewage-below-outfall",
				severe: false,
				params: { homes: 5, people: 17, neighbourhood: "El Bajo" },
			},
		]);
		expect(raised(50)[0]?.severe).toBe(true);
	});

	test("a falling aquifer is raised once pumping outruns it, and severe before wells run short", () => {
		let raised = (groundwater: Stats["groundwater"]) =>
			raisedByStats({ ...stats(), groundwater } as unknown as Stats).filter(
				({ matter }) => matter === "utilities.groundwater-falling",
			);
		let base = { wells: 4, fall: 0.5, rate: 0.1, years: null, share: 1 };
		expect(raised(base)).toEqual([]);
		expect(raised({ ...base, wells: 0, fall: 20 })).toEqual([]);
		expect(raised({ ...base, fall: 2, rate: 0.5, years: 80 })).toEqual([
			{
				matter: "utilities.groundwater-falling",
				severe: false,
				params: { fall: 2, years: 80 },
			},
		]);
		expect(raised({ ...base, fall: 6, rate: 0 })[0]).toMatchObject({
			severe: false,
			params: { fall: 6, years: 0 },
		});
		expect(raised({ ...base, fall: 30, rate: 3, years: 4 })[0]?.severe).toBe(true);
		expect(raised({ ...base, fall: 50, rate: 0, share: 0.6 })[0]?.severe).toBe(true);
	});

	test("empty homes raise falling rents only once the rent level has dropped", () => {
		let housing = (vacancy: number, scarcity: number) =>
			raisedByStats({
				...stats(),
				housing: { vacancy, scarcity, unhoused: [] },
			} as unknown as Stats).map((raised) => raised.matter);
		expect(housing(0.12, 0.9)).toEqual(["planning.rents-falling"]);
		expect(housing(0.12, 1)).toEqual([]);
		expect(housing(0.04, 0.95)).toEqual([]);
	});

	test("waste waiting past a week, or a full site, raises its matter as severe", () => {
		let backlog = (days: number) =>
			raisedBy(message("waste.backlog", { districts: 2, tonnes: 40, days }))[0];
		expect(backlog(3)).toMatchObject({ matter: "planning.waste-uncollected", severe: false });
		expect(backlog(9)).toMatchObject({ matter: "planning.waste-uncollected", severe: true });
		let site = (share: number) =>
			raisedBy(message("waste.site-filling", { building: "landfill", share, years: 0.5 }))[0];
		expect(site(0.95)).toMatchObject({ matter: "planning.site-filling", severe: false });
		expect(site(1)).toMatchObject({ matter: "planning.site-filling", severe: true });
	});

	test("bus reports raise the streets advisor's bus matters with their figures", () => {
		expect(
			raisedBy(
				message("transit.corridor", { from: "Centro", to: "", drivers: 240, minutes: 12 }),
			)[0],
		).toMatchObject({
			matter: "streets.bus-suggested",
			severe: false,
			params: { from: "Centro", to: "", drivers: 240, minutes: 12 },
		});
		expect(raisedBy(message("transit.no-corridor", { reason: "no-depot" }))[0]).toMatchObject({
			matter: "streets.bus-none",
			params: { reason: "no-depot" },
		});
		expect(
			raisedBy(message("transit.line-full", { line: "7", riders: 300, buses: 3 }))[0],
		).toMatchObject({ matter: "streets.bus-crowded", params: { line: "7", buses: 3 } });
		expect(
			raisedBy(message("transit.line-empty", { line: "7 - Centro", riders: 40, buses: 2 }))[0],
		).toMatchObject({ matter: "streets.bus-empty", params: { line: "7 - Centro", buses: 2 } });
		expect(raisedBy(message("transit.line-late", { line: "7", minutes: 14 }))[0]).toMatchObject({
			matter: "streets.bus-late",
			params: { line: "7", minutes: 14 },
		});
	});

	test("families leaving over uncollected waste raise the planning matter with their count", () => {
		let report = message("migration.left.waste-uncollected", { people: 30, dirty: 0.4 });
		expect(raisedBy(report)[0]).toMatchObject({
			matter: "planning.leaving-waste",
			params: { people: 30, dirty: 0.4 },
		});
	});

	test("lots waiting for a sewer raise waiting for sewer with their count", () => {
		let report = message("development.sewer-needed", {
			zone: "residential",
			lots: 12,
			neighbourhood: "",
		});
		expect(raisedBy(report)[0]).toMatchObject({
			matter: "planning.waiting-for-sewer",
			params: { lots: 12 },
		});
	});

	test("a building that costs more than the surplus raises its running cost", () => {
		let report = message("finance.running-cost", {
			building: "school",
			cost: 29_272,
			surplus: 1_000,
		});
		expect(raisedBy(report)[0]).toMatchObject({
			matter: "treasury.running-cost",
			params: { building: "school", cost: 29_272, surplus: 1_000 },
		});
	});

	test("an oil move raises rising or falling by its direction, quoting its size", () => {
		expect(raisedBy(message("fuel.oil-moved", { change: -0.3 }))[0]).toMatchObject({
			matter: "treasury.oil-down",
			params: { change: 0.3 },
		});
		expect(raisedBy(message("fuel.oil-supply-cut", { change: 0.6 }))[0]?.matter).toBe(
			"treasury.oil-up",
		);
	});

	test("shopping in the region raises shopping away, severe above half", () => {
		let away = (share: number) =>
			raisedBy(message("economy.shopping-away", { share, amount: 1000 }));
		expect(away(0.2)[0]).toMatchObject({ matter: "planning.shopping-away", severe: false });
		expect(away(0.6)[0]).toMatchObject({ matter: "planning.shopping-away", severe: true });
	});

	test("a short intake at a private university raises university struggling", () => {
		let raised = raisedByStats({
			...stats(),
			higherEducation: { shortIntake: 1 },
		} as unknown as Stats);
		expect(raised[0]).toMatchObject({ matter: "services.university-struggling" });
	});

	test("a private university announcing its closure raises university closing", () => {
		let raised = raisedByStats({
			...stats(),
			higherEducation: { closing: [{ building: "b-1", at: 100 }] },
		} as unknown as Stats);
		expect(raised[0]).toMatchObject({
			matter: "services.university-closing",
			params: { count: 1 },
		});
	});

	test("a shortfall of specialists names the ward or the residents training", () => {
		let residency = (places: number) =>
			raisedByStats({
				...stats(),
				higherEducation: {
					residency: { places, residents: 6, entrants: 2, specialists: 4, needed: 10, teaching: 0 },
				},
			} as unknown as Stats)[0];
		expect(residency(0)).toMatchObject({
			matter: "services.specialists-untrained",
			params: { people: 6 },
		});
		expect(residency(20)).toMatchObject({
			matter: "services.specialists-training",
			params: { people: 6, residents: 6 },
		});
	});

	test("land running out inside the limits raises no room, severe below 1%", () => {
		let land = (free: number) =>
			raisedByStats({ ...stats(), land: { area: 1000, free } } as unknown as Stats);
		expect(land(80)).toEqual([]);
		expect(land(40)[0]).toMatchObject({ matter: "planning.no-room", severe: false });
		expect(land(5)[0]).toMatchObject({ matter: "planning.no-room", severe: true });
	});

	test("a piece of block green big enough for a street raises it with its neighbourhood", () => {
		let green = (largest: number) =>
			raisedByStats({
				...stats(),
				blockGreen: { tiles: largest + 4, largest, neighbourhood: "n-1" },
			} as unknown as Stats);
		expect(green(20)).toEqual([]);
		expect(green(40)[0]).toMatchObject({
			matter: "planning.block-green",
			params: { neighbourhood: "n-1" },
		});
	});

	test("full schools and exams compare with the year before", () => {
		let sat = (promoted: number) => ({
			sitting: 100,
			promoted,
			repeating: 0,
			droppedOut: 0,
			graduates: {},
			honours: 0,
		});
		let matters = raisedByStats(
			stats({ unmet: { unreached: 0, full: 12 }, exams: sat(90), previousExams: sat(80) }),
		).map((raised) => raised.matter);
		expect(matters).toEqual(["services.schools-full", "services.exams-better"]);
		expect(
			raisedByStats(stats({ exams: sat(70), previousExams: sat(80) })).map(
				(raised) => raised.matter,
			),
		).toEqual(["services.exams-worse"]);
		expect(raisedByStats(stats({ exams: sat(82), previousExams: sat(80) }))).toEqual([]);
	});

	test("raises only the matters it lists", () => {
		let all = raisedByStats({
			...stats({ unmet: { unreached: 0, full: 1 } }),
			exposure: { pm25: 40, nox: 30, noise: 70 },
			housing: { unhoused: [2, 0] },
		} as unknown as Stats);
		for (let raised of all) expect(STATS_MATTERS).toContain(raised.matter);
		expect(all.map((raised) => raised.matter)).toContain("planning.no-affordable-home");
	});
});
