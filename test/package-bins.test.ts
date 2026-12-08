/**
 * Repo-wide guard that every package command line follows one convention: an `sdxc-<directory>`
 * bin at `src/cli.ts` with a Node shebang, a contract, tests, and `@sdxc/cli` with every peer
 * only it imports as optional peers, so `sdxc pkg <name>` runs every package's command line alike.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, test } from "vitest";

import {
	PACKAGE_COMMAND_LINES,
	PACKAGES_WITHOUT_COMMAND_LINES,
} from "../packages/kit/src/pkg/catalog.js";

import type { PackageBinFacts } from "./package-bins.js";

import { PUBLISHED_BINS, packageBinProblems } from "./package-bins.js";

/** Repo root, resolved from this file so the scan targets the same tree from any cwd. */
const ROOT = join(import.meta.dirname, "..");

/** A conforming command line for `packages/<dir>`, with any fact overridden. */
function facts(dir: string, overrides: Partial<PackageBinFacts> = {}): PackageBinFacts {
	return {
		dir,
		bin: { [`sdxc-${dir}`]: "./src/cli.ts" },
		cliFirstLine: "#!/usr/bin/env node",
		hasContract: true,
		hasCliTest: true,
		cliIsOptionalPeer: true,
		requiredCliOnlyPeers: [],
		...overrides,
	};
}

/** Matches a module specifier in an `import`, `export … from` or dynamic `import()`. */
const SPECIFIER = /(?:\bfrom|\bimport)\s*\(?\s*["']([^"'.][^"']*)["']/g;

/** The package a bare specifier names: its first segment, or two for a scoped name. */
function packageOf(specifier: string): string {
	let segments = specifier.split("/");
	return specifier.startsWith("@") ? segments.slice(0, 2).join("/") : (segments[0] ?? specifier);
}

/**
 * The required peers of `manifest` that only the command line's files (`src/cli.ts`,
 * `src/cli-*.ts`) import, tests aside, so a library install would pull them in for nothing.
 */
function requiredCliOnlyPeers(
	dir: string,
	manifest: {
		peerDependencies?: Record<string, string>;
		peerDependenciesMeta?: Record<string, { optional?: boolean }>;
	},
): string[] {
	let byCli = new Set<string>();
	let byLibrary = new Set<string>();
	let src = join(dir, "src");
	for (let file of readdirSync(src, { recursive: true, encoding: "utf8" })) {
		if (!/\.tsx?$/.test(file) || /\.test\.tsx?$/.test(file)) continue;
		let used = /^cli(-[^/]*)?\.ts$/.test(file) ? byCli : byLibrary;
		for (let [, specifier] of readFileSync(join(src, file), "utf8").matchAll(SPECIFIER)) {
			used.add(packageOf(specifier ?? ""));
		}
	}
	return Object.keys(manifest.peerDependencies ?? {}).filter(
		(peer) =>
			manifest.peerDependenciesMeta?.[peer]?.optional !== true &&
			byCli.has(peer) &&
			!byLibrary.has(peer),
	);
}

/** The facts for every `packages/<dir>` whose manifest declares a `bin`, read from disk. */
function repoFacts(): PackageBinFacts[] {
	let packagesDir = join(ROOT, "packages");
	let found: PackageBinFacts[] = [];
	for (let entry of readdirSync(packagesDir, { withFileTypes: true })) {
		let dir = join(packagesDir, entry.name);
		if (!entry.isDirectory() || !existsSync(join(dir, "package.json"))) continue;
		let manifest = JSON.parse(readFileSync(join(dir, "package.json"), "utf8")) as {
			bin?: string | Record<string, string>;
			dependencies?: Record<string, string>;
			devDependencies?: Record<string, string>;
			peerDependencies?: Record<string, string>;
			peerDependenciesMeta?: Record<string, { optional?: boolean }>;
		};
		if (manifest.bin === undefined) continue;
		let cliPath = join(dir, "src/cli.ts");
		found.push({
			dir: entry.name,
			bin: manifest.bin,
			cliFirstLine: existsSync(cliPath) ? readFileSync(cliPath, "utf8").split("\n")[0] : null,
			hasContract: existsSync(join(dir, "src/cli-contract.ts")),
			hasCliTest: existsSync(join(dir, "src/cli.test.ts")),
			cliIsOptionalPeer:
				manifest.dependencies?.["@sdxc/cli"] === undefined &&
				manifest.peerDependencies?.["@sdxc/cli"] !== undefined &&
				manifest.peerDependencies["@sdxc/cli"] === manifest.devDependencies?.["@sdxc/cli"] &&
				manifest.peerDependenciesMeta?.["@sdxc/cli"]?.optional === true,
			requiredCliOnlyPeers: requiredCliOnlyPeers(dir, manifest),
		});
	}
	return found;
}

describe("package command lines follow one convention", () => {
	describe("the checker itself", () => {
		test("accepts a conforming command line", () => {
			expect(packageBinProblems(facts("jwt"))).toEqual([]);
		});

		test("names every departure", () => {
			let problems = packageBinProblems(
				facts("jwt", {
					bin: { jwt: "./src/cli.ts" },
					cliFirstLine: "#!/usr/bin/env bun",
					hasContract: false,
					hasCliTest: false,
					cliIsOptionalPeer: false,
					requiredCliOnlyPeers: ["@remix-run/data-schema"],
				}),
			);
			expect(problems).toEqual([
				'jwt: bin must be {"sdxc-jwt":"./src/cli.ts"}',
				"jwt: src/cli.ts must start with #!/usr/bin/env node",
				"jwt: src/cli-contract.ts is missing",
				"jwt: src/cli.test.ts is missing",
				"jwt: @sdxc/cli must be an optional peer and a dev dependency with one pin, never a dependency",
				"jwt: @remix-run/data-schema is imported only by the command line and must be an optional peer",
			]);
		});

		test("reports a missing entry point", () => {
			expect(packageBinProblems(facts("qr", { cliFirstLine: null }))).toEqual([
				"qr: src/cli.ts is missing",
			]);
		});

		test("holds a bin published before the convention to its released entry", () => {
			expect(packageBinProblems(facts("spec", { bin: { spec: "./src/cli.ts" } }))).toEqual([]);
			expect(packageBinProblems(facts("spec", { bin: { "sdxc-spec": "./src/cli.ts" } }))).toEqual([
				'spec: bin must stay {"spec":"./src/cli.ts"}',
			]);
		});
	});

	test("every package bin in the repo conforms", () => {
		expect(repoFacts().flatMap(packageBinProblems)).toEqual([]);
	});

	test("sdxc pkg knows every published package, and which have a command line", () => {
		let packagesDir = join(ROOT, "packages");
		let withCommandLine: string[] = [];
		let without: string[] = [];
		for (let entry of readdirSync(packagesDir, { withFileTypes: true })) {
			let path = join(packagesDir, entry.name, "package.json");
			if (!entry.isDirectory() || !existsSync(path)) continue;
			let manifest = JSON.parse(readFileSync(path, "utf8")) as { private?: boolean; bin?: unknown };
			if (manifest.private === true || PUBLISHED_BINS[entry.name]) continue;
			(manifest.bin === undefined ? without : withCommandLine).push(entry.name);
		}

		expect(Object.keys(PACKAGE_COMMAND_LINES).sort()).toEqual(withCommandLine.sort());
		expect([...PACKAGES_WITHOUT_COMMAND_LINES].sort()).toEqual(without.sort());
	});
});
