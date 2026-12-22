/**
 * The figures behind the advisors' lines, shaped as small labelled groups from the engine's
 * diagnostics: who moved and what the city offered them, what each zone wants and has, the
 * month's largest money flows, and how each network meets its load.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ComponentReport, Diagnostics } from "~/app/services/simulation/diagnostics";

import { toUnits } from "~/app/services/simulation/money";

import type { Names } from "./engine-messages";
import type { Facts } from "./inspector";
import type { Locale } from "./language";

import { accountName, buildingList, measure, reasonName } from "./engine-messages";
import { messageOr } from "./names";

/** Networks listed one by one; the rest are counted in one line. */
export const NETWORKS_SHOWN = 4;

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

/** Each zone with today's demand, and what started there or the free and open lots it has. */
export function zoneFacts(locale: Locale, diagnostics: Diagnostics): Facts {
	let { t, integer } = locale;
	return diagnostics.development.map((report) => {
		let demand = report.demand.toLocaleString(locale.tag, { maximumFractionDigits: 1 });
		let zone = messageOr(locale, `zoneNames.${report.zone}`, report.zone);
		let detail =
			Object.keys(report.started).length > 0
				? t("figures.started", { buildings: buildingList(locale, report.started) })
				: t("figures.lots", {
						lots: integer(report.survey?.lots ?? 0),
						open: integer(report.survey?.open ?? 0),
					});
		return [
			t("figures.zone", {
				zone: zone.charAt(0).toLocaleUpperCase(locale.tag) + zone.slice(1),
				demand,
			}),
			detail,
		];
	});
}

/**
 * The month's largest inflows and outflows, signed, each led by whose account moved; both empty
 * while the first month's books are open.
 */
export function moneyFacts(
	locale: Locale,
	names: Names,
	diagnostics: Diagnostics,
): { incoming: Facts; outgoing: Facts } {
	let { economy } = diagnostics;
	if (economy === null) return { incoming: [], outgoing: [] };
	let row = (flow: (typeof economy.inflows)[number], sign: "+" | "−"): [string, string] => {
		let label = locale.t("figures.flow", {
			account: accountName(locale, names, flow.account),
			reason: reasonName(locale, flow.reason),
		});
		return [
			label.charAt(0).toLocaleUpperCase(locale.tag) + label.slice(1),
			`${sign}${locale.money(toUnits(flow.amount))}`,
		];
	};
	return {
		incoming: economy.inflows.map((flow) => row(flow, "+")),
		outgoing: economy.outflows.map((flow) => row(flow, "−")),
	};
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
