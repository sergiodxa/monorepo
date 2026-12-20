/**
 * The side panel's trend lines, read from the city's monthly history: population, jobs, the
 * treasury, and electricity and water use against supply. Each carries its latest reading in
 * words, so a line is never the only place a number lives.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { MonthlyRecord } from "~/app/services/simulation/types";

import { toUnits } from "~/app/services/simulation/money";

import type { Locale } from "./language";

import { measure } from "./engine-messages";

/** One trend: its samples, and for a utility the supply drawn behind it on the same scale. */
export interface Trend {
	id: "population" | "jobs" | "treasury" | "electricity" | "water";
	label: string;
	values: number[];
	/** Supply each month, for the trends that compare use against it. */
	supply: number[] | null;
	/** The plotted range; a utility's covers both lines so they compare. */
	domain: [number, number] | null;
	/** The latest month in words, or a note that no month has closed. */
	latest: string;
	/** Whether the latest month used more than it had, which the panel marks. */
	short: boolean;
}

/** The trends, in panel order, from the history's records oldest first. */
export function trends(locale: Locale, history: ReadonlyArray<MonthlyRecord>): Trend[] {
	let { t, integer, money } = locale;
	let last = history.at(-1);
	let noMonth = t("trends.noMonth");
	return [
		single(
			"population",
			t("trends.population"),
			history.map((record) => record.population),
			last === undefined ? noMonth : t("trends.people", { count: integer(last.population) }),
		),
		single(
			"jobs",
			t("trends.jobs"),
			history.map((record) => record.jobs),
			last === undefined ? noMonth : t("trends.jobCount", { count: integer(last.jobs) }),
		),
		single(
			"treasury",
			t("trends.treasury"),
			history.map((record) => toUnits(record.treasury)),
			last === undefined ? noMonth : money(toUnits(last.treasury)),
		),
		utility(locale, history, "electricity", t("trends.electricity")),
		utility(locale, history, "water", t("trends.water")),
	];
}

/** A trend of one series. */
function single(id: Trend["id"], label: string, values: number[], latest: string): Trend {
	return { id, label, values, supply: null, domain: null, latest, short: false };
}

/** A utility's demand against its supply, on one scale from zero. */
function utility(
	locale: Locale,
	history: ReadonlyArray<MonthlyRecord>,
	id: "electricity" | "water",
	label: string,
): Trend {
	let values = history.map((record) => record[id].demand);
	let supply = history.map((record) => record[id].supply);
	let top = Math.max(1, ...values, ...supply);
	let last = history.at(-1)?.[id];
	let unit: "kW" | "water" = id === "electricity" ? "kW" : "water";
	let latest =
		last === undefined
			? locale.t("trends.noMonth")
			: locale.t("trends.usage", {
					demand: locale.integer(last.demand),
					supply: measure(locale, unit, Math.round(last.supply)),
				});
	let short = last !== undefined && last.demand > last.supply;
	return { id, label, values, supply, domain: [0, top], latest, short };
}
