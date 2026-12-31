/**
 * Tests for expanding `import.meta.glob` in browser code: lazy and eager calls, one export of
 * each file, patterns that leave files out, and calls that stay as written.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

import { afterAll, expect, test } from "vitest";

import { expandGlobs } from "./glob-imports.js";

const ROOT = mkdtempSync(join(tmpdir(), "stories-glob-"));
const MODULE_URL = pathToFileURL(join(ROOT, "apps", "index.ts")).href;

for (let name of ["cairn", "wayfern"]) {
	mkdirSync(join(ROOT, "apps", name), { recursive: true });
	writeFileSync(join(ROOT, "apps", name, "index.tsx"), "export default 1;");
}

afterAll(() => {
	rmSync(ROOT, { recursive: true });
});

test("turns a call into functions that import each file", () => {
	expect(expandGlobs('let a = import.meta.glob("./*/index.tsx");', MODULE_URL)).toBe(
		'let a = ({ "./cairn/index.tsx": () => import("./cairn/index.tsx"), "./wayfern/index.tsx": () => import("./wayfern/index.tsx") });',
	);
});

test("takes one export of each file", () => {
	let code = expandGlobs(
		'import.meta.glob("../apps/c*/index.tsx", { import: "default" })',
		MODULE_URL,
	);
	expect(code).toBe(
		'({ "../apps/cairn/index.tsx": () => import("../apps/cairn/index.tsx").then((module) => module["default"]) })',
	);
});

test("imports every file up front with eager", () => {
	let code = expandGlobs(
		'let a = import.meta.glob(["./*/index.tsx", "!./cairn/*"], { eager: true, import: "default" });',
		MODULE_URL,
	);
	expect(code).toBe(
		'import * as __glob_0 from "./wayfern/index.tsx"; let a = ({ "./wayfern/index.tsx": __glob_0["default"] });',
	);
});

test.each(['import.meta.glob("./*.md", { query: "?raw" })', 'import.meta.glob("/public/*.png")'])(
	"leaves %s as written",
	(code) => {
		expect(expandGlobs(code, MODULE_URL)).toBe(code);
	},
);
