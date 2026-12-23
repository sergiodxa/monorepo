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
	legislature: ["governments", "debt", "nextId"],
};

/** Record-valued fields of the saved world whose keys are ids, written as `*` in a path. */
const RECORDS = new Set([
	"buildings",
	"accounts",
	"population",
	"governments",
	"territories",
	"parcels",
	"roads.nodes",
	"roads.segments",
]);

/**
 * Every path whose value differs between `before` and `after`, with record ids as `*`; a key
 * added or removed is named itself, so an owner of `buildings.*.condition` may add `condition`.
 */
function changedPaths(before: unknown, after: unknown, path: string[] = []): string[] {
	if (Object.is(before, after)) return [];
	let isObject = (value: unknown) => typeof value === "object" && value !== null;
	if (!isObject(before) || !isObject(after) || Array.isArray(before) || Array.isArray(after)) {
		return JSON.stringify(before) === JSON.stringify(after) ? [] : [path.join(".")];
	}
	let left = before as Record<string, unknown>;
	let right = after as Record<string, unknown>;
	let keys = new Set([...Object.keys(left), ...Object.keys(right)]);
	let generic = RECORDS.has(path.join("."));
	let paths: string[] = [];
	for (let key of keys) {
		if (!(key in left) || !(key in right)) {
			paths.push([...path, generic ? "*" : key].join("."));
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

/**
 * The world's saved state, minus nothing: every top-level field a system could write, as the
 * JSON a save holds, so a field is compared whole and only a changed one is walked. The catalog
 * the world deep-froze stands as one token while it is that same object, since nothing can write
 * into it, and any catalog put in its place is written out and compared.
 */
function state(world: World): Map<string, string> {
	return new Map(
		Object.entries(world.data).map(([key, value]) => [
			key,
			value === world.content ? FROZEN_CATALOG : JSON.stringify(value),
		]),
	);
}

/** What `state` records for the world's own frozen catalog, which no JSON text can equal. */
const FROZEN_CATALOG = "\u0000frozen-catalog";

/** Every path that differs between two states, walking only the top-level fields that changed. */
function changedState(before: Map<string, string>, after: Map<string, string>): string[] {
	let paths: string[] = [];
	for (let key of new Set([...before.keys(), ...after.keys()])) {
		let left = before.get(key);
		let right = after.get(key);
		if (left === right) continue;
		if (left === undefined || right === undefined) {
			paths.push(key);
			continue;
		}
		paths.push(...changedPaths(JSON.parse(left), JSON.parse(right), [key]));
	}
	return paths;
}

/**
 * Runs `months` of a starter city watching every phase handler and request, and returns each
 * system's or owner's writes outside its own state, the state of owners it asked, a transfer or
 * the allowlist.
 */
function strayWrites(months: number): Record<string, string[]> {
	let stray: Record<string, Set<string>> = {};
	let open: Array<{ owns: string[] }> = [];
	let sim = createSmallWorld(
		{ seed: "ownership" },
		{
			trackChanges: false,
			around(actor, _phase, run) {
				let before = state(sim.world);
				let frame = { owns: [...actor.owns] };
				open.push(frame);
				try {
					run();
				} finally {
					open.pop();
				}
				open.at(-1)?.owns.push(...actor.owns);
				let allowed = [
					...frame.owns,
					`random.${actor.name}`,
					...TRANSFER_PATHS,
					...(CROSS_WRITES[actor.name] ?? []),
				];
				for (let path of changedState(before, state(sim.world))) {
					if (covered(path, allowed)) continue;
					stray[actor.name] ??= new Set();
					stray[actor.name]?.add(path);
				}
			},
		},
	);
	layoutStarterCity(sim);
	buildStarterUtilities(sim);
	sim.advanceTo((months * YEAR) / 12);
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
			"buildings.*",
			"buildings.*.workers",
			"stats.jobs",
		]);
	});

	test("a field added to a record is named, so its owner alone may add it", () => {
		let before = { buildings: { b1: { workers: 0 } }, roads: { segments: { "rs-1": {} } } };
		let after = {
			buildings: { b1: { workers: 0, condition: 1 } },
			roads: { segments: { "rs-1": { condition: 1 } } },
		};

		expect(changedPaths(before, after).sort()).toEqual([
			"buildings.*.condition",
			"roads.segments.*.condition",
		]);
	});
});
