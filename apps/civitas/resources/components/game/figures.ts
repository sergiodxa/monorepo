/**
 * The figures behind the advisors' lines, shaped as small labelled groups from the engine's
 * diagnostics and books: who moved and what the city offered them, what each zone wants and has,
 * the treasury's month apart from the wider economy's, and how each network meets its load.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { iife } from "@sdxc/iife";

import type {
	ComponentReport,
	Diagnostics,
	Flow,
	LotBlock,
} from "~/app/services/simulation/diagnostics";
import type { GameSettings } from "~/app/services/simulation/settings";
import type { HousingStats } from "~/app/services/simulation/types";

import { toUnits } from "~/app/services/simulation/money";
import { QUALIFICATIONS } from "~/app/services/simulation/qualifications";

import type { Names } from "./engine-messages";
import type { Facts } from "./inspector";
import type { Locale } from "./language";

import { accountName, buildingList, measure, reasonName } from "./engine-messages";
import { messageOr } from "./names";

/** Networks listed one by one; the rest are counted in one line. */
export const NETWORKS_SHOWN = 4;

/**
 * Where rents stand against their usual level and why, from the engine's rent multiple: a
 * shortage of homes raises them, empty homes lower them. Read beside the share of homes empty,
 * which is what moves them. A game that holds rents over empty homes says so where they stand;
 * empty before the engine first counts the city's homes.
 */
export function rentFacts(
	locale: Locale,
	housing: HousingStats | undefined,
	vacancyRents: GameSettings["vacancyRents"],
): Facts {
	if (housing === undefined) return [];
	let { percent, t } = locale;
	let change = housing.scarcity - 1;
	let rent = iife(() => {
		if (Math.round(Math.abs(change) * 100) === 0) {
			return vacancyRents === "hold" ? t("housing.rent.held") : t("housing.rent.normal");
		}
		let share = percent(Math.abs(change));
		return change > 0
			? t("housing.rent.above", { percent: share })
			: t("housing.rent.below", { percent: share });
	});
	return [
		[t("housing.rents"), rent],
		[t("housing.vacancy"), percent(housing.vacancy)],
	];
}

/** Qualifications listed one by one in the work group; the rest are counted in one line. */
export const QUALIFICATIONS_SHOWN = 4;

/**
 * The city's work by the studies its jobs ask for: the qualifications most asked for with how many
 * of those posts their holders fill, the graduates working below their studies, and what the
 * average job pays; empty until the economy closes a month under wages by qualification.
 */
export function workFacts(locale: Locale, diagnostics: Diagnostics, wageLevel?: number): Facts {
	let wages = diagnostics.economy?.wages;
	if (wages === undefined) return [];
	let { integer, money, t } = locale;
	let rows: Array<[string, string]> = [];
	let asked = Object.entries(wages.posts)
		.filter(([, posts]) => posts.asked > 0)
		.sort(([, a], [, b]) => b.asked - a.asked);
	for (let [id, posts] of asked.slice(0, QUALIFICATIONS_SHOWN)) {
		rows.push([
			qualificationName(locale, id),
			t("work.posts", {
				count: posts.asked,
				asked: integer(posts.asked),
				filled: integer(posts.filled),
			}),
		]);
	}
	let rest = asked.slice(QUALIFICATIONS_SHOWN);
	if (rest.length > 0) {
		let total = (field: "asked" | "filled") =>
			rest.reduce((sum, [, posts]) => sum + posts[field], 0);
		rows.push([
			t("work.others", { count: rest.length }),
			t("work.posts", {
				count: total("asked"),
				asked: integer(total("asked")),
				filled: integer(total("filled")),
			}),
		]);
	}
	let below = Object.values(wages.unused).reduce((sum, people) => sum + people, 0);
	if (below > 0) rows.push([t("work.below"), integer(below)]);
	rows.push([
		t("work.average"),
		t("lot.perMonth", { amount: money(toUnits(Math.round(wages.average * wages.basic))) }),
	]);
	if (wageLevel !== undefined) {
		rows.push([
			t("work.wageLevel"),
			t("work.wageLevelValue", { share: locale.percent(wageLevel) }),
		]);
	}
	return rows;
}

/** A qualification's name in `locale`'s language, or the catalog's until a bundle names it. */
function qualificationName(locale: Locale, id: string): string {
	return messageOr(locale, `qualifications.${id}`, QUALIFICATIONS[id]?.name ?? id);
}

/** Who moved in and out this week and what the city offered movers; empty before the first week. */
export function moveFacts(locale: Locale, diagnostics: Diagnostics): Facts {
	let { migration } = diagnostics;
	if (migration === null) return [];
	let { t, integer, percent, money } = locale;
	let { arrival } = migration;
	let rows: Array<[string, string]> = [
		[t("figures.arrived"), integer(migration.arrivals)],
		[t("figures.left"), integer(migration.departures)],
		[t("figures.choosing"), percent(arrival.share)],
		[t("figures.vacant"), integer(arrival.vacantDwellings)],
		[t("figures.openJobs"), integer(arrival.openJobs)],
		[t("figures.regionIncome"), t("lot.perMonth", { amount: money(arrival.referenceIncome) })],
	];
	if (arrival.budget !== null) {
		rows.push([
			t("figures.newcomerKeeps"),
			t("lot.perMonth", { amount: money(arrival.budget.value) }),
		]);
	}
	return rows;
}

/** The order the zone rows name what holds lots back, as the engine counts them. */
const LOT_BLOCKS: ReadonlyArray<LotBlock> = [
	"no-road",
	"site",
	"no-demand",
	"electricity",
	"water",
	"funds",
];

/**
 * Each zone with today's demand, and what started there or, on a day nothing did, its empty lots,
 * how many of them are ready to build on, and what holds the others back, largest first.
 */
export function zoneFacts(locale: Locale, diagnostics: Diagnostics): Facts {
	let { t, integer } = locale;
	let rows: Array<[string, string]> = [];
	for (let report of diagnostics.development) {
		let demand = report.demand.toLocaleString(locale.tag, { maximumFractionDigits: 1 });
		let zone = messageOr(locale, `zoneNames.${report.zone}`, report.zone);
		let label = t("figures.zone", { zone: capitalised(locale, zone), demand });
		if (Object.keys(report.started).length > 0) {
			rows.push([label, t("figures.started", { buildings: buildingList(locale, report.started) })]);
			continue;
		}
		let survey = report.survey;
		rows.push([
			label,
			t("figures.lots", { lots: integer(survey?.lots ?? 0), open: integer(survey?.open ?? 0) }),
		]);
		let held = LOT_BLOCKS.flatMap((block) => {
			let count = survey?.blocked[block] ?? 0;
			return count > 0 ? [{ block, count }] : [];
		}).sort((first, second) => second.count - first.count);
		if (held.length === 0) continue;
		rows.push([
			t("figures.held"),
			new Intl.ListFormat(locale.tag, { type: "unit" }).format(
				held.map(({ block, count }) =>
					t("figures.heldBy", { count: integer(count), reason: t(`figures.blocks.${block}`) }),
				),
			),
		]);
	}
	return rows;
}

/** The first letter in upper case, for a name that opens a row. */
function capitalised(locale: Locale, text: string): string {
	return text.charAt(0).toLocaleUpperCase(locale.tag) + text.slice(1);
}

/** The treasury's month, from its own books: every reason money came in or went out, and the sums. */
export interface TreasuryFigures {
	incoming: Facts;
	outgoing: Facts;
	/** In whole currency units; `out` is positive. */
	totals: { in: number; out: number; net: number };
}

/**
 * Last month's treasury book, one row per reason, largest first, read from the ledger's closed
 * month. A city whose first month is still open has an empty book.
 */
export function treasuryFigures(
	locale: Locale,
	book: Readonly<Record<string, number>>,
): TreasuryFigures {
	let entries = Object.entries(book)
		.filter(([, amount]) => amount !== 0)
		.sort(([, first], [, second]) => Math.abs(second) - Math.abs(first));
	let row = ([reason, amount]: [string, number]): [string, string] => [
		capitalised(locale, reasonName(locale, reason)),
		`${amount < 0 ? "−" : "+"}${locale.money(toUnits(Math.abs(amount)))}`,
	];
	let incoming = entries.filter(([, amount]) => amount > 0);
	let outgoing = entries.filter(([, amount]) => amount < 0);
	let total = (list: Array<[string, number]>) =>
		toUnits(Math.abs(list.reduce((sum, [, amount]) => sum + amount, 0)));
	return {
		incoming: incoming.map(row),
		outgoing: outgoing.map(row),
		totals: {
			in: total(incoming),
			out: total(outgoing),
			net: toUnits(entries.reduce((sum, [, amount]) => sum + amount, 0)),
		},
	};
}

/**
 * The month's largest flows of households' and firms' money, each read as who received or paid it
 * and for what ("Wages received by households"); the treasury's own flows are left to its book.
 */
export function economyFacts(locale: Locale, names: Names, diagnostics: Diagnostics): Facts {
	let { economy } = diagnostics;
	if (economy === null) return [];
	let row = (flow: Flow, direction: "received" | "paid"): [string, string] => [
		capitalised(
			locale,
			locale.t(`figures.${direction}`, {
				account: accountName(locale, names, flow.account),
				reason: reasonName(locale, flow.reason),
			}),
		),
		`${direction === "received" ? "+" : "−"}${locale.money(toUnits(flow.amount))}`,
	];
	return [
		...economy.inflows.filter(notTreasury).map((flow) => row(flow, "received")),
		...economy.outflows.filter(notTreasury).map((flow) => row(flow, "paid")),
	];
}

/** Whether a flow moved households' or firms' money. */
function notTreasury(flow: Flow): boolean {
	return flow.account !== "treasury";
}

/** One network of one utility, named and with its load. */
export interface NetworkFigures {
	key: string;
	title: string;
	facts: Facts;
}

/**
 * Each network's load, the regional network first and then the busiest, at most `NETWORKS_SHOWN`
 * of them per utility, and how many smaller networks are left out.
 */
export function networkFigures(
	locale: Locale,
	diagnostics: Diagnostics,
): { networks: NetworkFigures[]; more: number } {
	let networks: NetworkFigures[] = [];
	let more = 0;
	for (let report of diagnostics.utilities) {
		let unit: "kW" | "water" = report.utility === "electricity" ? "kW" : "water";
		let utility = messageOr(locale, `engine.utilityNames.${report.utility}`, report.utility);
		let ranked = [...report.components].sort(
			(a, b) => Number(b.regional) - Number(a.regional) || b.demand - a.demand,
		);
		more += Math.max(0, ranked.length - NETWORKS_SHOWN);
		for (let component of ranked.slice(0, NETWORKS_SHOWN)) {
			networks.push({
				key: `${report.utility}-${component.network}`,
				title: component.regional
					? locale.t("figures.regional", { utility })
					: locale.t("figures.network", { utility, network: String(component.network) }),
				facts: loadFacts(locale, unit, component),
			});
		}
	}
	return { networks, more };
}

/** One network's demand, what it produces and imports, and the share it serves. */
function loadFacts(locale: Locale, unit: "kW" | "water", component: ComponentReport): Facts {
	let { t } = locale;
	let rows: Array<[string, string]> = [
		[t("figures.demand"), measure(locale, unit, component.demand)],
		[t("figures.produced"), measure(locale, unit, component.produced)],
	];
	if (component.regional) {
		rows.push([
			t("figures.imported"),
			t("figures.importedValue", {
				imported: measure(locale, unit, component.imported),
				capacity: measure(locale, unit, component.importCapacity),
			}),
		]);
	}
	rows.push([t("figures.served"), locale.percent(component.served)]);
	return rows;
}
