/**
 * The engine's dependency rules, read from the source: no run-time import cycle, no system that
 * imports another system, and no system that reaches construction by importing the command
 * module, so every write to another owner's state goes through a request.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";

import { describe, expect, test } from "vitest";

/** The engine's folder; every module below it is part of the graph. */
const ROOT = import.meta.dirname;

/** Systems that still import `commands.ts`; it only shrinks, and empties once all post requests. */
const COMMAND_IMPORT_ALLOWLIST: ReadonlyArray<string> = ["development"];

/**
 * Every run-time import between the engine's own modules, keyed by the importing module's path
 * relative to the engine folder. Type-only imports and test files carry no run-time dependency.
 */
function importGraph(): Map<string, string[]> {
	let graph = new Map<string, string[]>();
	for (let file of sourceFiles(ROOT)) {
		let source = readFileSync(file, "utf8");
		let targets: string[] = [];
		let pattern = /^(?:import|export)\s+(?!type\b)[^;]*?\sfrom\s+"(\.{1,2}\/[^"]+)";/gms;
		for (let match of source.matchAll(pattern)) {
			let specifier = match[1];
			if (specifier === undefined) continue;
			targets.push(relative(ROOT, resolve(dirname(file), specifier)));
		}
		graph.set(relative(ROOT, file).replace(/\.ts$/, ""), targets);
	}
	return graph;
}

/** The engine's non-test TypeScript files, recursively. */
function sourceFiles(directory: string): string[] {
	let files: string[] = [];
	for (let entry of readdirSync(directory, { withFileTypes: true })) {
		let path = join(directory, entry.name);
		if (entry.isDirectory()) {
			if (entry.name !== "node_modules") files.push(...sourceFiles(path));
			continue;
		}
		if (entry.name.endsWith(".ts") && !entry.name.endsWith(".test.ts")) files.push(path);
	}
	return files;
}

/** The first import cycle found, as the modules around it, or null when the graph has none. */
function findCycle(graph: Map<string, string[]>): string[] | null {
	let state = new Map<string, "open" | "done">();
	let path: string[] = [];
	let visit = (node: string): string[] | null => {
		if (state.get(node) === "done") return null;
		if (state.get(node) === "open") return [...path.slice(path.indexOf(node)), node];
		state.set(node, "open");
		path.push(node);
		for (let target of graph.get(node) ?? []) {
			let cycle = visit(target);
			if (cycle !== null) return cycle;
		}
		path.pop();
		state.set(node, "done");
		return null;
	};
	for (let node of [...graph.keys()].sort()) {
		let cycle = visit(node);
		if (cycle !== null) return cycle;
	}
	return null;
}

/** The imports from `systems/` modules that match `accept`, as `from -> to`. */
function systemImports(graph: Map<string, string[]>, accept: (target: string) => boolean) {
	let found: string[] = [];
	for (let [from, targets] of graph) {
		if (!from.startsWith("systems/")) continue;
		for (let target of targets) if (accept(target)) found.push(`${from} -> ${target}`);
	}
	return found.sort();
}

describe("engine boundaries", () => {
	test("the engine's modules import each other without a cycle", () => {
		let graph = importGraph();

		expect(graph.size).toBeGreaterThan(10);
		expect(findCycle(graph)).toBeNull();
	});

	test("no system imports another system", () => {
		let found = systemImports(importGraph(), (target) => target.startsWith("systems/"));

		expect(found).toEqual([]);
	});

	test("only allowlisted systems import the command module", () => {
		let found = systemImports(importGraph(), (target) => target === "commands");

		expect(found).toEqual(COMMAND_IMPORT_ALLOWLIST.map((name) => `systems/${name} -> commands`));
	});

	test("the cycle finder reports a cycle it is given", () => {
		let graph = new Map([
			["a", ["b"]],
			["b", ["c"]],
			["c", ["a"]],
		]);

		expect(findCycle(graph)).toEqual(["a", "b", "c", "a"]);
	});
});
