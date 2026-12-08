/**
 * Repo-wide guard that packages import Remix through the scoped `@remix-run/*` packages they
 * declare and apps import it through `remix`, so a package installs only the modules it uses
 * and an app keeps one pin while sharing every module instance with its packages.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { existsSync, globSync, readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";

import { unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import type { ImportSide } from "./remix-imports";

import { findCrossedSpecifiers, findSpecifiers, packageName } from "./remix-imports";

/** Repo root, resolved from this file so the scan targets the same tree from any cwd. */
const ROOT = join(import.meta.dirname, "..");

/** Folders that hold installed or generated code rather than source. */
const IGNORED = ["/node_modules/", "/dist/", "/build/", "/.wrangler/"];

/** Kit folders whose files are copied into an app, so they import as an app does. */
const KIT_APP_CODE = ["packages/kit/templates/", "packages/kit/stubs/"];

/** The scoped packages `remix` re-exports, read from the release the kit pins. */
const REMIX_SCOPED: ReadonlySet<string> = new Set(
	Object.keys(
		JSON.parse(
			readFileSync(
				realpathSync(join(ROOT, "packages/kit/node_modules/remix/package.json")),
				"utf8",
			),
		).dependencies,
	),
);

/** A workspace manifest's dependency maps, the only fields this guard reads. */
interface Manifest {
	dependencies?: Record<string, string>;
	devDependencies?: Record<string, string>;
	peerDependencies?: Record<string, string>;
}

/** Every TypeScript source matching `pattern`, skipping installed and generated code. */
function sources(pattern: string): string[] {
	return globSync(pattern, { cwd: ROOT }).filter(
		(path) => !IGNORED.some((folder) => path.includes(folder)) && !path.endsWith(".d.ts"),
	);
}

/** Package sources, kit app code excluded. */
function packageSources(): string[] {
	return sources("packages/*/**/*.{ts,tsx}").filter(
		(path) => !KIT_APP_CODE.some((folder) => path.startsWith(folder)),
	);
}

/** App sources, with the kit's templates and stubs that become an app's files. */
function appSources(): string[] {
	return [
		...sources("apps/*/**/*.{ts,tsx}"),
		...KIT_APP_CODE.flatMap((folder) => sources(`${folder}**/*.{ts,tsx}`)),
	];
}

/** Whether a package file is library code a consumer runs, rather than a test, fixture or bench. */
function isLibraryFile(path: string): boolean {
	return (
		path.split("/")[2] === "src" &&
		!/\.(test|bench)\.tsx?$/.test(path) &&
		!path.includes("/fixtures/")
	);
}

/** Every crossed specifier in `paths`, as `path:line: specifier` for a readable failure. */
function crossings(paths: string[], side: ImportSide): string[] {
	return paths.flatMap((path) =>
		unwrap(
			findCrossedSpecifiers(path, readFileSync(join(ROOT, path), "utf8"), side, REMIX_SCOPED),
		).map(({ line, specifier }) => `${path}:${line}: ${specifier}`),
	);
}

/** The `packages/<name>` directories that have a manifest. */
function packageDirectories(): string[] {
	return globSync("packages/*/package.json", { cwd: ROOT }).map((path) => path.split("/")[1] ?? "");
}

/** The `@remix-run/*` packages the files in `paths` import, mock or augment. */
function scopedImports(paths: string[]): Set<string> {
	let names = new Set<string>();
	for (let path of paths) {
		for (let { specifier } of unwrap(
			findSpecifiers(path, readFileSync(join(ROOT, path), "utf8")),
		)) {
			if (specifier.startsWith("@remix-run/")) names.add(packageName(specifier));
		}
	}
	return names;
}

/** `packages/<name>/package.json`, parsed. */
function manifest(name: string): Manifest {
	return JSON.parse(readFileSync(join(ROOT, "packages", name, "package.json"), "utf8"));
}

describe("Remix imports stay on their side of the package/app line", () => {
	describe("the scanner itself", () => {
		test("finds imports, re-exports, mocks, import types, augmentations and JSX pragmas", () => {
			let source = [
				'import { s } from "remix/data-schema";',
				'export * from "remix/component";',
				'vi.mock("remix/router", () => ({}));',
				'type T = typeof import("remix/headers");',
				'declare module "remix/router" {}',
				"/* @jsxImportSource remix/component */",
			].join("\n");

			expect(
				unwrap(findCrossedSpecifiers("a.ts", source, "package", REMIX_SCOPED)).map(
					({ specifier }) => specifier,
				),
			).toEqual([
				"remix/data-schema",
				"remix/component",
				"remix/router",
				"remix/headers",
				"remix/router",
				"remix/component",
			]);
		});

		test("lets an app import a scoped package remix leaves out", () => {
			let source = [
				'import { Combobox } from "@remix-run/ui/combobox";',
				'import { s } from "@remix-run/data-schema";',
			].join("\n");

			expect(unwrap(findCrossedSpecifiers("a.tsx", source, "app", REMIX_SCOPED))).toEqual([
				{ line: 2, specifier: "@remix-run/data-schema", kind: "import" },
			]);
		});

		test("has an app augment the scoped module, and mock it by either name", () => {
			let source = [
				'import { createContextKey } from "remix/router";',
				'declare module "@remix-run/fetch-router" {}',
				'declare module "remix/router" {}',
				'vi.doMock("@remix-run/component", () => ({}));',
				'vi.doMock("remix/component", () => ({}));',
			].join("\n");

			expect(unwrap(findCrossedSpecifiers("a.ts", source, "app", REMIX_SCOPED))).toEqual([
				{ line: 3, specifier: "remix/router", kind: "augmentation" },
			]);
		});

		test("ignores specifiers written inside strings and comments", () => {
			let source = [
				"/** Built on `remix/router`. */",
				'let sample = `import { s } from "remix/data-schema";`;',
			].join("\n");

			expect(unwrap(findCrossedSpecifiers("a.ts", source, "package", REMIX_SCOPED))).toEqual([]);
		});
	});

	test("packages import the scoped @remix-run packages", () => {
		expect(crossings(packageSources(), "package")).toEqual([]);
	});

	test("apps and the kit's app templates import remix and augment the scoped modules", () => {
		expect(crossings(appSources(), "app")).toEqual([]);
	});

	test("an app declares every scoped module it mocks or augments", () => {
		let problems: string[] = [];
		let files = appSources();
		for (let manifestPath of [
			...globSync("apps/*/package.json", { cwd: ROOT }),
			"packages/kit/templates/app/package.json",
		]) {
			let dir = manifestPath.slice(0, -"package.json".length);
			let { dependencies = {}, devDependencies = {} } = JSON.parse(
				readFileSync(join(ROOT, manifestPath), "utf8"),
			) as Manifest;
			for (let scoped of scopedImports(files.filter((path) => path.startsWith(dir)))) {
				if (!(scoped in { ...dependencies, ...devDependencies })) {
					problems.push(`${dir}: ${scoped} is mocked or augmented but not declared`);
				}
			}
		}

		expect(problems).toEqual([]);
	});

	test("only @sdxc/kit lists remix, as the release it scaffolds", () => {
		let listing = packageDirectories().filter((name) => {
			let { dependencies, devDependencies, peerDependencies } = manifest(name);
			return [dependencies, devDependencies, peerDependencies].some((map) => map?.remix);
		});

		expect(listing).toEqual(["kit"]);
	});

	test("every scoped package a package imports is declared, library imports as installable", () => {
		let problems: string[] = [];
		let files = packageSources();
		for (let name of packageDirectories()) {
			let own = files.filter((path) => path.startsWith(`packages/${name}/`));
			let { dependencies = {}, devDependencies = {}, peerDependencies = {} } = manifest(name);
			for (let scoped of scopedImports(own)) {
				if (!(scoped in { ...dependencies, ...devDependencies, ...peerDependencies })) {
					problems.push(`${name}: ${scoped} is imported but not declared`);
				}
			}
			for (let scoped of scopedImports(own.filter(isLibraryFile))) {
				if (!(scoped in { ...dependencies, ...peerDependencies })) {
					problems.push(`${name}: ${scoped} is a library import missing from its peers`);
				}
			}
		}

		expect(problems).toEqual([]);
	});

	test("a package that renders JSX compiles it against @remix-run/component", () => {
		let missing = packageDirectories().filter((name) => {
			let jsx = sources(`packages/${name}/**/*.tsx`).filter(
				(path) => !KIT_APP_CODE.some((folder) => path.startsWith(folder)),
			);
			if (jsx.length === 0) return false;
			let tsconfig = join(ROOT, "packages", name, "tsconfig.json");
			if (!existsSync(tsconfig)) return true;
			let options = JSON.parse(readFileSync(tsconfig, "utf8")).compilerOptions ?? {};
			return options.jsxImportSource !== "@remix-run/component";
		});

		expect(missing).toEqual([]);
	});
});
