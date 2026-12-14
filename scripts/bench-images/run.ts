/**
 * `bun run bench:images`: bundles each compared package's `bench/cases.ts` with `bun build`, times
 * every library on every case in a fresh Node and Bun process, and rewrites the table between
 * the README's bench markers, so the published comparison is what a consumer's bundle runs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { cpus, platform, release } from "node:os";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

import type { BunPlugin } from "bun";

import { iife } from "@sdxc/iife";
import { isFailure, wrap } from "@sdxc/result";

import type { Listing, Measurement } from "./child.js";
import type { Column, Report, Runtime } from "./table.js";

import { renderReport, replaceBlock, resultKey } from "./table.js";

/** Repo root, resolved from this file so the script works from any cwd. */
const ROOT = join(import.meta.dirname, "../..");

/** The packages whose READMEs carry a generated comparison. */
const PACKAGES = [
	"png",
	"jpeg",
	"webp",
	"font",
	"pdf",
	"raster",
	"image",
	"threads",
	"zip",
	"crypto",
	"qr",
	"uuid",
	"yaml",
] as const;

/** A package whose README carries a generated comparison. */
type PackageName = (typeof PACKAGES)[number];

/**
 * Packages each suite loads from node_modules instead of bundling: they read data files next to
 * their own code, or are native addons, as a consumer's bundler also leaves them out.
 */
const EXTERNAL: Partial<Record<PackageName, string[]>> = {
	font: ["fontkit"],
	image: ["sharp"],
	webp: ["sharp", "@jsquash/webp"],
	pdf: ["pdfkit", "pdf-lib", "@pdf-lib/fontkit", "@react-pdf/renderer", "react"],
	raster: ["@napi-rs/canvas", "@resvg/resvg-js"],
	threads: ["piscina", "tinypool"],
};

/** The runtimes every case runs under, in the order their tables print. */
const RUNTIMES = ["bun", "node"] as const;

/** The p95-to-median ratio above which a measurement is rerun as noisy. */
const P95_LIMIT = 1.5;

/** Extra runs a noisy measurement gets before the quietest one is kept. */
const RETRIES = 2;

/**
 * Rewrites `import.meta.url` in a bench file to the source file's own URL, so a fixture read
 * relative to the file resolves from `bench/` after the bundle moves to a temporary folder.
 */
const SOURCE_URL: BunPlugin = {
	name: "bench-source-url",
	setup(build) {
		build.onLoad({ filter: /\/packages\/[^/]+\/bench\/[^/]+\.ts$/ }, async ({ path }) => ({
			contents: (await readFile(path, "utf8")).replaceAll(
				"import.meta.url",
				JSON.stringify(pathToFileURL(path).href),
			),
			loader: "ts",
		}));
	},
};

/** The flags the command takes. */
interface Options {
	only: PackageName[];
	runtimes: string[];
	check: boolean;
}

/** Parses the flags, or returns a usage message for anything it does not know. */
function options(argv: string[]): Options | string {
	let usage = `Usage: bun run bench:images [--only ${PACKAGES.join("|")}] [--runtime node|bun] [--check]`;
	let result = wrap(
		() =>
			parseArgs({
				args: argv,
				options: {
					only: { type: "string", multiple: true },
					runtime: { type: "string", multiple: true },
					check: { type: "boolean", default: false },
				},
			}).values,
	);
	if (isFailure(result)) return usage;
	let parsed = result.data;
	let only = parsed.only ?? [...PACKAGES];
	let runtimes = parsed.runtime ?? [...RUNTIMES];
	if (only.some((name) => !(PACKAGES as readonly string[]).includes(name))) return usage;
	if (runtimes.some((name) => !(RUNTIMES as readonly string[]).includes(name))) return usage;
	return {
		only: PACKAGES.filter((name) => only.includes(name)),
		runtimes: RUNTIMES.filter((name) => runtimes.includes(name)),
		check: parsed.check ?? false,
	};
}

/** The command that starts `runtime`; Bun is the one running this script. */
function executable(runtime: string): string {
	return runtime === "bun" ? process.execPath : "node";
}

/** The runtime's name and full version, e.g. `Node 26.15.0`. */
function runtimeLabel(runtime: string): string {
	if (runtime === "bun") return `Bun ${Bun.version}`;
	return `Node ${execFileSync("node", ["--version"], { encoding: "utf8" }).trim().replace(/^v/, "")}`;
}

/** The CPU, its core count and the operating system, as the caption names the machine. */
function machine(): string {
	let cores = cpus();
	let system = iife(() => {
		if (platform() !== "darwin") return `${platform()} ${release()}`;
		let version = wrap(() => execFileSync("sw_vers", ["-productVersion"], { encoding: "utf8" }));
		return isFailure(version) ? `darwin ${release()}` : `macOS ${version.data.trim()}`;
	});
	return `${cores[0]?.model.trim() ?? "an unknown CPU"} (${cores.length} cores), ${system}`;
}

/** The installed version of `name` as `directory`'s node_modules lookup finds it. */
async function installedVersion(name: string, directory: string): Promise<string | undefined> {
	for (let at = directory; ; at = dirname(at)) {
		let manifest = join(at, "node_modules", name, "package.json");
		if (existsSync(manifest)) {
			return (JSON.parse(await readFile(manifest, "utf8")) as { version?: string }).version;
		}
		if (dirname(at) === at) return undefined;
	}
}

/**
 * Bundles `packageName`'s cases with the child entry for each runtime into the package's own
 * `node_modules/.cache`, where its external dependencies resolve, returning the files.
 */
async function bundle(
	packageName: PackageName,
	runtimes: string[],
	outdir: string,
): Promise<Map<string, string>> {
	let entry = join(outdir, `${packageName}-entry.ts`);
	await writeFile(
		entry,
		[
			`import { runChild } from ${JSON.stringify(join(import.meta.dirname, "child.ts"))};`,
			`import { SUITE } from ${JSON.stringify(join(ROOT, "packages", packageName, "bench/cases.ts"))};`,
			"await runChild(SUITE, process.argv.slice(2));",
		].join("\n"),
	);
	let bundles = new Map<string, string>();
	for (let runtime of runtimes) {
		let built = await Bun.build({
			entrypoints: [entry],
			outdir: join(outdir, `${packageName}-${runtime}`),
			target: runtime === "bun" ? "bun" : "node",
			external: EXTERNAL[packageName] ?? [],
			plugins: [SOURCE_URL],
		});
		if (!built.success || !built.outputs[0]) {
			throw new AggregateError(built.logs, `Could not bundle ${packageName} for ${runtime}`);
		}
		bundles.set(runtime, built.outputs[0].path);
	}
	return bundles;
}

/** Runs a bundle with `args` under `runtime` and parses the line of JSON it prints. */
function child<T>(runtime: string, file: string, args: string[]): T {
	let output = execFileSync(executable(runtime), [file, ...args], {
		encoding: "utf8",
		maxBuffer: 16 * 1024 * 1024,
		stdio: ["ignore", "pipe", "inherit"],
	});
	return JSON.parse(output.trim().split("\n").at(-1) ?? "null") as T;
}

/** Whether the slow tail of a measurement is wide enough that the run was likely disturbed. */
function noisy(measurement: Measurement): boolean {
	return measurement.samples > 0 && measurement.p95 > P95_LIMIT * measurement.median;
}

/** Measures one library on one case, rerunning a noisy result and keeping the steadiest run. */
function measure(runtime: string, file: string, caseIndex: number, libraryIndex: number) {
	let args = ["run", String(caseIndex), String(libraryIndex)];
	let best = child<Measurement>(runtime, file, args);
	for (let retry = 0; retry < RETRIES && noisy(best); retry++) {
		let next = child<Measurement>(runtime, file, args);
		if (next.p95 / next.median < best.p95 / best.median) best = next;
	}
	return best;
}

/** Measures every case of one package and returns its report. */
async function benchPackage(
	packageName: PackageName,
	runtimes: string[],
	outdir: string,
	warnings: string[],
): Promise<Report> {
	await mkdir(outdir, { recursive: true });
	let bundles = await bundle(packageName, runtimes, outdir);
	let [first = "node"] = runtimes;
	let listing = child<Listing>(first, bundles.get(first) ?? "", ["list"]);
	let columns: Column[] = [];
	let directory = join(ROOT, "packages", packageName);
	for (let library of listing.cases.flatMap((benchCase) => benchCase.libraries)) {
		if (columns.some((column) => column.name === library.name)) continue;
		let version = library.package
			? await installedVersion(library.package, directory)
			: library.version;
		let title = library.title ?? (version ? `${library.name} {version}` : library.name);
		columns.push({ name: library.name, label: title.replace("{version}", version ?? "").trim() });
	}
	let results = new Map<string, Measurement>();
	for (let runtime of runtimes) {
		let file = bundles.get(runtime) ?? "";
		listing.cases.forEach((benchCase, caseIndex) => {
			benchCase.libraries.forEach((library, libraryIndex) => {
				if (library.native && runtime !== first) return;
				process.stderr.write(`${packageName} ${runtime}: ${benchCase.name} / ${library.name}… `);
				let measured = measure(runtime, file, caseIndex, libraryIndex);
				results.set(resultKey(runtime, benchCase.name, library.name), measured);
				process.stderr.write(
					measured.samples > 0
						? `${measured.median.toFixed(2)} ms (p95 ${measured.p95.toFixed(2)})\n`
						: `${measured.verdict ?? "unavailable"}\n`,
				);
				if (noisy(measured)) {
					warnings.push(`${packageName} ${runtime} ${benchCase.name} / ${library.name}`);
				}
			});
		});
	}
	let cases = listing.cases
		.map((benchCase) => benchCase.name)
		.filter((name) =>
			runtimes.some((runtime) =>
				columns.some((column) => {
					let measured = results.get(resultKey(runtime, name, column.name));
					return measured !== undefined && !measured.unavailable;
				}),
			),
		);
	return {
		layout: listing.layout,
		rowHeader: listing.rowHeader ?? "Case",
		blocking: listing.blocking,
		cases,
		columns,
		runtimes: runtimes.map<Runtime>((id) => ({ id, label: runtimeLabel(id) })),
		results,
		machine: machine(),
		date: new Date().toISOString().slice(0, 10),
	};
}

/**
 * Benchmarks the selected packages and prints each block (`--check`) or writes it into the
 * package README and formats the file; exits 1 when a README lacks its markers, 2 on bad flags.
 */
async function main(argv: string[]): Promise<void> {
	let parsed = options(argv);
	if (typeof parsed === "string") {
		process.stderr.write(`${parsed}\n`);
		process.exitCode = 2;
		return;
	}
	let warnings: string[] = [];
	for (let packageName of parsed.only) {
		let outdir = join(ROOT, "packages", packageName, "node_modules", ".cache", "bench-images");
		try {
			let block = renderReport(await benchPackage(packageName, parsed.runtimes, outdir, warnings));
			let readmePath = join(ROOT, "packages", packageName, "README.md");
			if (parsed.check) {
				process.stdout.write(`\n## @sdxc/${packageName}\n\n${block}\n`);
				continue;
			}
			let rewritten = replaceBlock(await readFile(readmePath, "utf8"), block);
			if (rewritten === null) {
				process.stderr.write(`packages/${packageName}/README.md has no bench markers.\n`);
				process.exitCode = 1;
				continue;
			}
			await writeFile(readmePath, rewritten);
			execFileSync("bunx", ["vp", "fmt", readmePath], { cwd: ROOT, stdio: "inherit" });
			process.stderr.write(`Rewrote the benchmark table in packages/${packageName}/README.md.\n`);
		} finally {
			await rm(outdir, { recursive: true, force: true });
		}
	}
	if (warnings.length > 0) {
		process.stderr.write(
			`\nNoisy after ${RETRIES} reruns (p95 above ${P95_LIMIT}× the median):\n  ${warnings.join("\n  ")}\n`,
		);
	}
}

if (import.meta.main) await main(process.argv.slice(2));
