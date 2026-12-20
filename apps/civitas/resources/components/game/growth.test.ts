/**
 * Reading a stall from the engine's development records: which zones count as stalled, the
 * reasons the hint advises on, and the engine's messages it shows in the player's language.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { DevelopmentReport, LotSurvey } from "~/app/services/simulation/diagnostics";

import { emptyDiagnostics } from "~/app/services/simulation/diagnostics";
import { Simulation } from "~/app/services/simulation/engine";

import { say } from "./engine-messages";
import { findStall } from "./growth";
import { localeFor } from "./language";

/** A survey of `lots` lots with the given blocks and room to spare everywhere else. */
function survey(lots: number, blocked: LotSurvey["blocked"], open = 0): LotSurvey {
	return {
		lots,
		blocked,
		open,
		type: "house",
		electricity: { committed: 600, available: 600, needed: 10 },
		water: { committed: 0, available: 100, needed: 1 },
		funds: { balance: 0, cost: 0 },
	};
}

const NO_NAMES = { governments: {}, accounts: {} };

/** A residential day with `demand` and the given survey; nothing started. */
function housing(demand: number, lots: LotSurvey | null): DevelopmentReport {
	return { zone: "residential", market: "housing", demand, started: {}, survey: lots };
}

/** Diagnostics holding only the given development reports. */
function development(...reports: DevelopmentReport[]) {
	return { ...emptyDiagnostics(), development: reports };
}

describe("findStall", () => {
	test("names the blocks in the engine's order and keeps its sentence", () => {
		let stall = findStall(development(housing(40, survey(14, { "no-road": 9, electricity: 5 }))));

		expect(stall?.blocks).toEqual(["no-road", "electricity"]);
		let [message] = stall?.messages ?? [];
		expect(message?.id).toBe("development.stalled");
		if (message === undefined) return;
		expect(say(localeFor("en"), NO_NAMES, message)).toBe(
			"No residential building started: 14 zoned lots, 9 without a road to the region, 5 blocked by electricity (600 kW of 600 kW).",
		);
		expect(say(localeFor("es"), NO_NAMES, message)).toBe(
			"No se empezó ningún edificio residencial: 14 lotes zonificados, 9 sin calle hacia la región y 5 frenados por la electricidad (600 kW de 600 kW).",
		);
	});

	test("asks for zoning when a zone with demand has no free lots", () => {
		let stall = findStall(development(housing(40, survey(0, {}))));

		expect(stall).toEqual({ messages: [], blocks: [], unzoned: ["residential"] });
	});

	test("sees no stall while developers build or lots wait only for demand", () => {
		let building: DevelopmentReport = {
			...housing(40, null),
			started: { house: 2 },
		};

		expect(findStall(development(building))).toBeNull();
		expect(findStall(development(housing(40, survey(6, { "no-demand": 6 }))))).toBeNull();
		expect(findStall(development(housing(0, survey(6, { "no-road": 6 }))))).toBeNull();
		expect(findStall(emptyDiagnostics())).toBeNull();
	});

	test("reads a lot with no road from a running simulation", () => {
		let simulation = Simulation.create({ seed: "growth-test", width: 48, height: 32 });
		let actor = simulation.player;
		simulation.execute({
			type: "zone",
			actor,
			zone: "residential",
			area: { x: 2, y: 2, width: 6, height: 6 },
		});
		simulation.advance(24 * 2);

		let stall = findStall(simulation.diagnostics());

		expect(stall?.blocks ?? []).toContain("no-road");
	});
});
