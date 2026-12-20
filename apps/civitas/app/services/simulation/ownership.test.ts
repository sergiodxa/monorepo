/**
 * Ownership checked at run time: each system's run over a growing city is compared with the state
 * before it, and every changed path must be one the system owns, its own random stream, money
 * moved through a transfer, or a cross-write the allowlist still names.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { buildStarterUtilities, createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import type { System } from "./system";
import type { World } from "./world";

import { YEAR } from "./calendar";
import { SYSTEMS } from "./engine";

/** Money moves through `world.transfer` from any system: balances and this month's ledger lines. */
const TRANSFER_PATHS = ["accounts.*.balance", "ledger.current"];

/**
 * Today's writes into state another owner holds, by system. Entries only go, each with the
 * refactor step that gives the state its owner's resolver; the list ends empty.
 */
const CROSS_WRITES: Readonly<Record<string, ReadonlyArray<string>>> = {
	migration: ["population.*.cohorts", "populationFlows"],
	demographics: ["population.*.cohorts", "populationFlows"],
	development: ["buildings", "nextId", "events", "nextEventSeq", "layers"],
	economy: ["meter"],
};

/** Record-valued fields of the saved world whose keys are ids, written as `*` in a path. */
const RECORDS = new Set(["buildings", "accounts", "population", "governments", "territories"]);

/** Every path whose value differs between `before` and `after`, with record ids as `*`. */
function changedPaths(before: unknown, after: unknown, path: string[] = []): string[] {
	if (Object.is(before, after)) return [];
	let isObject = (value: unknown) => typeof value === "object" && value !== null;
	if (!isObject(before) || !isObject(after) || Array.isArray(before) || Array.isArray(after)) {
		return JSON.stringify(before) === JSON.stringify(after) ? [] : [path.join(".")];
	}
	let left = before as Record<string, unknown>;
	let right = after as Record<string, unknown>;
	let keys = new Set([...Object.keys(left), ...Object.keys(right)]);
	let generic = RECORDS.has(path.at(-1) ?? "") && path.length === 1;
	let paths: string[] = [];
	for (let key of keys) {
		if (!(key in left) || !(key in right)) {
			paths.push([...path].join(".") || key);
			continue;
		}
		paths.push(...changedPaths(left[key], right[key], [...path, generic ? "*" : key]));
	}
	return paths;
}

/** Whether `path` lies under one of `patterns`. */
function covered(path: string, patterns: ReadonlyArray<string>): boolean {
	return patterns.some((pattern) => path === pattern || path.startsWith(`${pattern}.`));
}

/** The world's saved state, minus nothing: every field a system could write. */
function state(world: World): unknown {
	return structuredClone(world.data);
}

/**
 * Runs `months` of a starter city with every system wrapped, and returns each system's writes
 * that it neither owns nor may make through a transfer or the allowlist.
 */
function strayWrites(months: number): Record<string, string[]> {
	let sim = createSmallWorld({ seed: "ownership" }, { trackChanges: false });
	layoutStarterCity(sim);
	buildStarterUtilities(sim);
	let stray: Record<string, Set<string>> = {};
	let originals = new Map<System, PropertyDescriptor | undefined>();
	for (let system of SYSTEMS) {
		let original = Object.getOwnPropertyDescriptor(system, "run");
		originals.set(system, original);
		let run = original?.value as System["run"];
		let allowed = [
			...system.owns,
			`random.${system.name}`,
			...TRANSFER_PATHS,
			...(CROSS_WRITES[system.name] ?? []),
		];
		Object.defineProperty(system, "run", {
			configurable: true,
			value(world: World) {
				let before = state(world);
				run(world);
				for (let path of changedPaths(before, state(world))) {
					if (covered(path, allowed)) continue;
					stray[system.name] ??= new Set();
					stray[system.name]?.add(path);
				}
			},
		});
	}
	try {
		sim.advanceTo((months * YEAR) / 12);
	} finally {
		for (let [system, original] of originals) {
			if (original !== undefined) Object.defineProperty(system, "run", original);
		}
	}
	return Object.fromEntries(Object.entries(stray).map(([name, paths]) => [name, [...paths]]));
}

describe("state ownership", () => {
	test("every system writes only what it owns, transfers money, or is allowlisted", () => {
		expect(strayWrites(4)).toEqual({});
	});

	test("no two systems own the same state", () => {
		let owners = SYSTEMS.flatMap((system) => system.owns.map((path) => [path, system.name]));
		let paths = owners.map(([path]) => path);

		expect(new Set(paths).size).toBe(paths.length);
	});

	test("the diff names a changed field and a new record key", () => {
		let before = { stats: { jobs: 1 }, buildings: { b1: { workers: 0 } } };
		let after = { stats: { jobs: 2 }, buildings: { b1: { workers: 3 }, b2: { workers: 0 } } };

		expect(changedPaths(before, after).sort()).toEqual([
			"buildings",
			"buildings.*.workers",
			"stats.jobs",
		]);
	});
});
