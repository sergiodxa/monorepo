/**
 * Builds real packages into a staging directory and loads the result under Node and Bun, the
 * one check that proves emitted specifiers, declaration files, the rewritten manifest and its
 * per-runtime `imports` agree. The staging directory lives under the OS temp dir and is removed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { execFile } from "node:child_process";
import { existsSync, globSync } from "node:fs";
import { mkdir, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { promisify } from "node:util";

import { isFailure, isSuccess, unwrap } from "@sdxc/result";
import ts from "typescript";
import { afterAll, beforeAll, describe, expect, test } from "vitest";

import type { Package, PackageManifest } from "./workspace.js";

import {
	buildPackage,
	checkDistSpecifiers,
	checkExportTargets,
	createStagingRoot,
	isShippedSource,
} from "./build.js";
import { publishManifest } from "./manifest.js";
import { readPackages } from "./workspace.js";

const ROOT = join(import.meta.dirname, "../..");
const execFileAsync = promisify(execFile);
const VERSION = "0.0.0-test.1";
const REPOSITORY_URL = "git+https://github.com/sergiodxa/monorepo.git";
const GIT_HEAD = "0".repeat(40);

let stagingRoot = "";
let typesDir = "";
let resultDir = "";
let zipDir = "";

function packageNamed(packages: Package[], name: string): Package {
	let pkg = packages.find((candidate) => candidate.name === name);
	if (!pkg) throw new Error(`${name} is not under packages/`);
	return pkg;
}

/** Stages `pkg` exactly as a release would, with the given internal pins. */
async function stage(pkg: Package, pins: Record<string, string>, stagingDir: string, root = ROOT) {
	let manifest = unwrap(
		publishManifest(pkg, {
			version: VERSION,
			pins,
			gitHead: GIT_HEAD,
			repository: { url: REPOSITORY_URL, directory: `packages/${pkg.dir}` },
		}),
	);
	await unwrap(buildPackage(pkg, root, stagingDir, manifest));
}

async function stagedManifest(stagingDir: string): Promise<PackageManifest> {
	return JSON.parse(await readFile(join(stagingDir, "package.json"), "utf8")) as PackageManifest;
}

beforeAll(async () => {
	stagingRoot = await unwrap(createStagingRoot());
	typesDir = join(stagingRoot, "types");
	resultDir = join(stagingRoot, "result");
	let packages = await unwrap(readPackages(ROOT));
	await stage(packageNamed(packages, "@sdxc/types"), {}, typesDir);
	await stage(packageNamed(packages, "@sdxc/result"), { "@sdxc/types": VERSION }, resultDir);
	zipDir = join(stagingRoot, "zip");
	await stage(packageNamed(packages, "@sdxc/zip"), { "@sdxc/result": VERSION }, zipDir);
}, 120_000);

afterAll(async () => {
	if (stagingRoot !== "") await rm(stagingRoot, { recursive: true, force: true });
});

describe("isShippedSource", () => {
	test.each(["button.stories.tsx", "button.test.tsx", "button.cases.ts", "button.probe.ts"])(
		"leaves %s out of the program",
		(file) => expect(isShippedSource(`src/${file}`)).toBe(false),
	);

	test("keeps a module that only mentions stories in its name", () => {
		expect(isShippedSource("src/stories.ts")).toBe(true);
	});
});

describe("buildPackage", () => {
	test("emits JavaScript and declarations for the entry point of both packages", () => {
		for (let dir of [typesDir, resultDir]) {
			expect(existsSync(join(dir, "dist/index.js"))).toBe(true);
			expect(existsSync(join(dir, "dist/index.d.ts"))).toBe(true);
		}
	});

	test("compiles only src/ when the tsconfig also checks the package's own tooling", async () => {
		let root = join(stagingRoot, "workspace");
		let packageDir = join(root, "packages/demo");
		await mkdir(join(packageDir, "src"), { recursive: true });
		await mkdir(join(packageDir, ".config"));
		await writeFile(join(packageDir, "src/index.ts"), "export let answer = 42;\n");
		await writeFile(join(packageDir, ".config/stories.ts"), 'import "../src/reset.css";\n');
		await writeFile(
			join(packageDir, "tsconfig.json"),
			JSON.stringify({
				include: [".config/**/*", "src/**/*"],
				compilerOptions: { module: "nodenext", target: "esnext", types: [] },
			}),
		);
		let manifest = { name: "@sdxc/demo", version: "0.0.1", exports: { ".": "./src/index.ts" } };
		await writeFile(join(packageDir, "package.json"), JSON.stringify(manifest));
		let stagingDir = join(stagingRoot, "demo");

		await stage(
			packageNamed(await unwrap(readPackages(root)), manifest.name),
			{},
			stagingDir,
			root,
		);

		expect(globSync("**/*.js", { cwd: join(stagingDir, "dist") })).toEqual(["index.js"]);
		expect(existsSync(join(packageDir, ".config/stories.js"))).toBe(false);
	});

	test("leaves every test file out of dist", () => {
		expect(globSync("**/*.test.*", { cwd: join(resultDir, "dist") })).toEqual([]);
		expect(globSync("**/*.js", { cwd: join(resultDir, "dist") }).length).toBeGreaterThan(5);
	});

	test("emits specifiers that stay inside dist", async () => {
		expect(isSuccess(await checkDistSpecifiers(resultDir))).toBe(true);
		expect(isSuccess(await checkDistSpecifiers(typesDir))).toBe(true);
	});

	test("writes a manifest with rewritten exports, exact pins and no workspace ranges", async () => {
		let manifest = await stagedManifest(resultDir);
		let raw = await readFile(join(resultDir, "package.json"), "utf8");

		expect(manifest.exports).toEqual({ ".": "./dist/index.js" });
		expect(manifest.version).toBe(VERSION);
		expect(manifest.dependencies).toEqual({ "@sdxc/types": VERSION });
		expect(manifest.publishConfig).toEqual({ access: "public" });
		expect(manifest).not.toHaveProperty("private");
		expect(manifest).not.toHaveProperty("scripts");
		expect(raw).not.toContain("workspace:");
	});

	test("copies the README and the license beside the build", () => {
		expect(existsSync(join(resultDir, "README.md"))).toBe(true);
		expect(existsSync(join(resultDir, "LICENSE.md"))).toBe(true);
	});

	test("loads under Node once its internal dependency is linked", async () => {
		let link = join(resultDir, "node_modules/@sdxc/types");
		await mkdir(dirname(link), { recursive: true });
		await symlink(typesDir, link, "dir");

		await expect(
			execFileAsync(process.execPath, [
				"--input-type=module",
				"-e",
				"await import(process.argv[1])",
				"--",
				join(resultDir, "dist/index.js"),
			]),
		).resolves.toBeDefined();
	}, 30_000);
});

/**
 * Run inside the staged `@sdxc/zip` by each runtime: where `#platform/crc32` resolved, which
 * variant answered, and the checksum the public `crc32` computes through it.
 */
const PLATFORM_PROBE = `
let { crc32 } = await import("./dist/crc32.js");
let platform = (await import("#platform/crc32")).default;
process.stdout.write(JSON.stringify({
	resolved: import.meta.resolve("#platform/crc32").split("/dist/")[1],
	variant: platform.variant,
	check: crc32(new TextEncoder().encode("123456789")),
}));
`;

/** Runs the platform probe in the staged zip package with `command` and its arguments. */
async function probePlatform(command: string, args: string[] = []) {
	let { stdout } = await execFileAsync(command, [...args, join(zipDir, "probe.mjs")], {
		cwd: zipDir,
	});
	return JSON.parse(stdout) as { resolved: string; variant: string; check: number };
}

describe("a package with #platform imports", () => {
	test("publishes its imports map pointing at the emitted variants", async () => {
		let manifest = await stagedManifest(zipDir);

		expect(manifest.imports).toEqual({
			"#platform/crc32": {
				workerd: "./dist/platform/crc32.web.js",
				browser: "./dist/platform/crc32.web.js",
				bun: "./dist/platform/crc32.node.js",
				node: "./dist/platform/crc32.node.js",
				default: "./dist/platform/crc32.web.js",
			},
		});
		for (let variant of ["crc32.web", "crc32.node"]) {
			expect(existsSync(join(zipDir, `dist/platform/${variant}.js`))).toBe(true);
			expect(existsSync(join(zipDir, `dist/platform/${variant}.d.ts`))).toBe(true);
		}
	});

	test("leaves the shared cases and the Bun probe out of dist", () => {
		expect(globSync("**/*.{cases,probe,test}.*", { cwd: join(zipDir, "dist") })).toEqual([]);
	});

	test("resolves each runtime's variant and answers the same checksum", async () => {
		await writeFile(join(zipDir, "probe.mjs"), PLATFORM_PROBE);

		let runs = await Promise.all([
			probePlatform(process.execPath),
			probePlatform("bun"),
			probePlatform(process.execPath, ["--conditions=workerd"]),
			probePlatform(process.execPath, ["--conditions=browser"]),
		]);

		expect(runs.map((run) => run.resolved)).toEqual([
			"platform/crc32.node.js",
			"platform/crc32.node.js",
			"platform/crc32.web.js",
			"platform/crc32.web.js",
		]);
		expect(runs.map((run) => run.check)).toEqual(Array(4).fill(0xcbf43926));
	}, 30_000);

	test("types each variant from its emitted declaration file", () => {
		let containing = join(zipDir, "dist/crc32.d.ts");
		let resolved = (moduleResolution: ts.ModuleResolutionKind, module: ts.ModuleKind) =>
			ts.resolveModuleName("#platform/crc32", containing, { module, moduleResolution }, ts.sys)
				.resolvedModule?.resolvedFileName;

		expect(resolved(ts.ModuleResolutionKind.Bundler, ts.ModuleKind.ESNext)).toBe(
			join(zipDir, "dist/platform/crc32.web.d.ts"),
		);
		expect(resolved(ts.ModuleResolutionKind.NodeNext, ts.ModuleKind.NodeNext)).toBe(
			join(zipDir, "dist/platform/crc32.node.d.ts"),
		);
	});
});

describe("checkDistSpecifiers", () => {
	test("names every emitted specifier that reaches outside dist", async () => {
		let brokenDir = join(stagingRoot, "broken");
		await mkdir(join(brokenDir, "dist"), { recursive: true });
		await writeFile(
			join(brokenDir, "dist/index.js"),
			'import "../src/index.js";\nexport * from "@sdxc/types";\nexport { a } from "./a.js";\n',
		);

		let result = await checkDistSpecifiers(brokenDir);

		expect(isFailure(result)).toBe(true);
		if (isFailure(result)) {
			expect(result.error.message).toBe(
				"Emitted files reach outside dist/:\ndist/index.js: ../src/index.js",
			);
		}
	});

	test("reads import types in declarations and skips specifiers in comments and strings", async () => {
		let declarationDir = join(stagingRoot, "declarations");
		await mkdir(join(declarationDir, "dist"), { recursive: true });
		await writeFile(
			join(declarationDir, "dist/index.d.ts"),
			[
				'/** @example import { a } from "../src/a.js"; */',
				"export declare const note = \"from '../src/b.js'\";",
				'export declare let value: import("../../types/src/index.js").Value;',
			].join("\n"),
		);

		let result = await checkDistSpecifiers(declarationDir);

		expect(isFailure(result) && result.error.message).toBe(
			"Emitted files reach outside dist/:\ndist/index.d.ts: ../../types/src/index.js",
		);
	});

	test("rejects workspace package paths TypeScript writes for inferred return types", async () => {
		let inferredDir = join(stagingRoot, "inferred");
		await mkdir(join(inferredDir, "dist"), { recursive: true });
		await writeFile(
			join(inferredDir, "dist/index.d.ts"),
			[
				'export declare function a(): import("packages/u/src").Mixin;',
				'export declare function b(): import("packages/u/src/index.js").Mixin;',
			].join("\n"),
		);

		let result = await checkDistSpecifiers(inferredDir);

		expect(isFailure(result) && result.error.message).toBe(
			[
				"Emitted files reach outside dist/:",
				"dist/index.d.ts: packages/u/src",
				"dist/index.d.ts: packages/u/src/index.js",
			].join("\n"),
		);
	});
});

describe("checkExportTargets", () => {
	test("accepts targets the staged tree holds and names every missing one", async () => {
		let present = await checkExportTargets(resultDir, {
			name: "@sdxc/result",
			exports: { ".": "./dist/index.js" },
		});
		let missing = await checkExportTargets(resultDir, {
			name: "@sdxc/result",
			exports: { ".": "./dist/index.js", "./missing": "./dist/missing.js" },
			bin: { tool: "bin/tool.js" },
		});

		expect(isSuccess(present)).toBe(true);
		expect(isFailure(missing)).toBe(true);
		if (isFailure(missing)) {
			expect(missing.error.message).toBe(
				"@sdxc/result exports targets missing from the staged package: ./dist/missing.js, bin/tool.js",
			);
		}
	});
});
