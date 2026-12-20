/**
 * The Why? panel's topics: each led by the engine's sentence, with a quiet line before a system
 * has reported, and the figures behind it in the units a player reads.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { emptyDiagnostics } from "~/app/services/simulation/diagnostics";
import { Simulation } from "~/app/services/simulation/engine";

import { localeFor } from "./language";
import { whyTopics as topicsIn } from "./why";

const ENGLISH = localeFor("en");

const NAMES = { governments: {}, accounts: {} };

/** The topics in English, for a city whose ids carry no names. */
function whyTopics(diagnostics: Parameters<typeof topicsIn>[2]) {
	return topicsIn(ENGLISH, NAMES, diagnostics);
}

describe("whyTopics", () => {
	test("lists growth, construction, utilities and budget with quiet lines before any record", () => {
		let topics = whyTopics(emptyDiagnostics());

		expect(topics.map((topic) => topic.id)).toEqual([
			"growth",
			"construction",
			"utilities",
			"budget",
		]);
		expect(topics.every((topic) => topic.summary.length > 0 && topic.facts.length === 0)).toBe(
			true,
		);
	});

	test("names the zones whose demand waits for land when the engine has no sentence", () => {
		let construction = whyTopics({
			...emptyDiagnostics(),
			development: [
				{ zone: "residential", market: "housing", demand: 180, started: {}, survey: null },
			],
		})[1];

		expect(construction?.summary).toBe("Demand for residential is waiting for free zoned land.");
	});

	test("says a closed month moved no money instead of calling the books open", () => {
		let budget = whyTopics({ ...emptyDiagnostics(), economy: { inflows: [], outflows: [] } })[3];

		expect(budget?.summary).toBe("No money moved in or out last month.");
	});

	test("leads with the engine's sentence and shows money in currency units", () => {
		let topics = whyTopics({
			...emptyDiagnostics(),
			economy: {
				inflows: [{ account: "treasury", reason: "grants", amount: 1_250_000 }],
				outflows: [{ account: "treasury", reason: "maintenance", amount: 40_000 }],
			},
		});
		let budget = topics.find((topic) => topic.id === "budget");

		expect(budget?.summary).toBe("Largest outflow: The treasury paid $400 in maintenance.");
		expect(budget?.facts).toEqual([
			["The treasury: grants", "+$12,500"],
			["The treasury: maintenance", "−$400"],
		]);
		expect(
			topicsIn(localeFor("es"), NAMES, {
				...emptyDiagnostics(),
				economy: {
					inflows: [],
					outflows: [{ account: "households", reason: "revenue-sharing", amount: 40_000 }],
				},
			})[3]?.summary,
		).toBe("Mayor egreso: $\u00a0400 en coparticipación, pagados por los hogares.");
	});

	test("shapes every topic from a running city", () => {
		let simulation = Simulation.create({ seed: "why-test", width: 48, height: 32 });
		simulation.advance(24 * 40);

		let topics = whyTopics(simulation.diagnostics());

		for (let topic of topics) expect(topic.summary).not.toBe("");
		expect(topics.find((topic) => topic.id === "growth")?.facts.length).toBeGreaterThan(0);
	});
});
