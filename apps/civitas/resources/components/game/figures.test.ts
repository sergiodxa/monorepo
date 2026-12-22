/**
 * The figure groups the City window and the Networks flyout list: each is empty until the engine
 * has a record for it, reads the engine's numbers in the player's language, and keeps a big
 * city's networks to a short list.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type {
	ComponentReport,
	Diagnostics,
	MigrationReport,
} from "~/app/services/simulation/diagnostics";

import { emptyDiagnostics } from "~/app/services/simulation/diagnostics";

import { NETWORKS_SHOWN, moneyFacts, moveFacts, networkFigures, zoneFacts } from "./figures";
import { localeFor } from "./language";

const LOCALE = localeFor("es");

/** A network of `demand` kW, served in full. */
function component(network: number, demand: number, regional = false): ComponentReport {
	return {
		network,
		regional,
		produced: demand,
		imported: 0,
		importCapacity: regional ? 500 : 0,
		demand,
		served: 1,
		losses: 0,
		full: [],
		relay: null,
	} as unknown as ComponentReport;
}

/** Diagnostics with only `part` recorded. */
function diagnostics(part: Partial<Diagnostics>): Diagnostics {
	return { ...emptyDiagnostics(), ...part };
}

describe("figures", () => {
	test("every group is empty before the engine has records", () => {
		let empty = emptyDiagnostics();
		expect(moveFacts(LOCALE, empty)).toEqual([]);
		expect(zoneFacts(LOCALE, empty)).toEqual([]);
		expect(moneyFacts(LOCALE, { governments: {}, accounts: {} } as never, empty)).toEqual({
			incoming: [],
			outgoing: [],
		});
		expect(networkFigures(LOCALE, empty)).toEqual({ networks: [], more: 0 });
	});

	test("moves list arrivals, departures and what the city offers", () => {
		let migration = {
			arrivals: 12,
			departures: 3,
			arrival: {
				cause: "arrived",
				budget: null,
				referenceIncome: 450_000,
				share: 0.25,
				vacantDwellings: 40,
				openJobs: 7,
				movers: 5,
			},
		} as unknown as MigrationReport;
		let rows = moveFacts(LOCALE, diagnostics({ migration }));
		expect(rows.slice(0, 5)).toEqual([
			["Llegaron esta semana", "12"],
			["Se fueron esta semana", "3"],
			["Mudanzas que eligen la ciudad", LOCALE.percent(0.25)],
			["Viviendas libres", "40"],
			["Puestos libres", "7"],
		]);
		expect(rows).toHaveLength(6);
	});

	test("a zone with nothing started shows its free and open lots", () => {
		let rows = zoneFacts(
			LOCALE,
			diagnostics({
				development: [
					{
						zone: "residential",
						market: "housing",
						demand: 30,
						started: {},
						survey: { lots: 6, open: 2 },
					} as never,
				],
			}),
		);
		expect(rows).toEqual([["Residencial · demanda 30", "6 libres · 2 disponibles"]]);
	});

	test("networks list the regional one first, then the busiest, and count the rest", () => {
		let components = [
			component(3, 10),
			component(1, 90, true),
			...Array.from({ length: NETWORKS_SHOWN + 1 }, (_, index) => component(10 + index, 5)),
		];
		let { networks, more } = networkFigures(
			LOCALE,
			diagnostics({ utilities: [{ utility: "electricity", components, solved: 1 }] }),
		);
		expect(networks).toHaveLength(NETWORKS_SHOWN);
		expect(networks[0]?.title).toMatch(/red regional$/);
		expect(networks[0]?.facts.map(([label]) => label)).toEqual([
			"Demanda",
			"Producido",
			"Importado",
			"Cubierto",
		]);
		expect(networks[1]?.title).toMatch(/red 3$/);
		expect(networks[1]?.facts.map(([label]) => label)).not.toContain("Importado");
		expect(more).toBe(components.length - NETWORKS_SHOWN);
	});

	test("money splits into what came in and went out, each label capitalised", () => {
		let money = moneyFacts(
			LOCALE,
			{ governments: {}, accounts: {} } as never,
			diagnostics({
				economy: {
					inflows: [{ account: "households", reason: "wages", amount: 30_900_000 }],
					outflows: [{ account: "households", reason: "consumption", amount: 20_467_100 }],
				},
			}),
		);
		expect(money.incoming).toEqual([["Los hogares: sueldos", `+${LOCALE.money(309_000)}`]]);
		expect(money.outgoing).toEqual([["Los hogares: compras", `−${LOCALE.money(204_671)}`]]);
	});
});
