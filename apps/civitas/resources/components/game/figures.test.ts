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
import type { HousingStats } from "~/app/services/simulation/types";

import { emptyDiagnostics } from "~/app/services/simulation/diagnostics";

import {
	NETWORKS_SHOWN,
	QUALIFICATIONS_SHOWN,
	economyFacts,
	moveFacts,
	networkFigures,
	rentFacts,
	treasuryFigures,
	workFacts,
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

describe("rentFacts", () => {
	/** A city's housing counts with `vacancy` empty and rents at `scarcity` times their level. */
	function housing(vacancy: number, scarcity: number): HousingStats {
		return { people: [], burden: [], cityBurden: 0, unhoused: [], moved: [], vacancy, scarcity };
	}

	test("a shortage raises rents and says so, beside the share of homes empty", () => {
		expect(rentFacts(LOCALE, housing(0.01, 1.2), "fall")).toEqual([
			["Alquileres", `Faltan viviendas: ${LOCALE.percent(0.2)} más caros`],
			["Viviendas vacías", LOCALE.percent(0.01)],
		]);
	});

	test("empty homes lower rents, read as a fall rather than a rise", () => {
		let [rent] = rentFacts(localeFor("en"), housing(0.18, 0.93), "fall");
		expect(rent).toEqual(["Rents", "Homes stand empty: 7% lower"]);
	});

	test("rents within half a percent of their level read as usual", () => {
		expect(rentFacts(LOCALE, housing(0.06, 1.004), "fall")[0]).toEqual([
			"Alquileres",
			"En su nivel normal",
		]);
	});

	test("a game that holds rents over empty homes says why they stay at their level", () => {
		expect(rentFacts(LOCALE, housing(0.64, 1), "hold")[0]).toEqual([
			"Alquileres",
			"En su nivel: en esta partida las viviendas vacías no los bajan",
		]);
	});

	test("shows nothing before the engine counts the city's homes", () => {
		expect(rentFacts(LOCALE, undefined, "fall")).toEqual([]);
	});
});

describe("workFacts", () => {
	/** A month's economy under wages by qualification, with `posts` asked and filled. */
	function wages(
		posts: Record<string, { asked: number; filled: number }>,
		unused: Record<string, number> = {},
	): Diagnostics {
		return diagnostics({
			economy: {
				inflows: [],
				outflows: [],
				wages: { average: 1.07, basic: 200_000, unused, posts },
			},
		} as never);
	}

	test("lists the most asked-for studies, the graduates below theirs and the average pay", () => {
		let rows = workFacts(
			LOCALE,
			wages(
				{ technician: { asked: 1200, filled: 950 }, secondary: { asked: 4000, filled: 4000 } },
				{
					engineer: 30,
					"computing-graduate": 12,
				},
			),
		);
		expect(rows).toEqual([
			["Secundaria", `${LOCALE.integer(4000)} puestos, ${LOCALE.integer(4000)} con el título`],
			["Tecnicatura superior", `${LOCALE.integer(1200)} puestos, 950 con el título`],
			["Egresados en puestos que piden menos de lo que estudiaron", "42"],
			["Sueldo promedio", `${LOCALE.money(2140)} por mes`],
		]);
	});

	test("keeps a long list short, counting the rest in one line with their posts", () => {
		let posts = Object.fromEntries(
			["a", "b", "c", "d", "e", "f"].map((id, index) => [
				id,
				{ asked: 60 - index * 10, filled: 5 },
			]),
		);
		let rows = workFacts(localeFor("en"), wages(posts));
		expect(rows).toHaveLength(QUALIFICATIONS_SHOWN + 2);
		expect(rows[QUALIFICATIONS_SHOWN]).toEqual([
			"And 2 more qualifications",
			"30 posts, 10 filled by holders",
		]);
	});

	test("shows the town's wages as a share of the City's, and nothing at the City's own pay", () => {
		let economy = wages({ nurse: { asked: 1, filled: 1 } });

		expect(workFacts(LOCALE, economy, 0.68).at(-1)).toEqual([
			"Sueldos",
			`${LOCALE.percent(0.68)} de lo que paga CABA`,
		]);
		expect(workFacts(LOCALE, economy).at(-1)?.[0]).toBe("Sueldo promedio");
	});

	test("names a single post in the singular", () => {
		let [row] = workFacts(LOCALE, wages({ nurse: { asked: 1, filled: 1 } }));
		expect(row).toEqual(["Enfermería", "1 puesto, 1 con el título"]);
	});

	test("shows nothing before the economy closes a month under wages by qualification", () => {
		expect(workFacts(LOCALE, emptyDiagnostics())).toEqual([]);
	});
});
