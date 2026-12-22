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

import {
	NETWORKS_SHOWN,
	economyFacts,
	moveFacts,
	networkFigures,
	treasuryFigures,
	zoneFacts,
} from "./figures";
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
		expect(economyFacts(LOCALE, { governments: {}, accounts: {} } as never, empty)).toEqual([]);
		expect(treasuryFigures(LOCALE, {})).toEqual({
			incoming: [],
			outgoing: [],
			totals: { in: 0, out: 0, net: 0 },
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

	test("a zone with nothing started says how many lots are empty, ready, and what holds the rest", () => {
		let rows = zoneFacts(
			LOCALE,
			diagnostics({
				development: [
					{
						zone: "residential",
						market: "housing",
						demand: 30,
						started: {},
						survey: { lots: 6, open: 2, blocked: { water: 1, electricity: 3 } },
					} as never,
				],
			}),
		);
		expect(rows).toEqual([
			["Residencial · demanda 30", "6 lotes vacíos · 2 listos para construir"],
			["Qué frena al resto", "3 sin electricidad suficiente y 1 sin agua suficiente"],
		]);
	});

	test("a zone that started buildings counts each type beside its singular name", () => {
		let rows = zoneFacts(
			LOCALE,
			diagnostics({
				development: [
					{
						zone: "residential",
						market: "housing",
						demand: 30,
						started: { house: 3, apartments: 1 },
						survey: null,
					} as never,
				],
			}),
		);
		expect(rows).toEqual([
			["Residencial · demanda 30", "obras iniciadas: Casa ×3 y Edificio de departamentos"],
		]);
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

	test("the treasury's book lists each reason, largest first, with what came in, went out and the net", () => {
		let money = treasuryFigures(LOCALE, {
			"business-tax": 50_000_00,
			upkeep: -12_000_00,
			"income-tax": 80_000_00,
			repair: -3_000_00,
			interest: 0,
		});
		expect(money.incoming).toEqual([
			["Impuesto a las ganancias", `+${LOCALE.money(80_000)}`],
			["Ingresos brutos", `+${LOCALE.money(50_000)}`],
		]);
		expect(money.outgoing).toEqual([
			["Mantenimiento", `−${LOCALE.money(12_000)}`],
			["Reparaciones", `−${LOCALE.money(3_000)}`],
		]);
		expect(money.totals).toEqual({ in: 130_000, out: 15_000, net: 115_000 });
	});

	test("households' and firms' money reads as who received or paid it, and leaves out the treasury", () => {
		let rows = economyFacts(
			LOCALE,
			{ governments: {}, accounts: {} } as never,
			diagnostics({
				economy: {
					inflows: [
						{ account: "households", reason: "wages", amount: 30_900_000 },
						{ account: "treasury", reason: "income-tax", amount: 1_000_000 },
					],
					outflows: [{ account: "businesses", reason: "wages", amount: 30_900_000 }],
				},
			}),
		);
		expect(rows).toEqual([
			["Sueldos que reciben los hogares", `+${LOCALE.money(309_000)}`],
			["Sueldos que pagan las empresas", `−${LOCALE.money(309_000)}`],
		]);
	});
});
