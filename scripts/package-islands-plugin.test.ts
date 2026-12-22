/**
 * The package island plugin, checked on small sources and then on every island the workspace's
 * packages ship: each one must reach the Remix plugin in the form it turns into a browser
 * chunk, because an island it skips renders on the server and never hydrates.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { globSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { parseSync } from "oxc-parser";
import { describe, expect, test } from "vitest";

import { packageIslands } from "./package-islands-plugin.ts";

/** The repository root, which holds the packages whose islands are checked. */
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

/** The apps that hydrate package islands from the URL the server writes for them. */
const APPS = ["blog", "r3-auth", "reader", "sdxc-site", "uptime"];

/** An island as a package writes it, with the type annotation the publish build needs. */
const SOURCE =
	'export const Menu: EntryComponent<Props> = clientEntry("@acme/ui/menu#Menu", function Menu() {});';

/** The plugin's transform, run as Vite would for the module at `id`. */
function transform(code: string, id: string): string | undefined {
	let run = packageIslands().transform as (
		code: string,
		id: string,
	) => { code: string } | undefined;
	return run(code, id)?.code;
}

/** Names of the top-level exports the Remix plugin accepts as islands: `clientEntry(import.meta.url, …)`. */
function hydratableExports(file: string, code: string): string[] {
	return parseSync(file, code).program.body.flatMap((node) => {
		if (node.type !== "ExportNamedDeclaration") return [];
		if (node.declaration?.type !== "VariableDeclaration") return [];
		return node.declaration.declarations.flatMap(({ id, init }) => {
			if (id.type !== "Identifier" || init?.type !== "CallExpression") return [];
			if (init.callee.type !== "Identifier" || init.callee.name !== "clientEntry") return [];
			let [entry] = init.arguments;
			if (entry?.type !== "MemberExpression" || entry.object.type !== "MetaProperty") return [];
			return [id.name];
		});
	});
}

describe("packageIslands", () => {
	test("identifies a workspace island by its module URL", () => {
		expect(transform(SOURCE, "/repo/packages/ui/src/menu.tsx")).toBe(
			"export const Menu: EntryComponent<Props> = clientEntry(import.meta.url, function Menu() {});",
		);
	});

	test("keeps the specifier of an island installed from npm", () => {
		expect(transform(SOURCE, "/repo/node_modules/@acme/ui/dist/menu.js")).toBeUndefined();
	});

	test("leaves a module imported as text alone", () => {
		expect(transform(SOURCE, "/repo/packages/ui/src/menu.tsx?raw")).toBeUndefined();
	});

	test("keeps the specifier when the module exports the island under another name", () => {
		let code = SOURCE.replace("const Menu", "const Dropdown");
		expect(transform(code, "/repo/packages/ui/src/menu.tsx")).toBeUndefined();
	});
});

test("every island a package ships reaches the browser build", () => {
	let islands = globSync("packages/*/src/**/*.tsx", { cwd: ROOT })
		.filter((file) => !file.includes(".test."))
		.flatMap((file) => {
			let path = join(ROOT, file);
			let code = readFileSync(path, "utf8");
			let names = [...code.matchAll(/\bclientEntry\(\s*"@[^"#]+#(\w+)"/g)].map((match) => match[1]);
			if (names.length === 0) return [];
			let hydratable = hydratableExports(path, transform(code, path) ?? code);
			return names.map((name) => ({ file, name, reaches: hydratable.includes(name ?? "") }));
		});

	expect(islands.length).toBeGreaterThan(0);
	expect(islands.filter((island) => !island.reaches)).toEqual([]);
});

test.each(APPS)("%s builds the package islands it renders", (app) => {
	let config = readFileSync(join(ROOT, "apps", app, "vite.config.ts"), "utf8");

	expect(config).toMatch(/plugins: \[\s*packageIslands\(\),\s*remix\(/);
});
