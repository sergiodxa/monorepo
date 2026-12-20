/**
 * The Why? panel's topics, shaped from the engine's diagnostics: growth, construction,
 * utilities and the budget, each led by the engine's own sentence and backed by the numbers it
 * came from, so the player reads one line and opens a topic for the figures.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Diagnostics, Flow } from "~/app/services/simulation/diagnostics";

import { describe, emptyDiagnostics } from "~/app/services/simulation/diagnostics";
import { toUnits } from "~/app/services/simulation/money";

/** One topic of the panel. */
export interface Topic {
	id: "growth" | "construction" | "utilities" | "budget";
	title: string;
	/** The line shown while the topic is closed. */
	summary: string;
	/** Every sentence the engine wrote about the topic. */
	sentences: string[];
	/** The figures behind the sentences, as label and value. */
	facts: Array<[string, string]>;
}

/** Whole numbers with thousands separators. */
const COUNT = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

/** Figures to one decimal at most. */
const FIGURE = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });

/** The four topics, in the order the panel lists them. */
export function whyTopics(diagnostics: Diagnostics): Topic[] {
	return [
		growth(diagnostics),
		construction(diagnostics),
		utilities(diagnostics),
		budget(diagnostics),
	];
}

/** The engine's sentences for one system's record alone. */
function sentencesFor(part: Partial<Diagnostics>): string[] {
	return describe({ ...emptyDiagnostics(), ...part });
}

/** Who moved in or out this week and what drew or pushed them. */
function growth({ migration }: Diagnostics): Topic {
	let sentences = sentencesFor({ migration });
	let facts: Array<[string, string]> = [];
	if (migration !== null) {
		let { arrival } = migration;
		facts.push(
			["Arrived this week", COUNT.format(migration.arrivals)],
			["Left this week", COUNT.format(migration.departures)],
			["Movers choosing the city", `${Math.round(arrival.share * 100)}%`],
			["Vacant dwellings", COUNT.format(arrival.vacantDwellings)],
			["Open jobs", COUNT.format(arrival.openJobs)],
			["Region's household income", `$${COUNT.format(arrival.referenceIncome)} a month`],
		);
		if (arrival.budget !== null) {
			facts.push(["A newcomer keeps", `$${COUNT.format(arrival.budget.value)} a month`]);
		}
	}
	return {
		id: "growth",
		title: "Growth",
		summary: sentences[0] ?? summaryWithout(migration, "Nobody has moved in or out yet."),
		sentences,
		facts,
	};
}

/** What developers started today in each zone, or why its lots stay empty. */
function construction({ development }: Diagnostics): Topic {
	let sentences = sentencesFor({ development });
	let facts = development.map((report): [string, string] => {
		let started = Object.entries(report.started).map(([type, count]) => `${count} ${type}`);
		let detail =
			started.length > 0
				? `started ${started.join(", ")}`
				: `${COUNT.format(report.survey?.lots ?? 0)} free lots, ${COUNT.format(report.survey?.open ?? 0)} open`;
		return [report.zone, `demand ${FIGURE.format(report.demand)} · ${detail}`];
	});
	return {
		id: "construction",
		title: "Construction",
		summary: sentences[0] ?? waitingForLand(development),
		sentences,
		facts,
	};
}

/** The quiet construction line: which zones' demand has no free zoned land, if any. */
function waitingForLand(development: Diagnostics["development"]): string {
	let waiting = development.filter((report) => report.demand > 0).map((report) => report.zone);
	if (waiting.length === 0) return "No zone has demand for new buildings today.";
	return `Demand for ${waiting.join(", ")} is waiting for free zoned land.`;
}

/** How each network serves its load. */
function utilities({ utilities: reports }: Diagnostics): Topic {
	let sentences = sentencesFor({ utilities: reports });
	let facts = reports.flatMap((report) =>
		report.components.map((component): [string, string] => {
			let unit = report.utility === "electricity" ? "kW" : "m³ a day";
			let name = report.utility === "electricity" ? "Electricity" : "Water";
			let where = component.regional ? "regional network" : `network ${component.network}`;
			return [
				`${name}, ${where}`,
				`${FIGURE.format(component.demand)} ${unit} demanded · ${FIGURE.format(component.produced)} produced · ${FIGURE.format(component.imported)} of ${FIGURE.format(component.importCapacity)} imported · ${Math.round(component.served * 100)}% served`,
			];
		}),
	);
	return {
		id: "utilities",
		title: "Utilities",
		summary: sentences[0] ?? "Electricity and water have no load yet.",
		sentences,
		facts,
	};
}

/** The month's largest movements of money. */
function budget({ economy }: Diagnostics): Topic {
	let sentences = sentencesFor({ economy });
	let facts: Array<[string, string]> = [];
	if (economy !== null) {
		facts.push(
			...economy.inflows.map((flow) => flowFact(flow, "+")),
			...economy.outflows.map((flow) => flowFact(flow, "−")),
		);
	}
	return {
		id: "budget",
		title: "Budget",
		summary:
			sentences[0] ??
			(economy === null
				? "The first month's books are still open."
				: "No money moved in or out last month."),
		sentences,
		facts,
	};
}

/** One line of the books, signed by its direction and shown in currency units. */
function flowFact(flow: Flow, sign: "+" | "−"): [string, string] {
	return [`${flow.account}: ${flow.reason}`, `${sign}$${COUNT.format(toUnits(flow.amount))}`];
}

/** The quiet line for a record the engine wrote nothing about, or the one before any record. */
function summaryWithout(record: unknown, before: string): string {
	return record === null ? before : "Nobody moved in or out this week.";
}
