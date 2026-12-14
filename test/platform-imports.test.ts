/**
 * Repo-wide guard that every package's `#platform/*` entry follows one layout: all five runtime
 * conditions in resolver order, existing targets under `src/platform/`, and browser and
 * default variants free of `node:` imports.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, test } from "vitest";

import type { PlatformFacts } from "./platform-imports.js";

import { platformImportProblems } from "./platform-imports.js";

/** Repo root, resolved from this file so the scan targets the same tree from any cwd. */
const ROOT = join(import.meta.dirname, "..");

/** A conforming `#platform/zlib` entry. */
const ZLIB = {
	workerd: "./src/platform/zlib.web.ts",
	browser: "./src/platform/zlib.web.ts",
	bun: "./src/platform/zlib.node.ts",
	node: "./src/platform/zlib.node.ts",
	default: "./src/platform/zlib.web.ts",
};

/** Every file a conforming `#platform/zlib` package holds, with its source. */
const ZLIB_FILES: Record<string, string> = {
	"src/platform/zlib.web.ts": "export default {};",
	"src/platform/zlib.node.ts": 'import { inflateSync } from "node:zlib";',
};

/** Facts for an in-memory package holding the zlib files, with the given `imports` field. */
function facts(imports: unknown): PlatformFacts {
	return { dir: "example", imports, read: (path) => ZLIB_FILES[path] ?? null };
}

describe("platformImportProblems", () => {
	test("accepts a conforming entry and a package without one", () => {
		expect(platformImportProblems(facts({ "#platform/zlib": ZLIB }))).toEqual([]);
		expect(platformImportProblems(facts(undefined))).toEqual([]);
	});

	test("ignores imports outside #platform/", () => {
		expect(platformImportProblems(facts({ "#internal": "./src/internal.ts" }))).toEqual([]);
	});

	test("names a missing condition and a wrong order", () => {
		let { bun: _bun, ...withoutBun } = ZLIB;
		let { default: fallback, workerd, ...rest } = ZLIB;

		expect(platformImportProblems(facts({ "#platform/zlib": withoutBun }))).toEqual([
			"example: #platform/zlib must list exactly workerd, browser, bun, node, default, in that order",
		]);
		expect(
			platformImportProblems(facts({ "#platform/zlib": { ...rest, workerd, default: fallback } })),
		).toEqual([
			"example: #platform/zlib must list exactly workerd, browser, bun, node, default, in that order",
		]);
	});

	test("names a target outside src/platform and one that does not exist", () => {
		let entry = { ...ZLIB, bun: "./src/zlib.bun.ts", node: "./src/platform/zlib.bun.ts" };

		expect(platformImportProblems(facts({ "#platform/zlib": entry }))).toEqual([
			"example: #platform/zlib bun must point at a ./src/platform/zlib.<variant>.ts file",
			"example: #platform/zlib node points at ./src/platform/zlib.bun.ts, which does not exist",
		]);
	});

	test("refuses a node: import in a file a browser or an unknown runtime resolves", () => {
		let entry = {
			...ZLIB,
			browser: "./src/platform/zlib.node.ts",
			default: "./src/platform/zlib.node.ts",
		};

		expect(platformImportProblems(facts({ "#platform/zlib": entry }))).toEqual([
			"example: #platform/zlib browser resolves ./src/platform/zlib.node.ts, which imports a node: module",
			"example: #platform/zlib default resolves ./src/platform/zlib.node.ts, which imports a node: module",
		]);
	});

	test("lets workerd resolve a variant that imports a module nodejs_compat provides", () => {
		let entry = { ...ZLIB, workerd: "./src/platform/zlib.node.ts" };

		expect(platformImportProblems(facts({ "#platform/zlib": entry }))).toEqual([]);
	});
});

describe("every package's #platform imports", () => {
	test("follow the layout", () => {
		let problems: string[] = [];
		for (let dir of readdirSync(join(ROOT, "packages"))) {
			let manifestPath = join(ROOT, "packages", dir, "package.json");
			if (!existsSync(manifestPath)) continue;
			let manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as { imports?: unknown };
			problems.push(
				...platformImportProblems({
					dir,
					imports: manifest.imports,
					read: (path) => {
						let file = join(ROOT, "packages", dir, path);
						return existsSync(file) ? readFileSync(file, "utf8") : null;
					},
				}),
			);
		}

		expect(problems).toEqual([]);
	});
});
