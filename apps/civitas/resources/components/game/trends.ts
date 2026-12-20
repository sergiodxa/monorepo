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

/** Whole numbers with thousands separators. */
const COUNT = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

/** The line a trend shows before its first closed month. */
const NO_MONTH = "No month has closed yet";

/** The trends, in panel order, from the history's records oldest first. */
export function trends(history: ReadonlyArray<MonthlyRecord>): Trend[] {
	let last = history.at(-1);
	return [
		single(
			"population",
			"Population",
			history.map((record) => record.population),
			last === undefined ? NO_MONTH : `${COUNT.format(last.population)} people`,
		),
		single(
			"jobs",
			"Jobs",
			history.map((record) => record.jobs),
			last === undefined ? NO_MONTH : `${COUNT.format(last.jobs)} jobs`,
		),
		single(
			"treasury",
			"Treasury",
			history.map((record) => toUnits(record.treasury)),
			last === undefined ? NO_MONTH : money(toUnits(last.treasury)),
		),
		utility(history, "electricity", "Electricity use", "kW"),
		utility(history, "water", "Water use", "m³ a day"),
	];
}

/** A trend of one series. */
function single(id: Trend["id"], label: string, values: number[], latest: string): Trend {
	return { id, label, values, supply: null, domain: null, latest, short: false };
}

/** A utility's demand against its supply, on one scale from zero. */
function utility(
	history: ReadonlyArray<MonthlyRecord>,
	id: "electricity" | "water",
	label: string,
	unit: string,
): Trend {
	let values = history.map((record) => record[id].demand);
	let supply = history.map((record) => record[id].supply);
	let top = Math.max(1, ...values, ...supply);
	let last = history.at(-1)?.[id];
	let latest =
		last === undefined
			? NO_MONTH
			: `${COUNT.format(last.demand)} of ${COUNT.format(last.supply)} ${unit}`;
	let short = last !== undefined && last.demand > last.supply;
	return { id, label, values, supply, domain: [0, top], latest, short };
}

/** Currency units, signed, with thousands separators. */
function money(value: number): string {
	return `${value < 0 ? "−" : ""}$${COUNT.format(Math.abs(value))}`;
}
