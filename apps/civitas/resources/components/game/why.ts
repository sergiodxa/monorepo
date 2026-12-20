/**
 * The Why? panel's topics, shaped from the engine's diagnostics: growth, construction,
 * utilities and the budget, each led by the engine's own message in the player's language and
 * backed by the numbers it came from, so the player reads one line and opens a topic for them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Diagnostics, Flow } from "~/app/services/simulation/diagnostics";

import { emptyDiagnostics, explain } from "~/app/services/simulation/diagnostics";
import { toUnits } from "~/app/services/simulation/money";

import type { Names } from "./engine-messages";
import type { Locale } from "./language";

import { accountName, buildingList, measure, reasonName, say } from "./engine-messages";
import { messageOr } from "./names";

/** One topic of the panel. */
export interface Topic {
	id: "growth" | "construction" | "utilities" | "budget";
	title: string;
	/** The line shown while the topic is closed. */
	summary: string;
	/** Every sentence the engine wrote about the topic, in the player's language. */
	sentences: string[];
	/** The figures behind the sentences, as label and value. */
	facts: Array<[string, string]>;
}

/** What every topic is shaped with: the player's language and the names the city gives ids. */
interface Reader {
	locale: Locale;
	names: Names;
}

/** The four topics, in the order the panel lists them. */
export function whyTopics(locale: Locale, names: Names, diagnostics: Diagnostics): Topic[] {
	let reader = { locale, names };
	return [
		growth(reader, diagnostics),
		construction(reader, diagnostics),
		utilities(reader, diagnostics),
		budget(reader, diagnostics),
	];
}

/** The engine's sentences for one system's record alone. */
function sentencesFor({ locale, names }: Reader, part: Partial<Diagnostics>): string[] {
	return explain({ ...emptyDiagnostics(), ...part }).map((message) => say(locale, names, message));
}

/** Who moved in or out this week and what drew or pushed them. */
function growth(reader: Reader, { migration }: Diagnostics): Topic {
	let { t, integer, percent, money } = reader.locale;
	let sentences = sentencesFor(reader, { migration });
	let facts: Array<[string, string]> = [];
	if (migration !== null) {
		let { arrival } = migration;
		facts.push(
			[t("why.arrived"), integer(migration.arrivals)],
			[t("why.left"), integer(migration.departures)],
			[t("why.choosing"), percent(arrival.share)],
			[t("why.vacant"), integer(arrival.vacantDwellings)],
			[t("why.openJobs"), integer(arrival.openJobs)],
			[t("why.regionIncome"), t("why.perMonth", { amount: money(arrival.referenceIncome) })],
		);
		if (arrival.budget !== null) {
			facts.push([
				t("why.newcomerKeeps"),
				t("why.perMonth", { amount: money(arrival.budget.value) }),
			]);
		}
	}
	let quiet = migration === null ? t("why.noMovesYet") : t("why.noMoves");
	return {
		id: "growth",
		title: t("why.topics.growth"),
		summary: sentences[0] ?? quiet,
		sentences,
		facts,
	};
}

/** What developers started today in each zone, or why its lots stay empty. */
function construction(reader: Reader, { development }: Diagnostics): Topic {
	let { locale } = reader;
	let { t, integer } = locale;
	let sentences = sentencesFor(reader, { development });
	let facts = development.map((report): [string, string] => {
		let demand = report.demand.toLocaleString(locale.tag, { maximumFractionDigits: 1 });
		let detail =
			Object.keys(report.started).length > 0
				? t("why.started", { demand, buildings: buildingList(locale, report.started) })
				: t("why.lots", {
						demand,
						lots: integer(report.survey?.lots ?? 0),
						open: integer(report.survey?.open ?? 0),
					});
		return [zoneName(locale, report.zone), detail];
	});
	return {
		id: "construction",
		title: t("why.topics.construction"),
		summary: sentences[0] ?? waitingForLand(locale, development),
		sentences,
		facts,
	};
}

/** A zone's name as the panel writes it. */
function zoneName(locale: Locale, zone: string): string {
	return messageOr(locale, `zoneNames.${zone}`, zone);
}

/** The quiet construction line: which zones' demand has no free zoned land, if any. */
function waitingForLand(locale: Locale, development: Diagnostics["development"]): string {
	let waiting = development
		.filter((report) => report.demand > 0)
		.map((report) => zoneName(locale, report.zone));
	if (waiting.length === 0) return locale.t("why.noDemand");
	return locale.t("why.waitingForLand", { zones: new Intl.ListFormat(locale.tag).format(waiting) });
}

/** How each network serves its load. */
function utilities(reader: Reader, { utilities: reports }: Diagnostics): Topic {
	let { locale } = reader;
	let { t } = locale;
	let sentences = sentencesFor(reader, { utilities: reports });
	let facts = reports.flatMap((report) =>
		report.components.map((component): [string, string] => {
			let unit: "kW" | "water" = report.utility === "electricity" ? "kW" : "water";
			let utility = messageOr(locale, `engine.utilityNames.${report.utility}`, report.utility);
			let label = component.regional
				? t("why.regional", { utility })
				: t("why.network", { utility, network: String(component.network) });
			return [
				label,
				t("why.load", {
					demand: measure(locale, unit, component.demand),
					produced: measure(locale, unit, component.produced),
					imported: measure(locale, unit, component.imported),
					importCapacity: measure(locale, unit, component.importCapacity),
					served: locale.percent(component.served),
				}),
			];
		}),
	);
	return {
		id: "utilities",
		title: t("why.topics.utilities"),
		summary: sentences[0] ?? t("why.noLoad"),
		sentences,
		facts,
	};
}

/** The month's largest movements of money. */
function budget(reader: Reader, { economy }: Diagnostics): Topic {
	let { t } = reader.locale;
	let sentences = sentencesFor(reader, { economy });
	let facts: Array<[string, string]> = [];
	if (economy !== null) {
		facts.push(
			...economy.inflows.map((flow) => flowFact(reader, flow, "+")),
			...economy.outflows.map((flow) => flowFact(reader, flow, "−")),
		);
	}
	let quiet = economy === null ? t("why.booksOpen") : t("why.noMoney");
	return {
		id: "budget",
		title: t("why.topics.budget"),
		summary: sentences[0] ?? quiet,
		sentences,
		facts,
	};
}

/** One line of the books, signed by its direction and shown in currency units. */
function flowFact({ locale, names }: Reader, flow: Flow, sign: "+" | "−"): [string, string] {
	return [
		locale.t("why.flow", {
			account: accountName(locale, names, flow.account),
			reason: reasonName(locale, flow.reason),
		}),
		`${sign}${locale.money(toUnits(flow.amount))}`,
	];
}
