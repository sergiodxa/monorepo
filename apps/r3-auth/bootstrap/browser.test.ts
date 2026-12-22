/**
 * Holds every island to the identity the build can resolve: `clientEntry(import.meta.url, …)`
 * is rewritten into a `file:` id the renderer maps to the island's own chunk, while a written
 * URL names a source path that exists only in development and fails to hydrate once built.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { globSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { expect, test } from "vitest";

/** The app's root, which every path this test reports is relative to. */
const APP_DIR = join(dirname(fileURLToPath(import.meta.url)), "..");

/** The source folder of the component package, whose islands name themselves by specifier. */
const UI_DIR = dirname(createRequire(import.meta.url).resolve("@sdxc/ui"));

/** The specifier each island of the component package is loaded from, by its export name. */
function packageIslands(): Map<string, string> {
	return new Map(
		globSync("**/*.tsx", { cwd: UI_DIR, exclude: ["**/*.test.tsx"] }).flatMap((file) =>
			[
				...readFileSync(join(UI_DIR, file), "utf8").matchAll(
					/clientEntry\(\s*"(@sdxc\/ui\/[^"#]+)#(\w+)"/g,
				),
			].map((match): [string, string] => [match[2] ?? "", match[1] ?? ""]),
		),
	);
}

/** The components a file imports from the component package, by name. */
function packageImports(source: string): string[] {
	return [...source.matchAll(/import \{([^}]*)\} from "@sdxc\/ui[^"]*"/g)].flatMap((match) =>
		(match[1] ?? "").split(",").map((name) => name.trim()),
	);
}

/** Every package component the app renders, with `FilterBar.Apply` as `FilterBarApply`. */
function renderedComponents(): Set<string> {
	return new Set(
		globSync("{app,resources}/**/*.tsx", { cwd: APP_DIR, exclude: ["**/*.test.tsx"] }).flatMap(
			(file) => {
				let source = readFileSync(join(APP_DIR, file), "utf8");
				let imported = new Set(packageImports(source));
				return [...source.matchAll(/<(([A-Z]\w*)[\w.]*)/g)]
					.filter((match) => imported.has(match[2] ?? ""))
					.map((match) => (match[1] ?? "").replaceAll(".", ""));
			},
		),
	);
}

/** Every `clientEntry(` call and the first argument it passes, across the app's components. */
function clientEntryCalls(): { file: string; id: string }[] {
	return globSync("{app,resources}/**/*.tsx", { cwd: APP_DIR }).flatMap((file) =>
		[...readFileSync(join(APP_DIR, file), "utf8").matchAll(/clientEntry\(\s*([^,]+),/g)].map(
			(match) => ({ file, id: match[1] ?? "" }),
		),
	);
}

test("every island is identified by its own module URL", () => {
	let calls = clientEntryCalls();

	expect(calls.length).toBeGreaterThan(0);
	expect(calls.filter((call) => call.id !== "import.meta.url")).toEqual([]);
});

test("every package island the app renders is loaded through the bundler", () => {
	let islands = packageIslands();
	let needed = [...renderedComponents()].flatMap((name) => islands.get(name) ?? []);
	let entry = readFileSync(join(APP_DIR, "bootstrap/browser.ts"), "utf8");

	expect(needed).toContain("@sdxc/ui/app/filter-bar");
	expect(needed.filter((id) => !entry.includes(`import("${id}")`))).toEqual([]);
});

test("the island of a list that loads as it is scrolled is loaded through the bundler", () => {
	let sources = globSync("resources/**/*.tsx", { cwd: APP_DIR }).map((file) =>
		readFileSync(join(APP_DIR, file), "utf8"),
	);
	let entry = readFileSync(join(APP_DIR, "bootstrap/browser.ts"), "utf8");

	expect(sources.some((source) => source.includes('from "@sdxc/lazy-frame/ui"'))).toBe(true);
	expect(entry).toContain('import("@sdxc/lazy-frame/ui")');
});
