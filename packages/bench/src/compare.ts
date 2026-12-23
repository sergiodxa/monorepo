/**
 * Compares a package against its rivals: bundles `<directory>/bench/cases.ts` with `Bun.build`
 * for each runtime, times every library on every case in a fresh process, and renders the README
 * block, so the published numbers are what a consumer's bundle runs. Runs under Bun only.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { cpus, platform, release } from "node:os";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import type { Result } from "@sdxc/result";
import type { BunPlugin } from "bun";

import { failure, isFailure, success, wrap } from "@sdxc/result";

import type { Listing, Measurement } from "./child.js";
import type { Suite } from "./suite.js";
import type { Column, Report, Runtime } from "./table.js";

import { resultKey } from "./table.js";

/** The runtimes a comparison runs under, in the order their tables print. */
export const RUNTIMES = ["bun", "node"] as const;

/** A runtime a comparison runs under. */
export type RuntimeName = (typeof RUNTIMES)[number];

/** The p95-to-median ratio above which a measurement is rerun as noisy. */
export const P95_LIMIT = 1.5;

/** Extra runs a noisy measurement gets before the quietest one is kept, on a run that publishes. */
export const RETRIES = 2;

/** What {@link compare} needs besides the package directory. */
export interface CompareOptions {
	runtimes: readonly RuntimeName[];
	/** Extra runs for a noisy measurement; a run that only prints passes 0 and reports it. */
	retries?: number;
	/** Narrows the run to some cases and libraries, for a printed partial table. */
	filter?: Filter;
	/** Receives each progress line as it happens, for a terminal to show. */
	progress?: (text: string) => void;
}

/**
 * Which rows and columns a run measures: a case whose name contains any `cases` entry (case
 * ignored), and a library whose name equals any `libraries` entry; an empty list keeps all.
 */
export interface Filter {
	cases: string[];
	libraries: string[];
}

/** A case a filtered run measures, with the indexes of its kept libraries in the full listing. */
export interface SelectedCase {
	index: number;
	benchCase: Listing["cases"][number];
	libraries: number[];
}

/** A `--case` or `--library` entry that names nothing in the suite: a usage error. */
export class FilterError extends Error {
	override name = "FilterError";
}

/** A finished comparison: the report the README block renders, and what stayed noisy. */
export interface Comparison {
	report: Report;
	/** `runtime case / library` for every measurement still noisy after its reruns. */
	noisy: string[];
}

/** The suite file a package keeps its cases in, relative to the package directory. */
export const CASES_FILE = "bench/cases.ts";

/** The child entry beside this module, `.ts` from source and `.js` once published. */
const CHILD_ENTRY = fileURLToPath(
	new URL(`./child${extname(fileURLToPath(import.meta.url))}`, import.meta.url),
);

/**
 * Rewrites `import.meta.url` in the package's bench files to each file's own URL, so a fixture
 * read relative to the file resolves from `bench/` after the bundle moves to a cache folder.
 */
function sourceUrl(benchDirectory: string): BunPlugin {
	return {
		name: "bench-source-url",
		setup(build) {
			build.onLoad({ filter: /\/bench\/[^/]+\.ts$/ }, async ({ path }) => {
				let contents = await readFile(path, "utf8");
				if (!path.startsWith(`${benchDirectory}/`)) return { contents, loader: "ts" };
				return {
					contents: contents.replaceAll(
						"import.meta.url",
						JSON.stringify(pathToFileURL(path).href),
					),
					loader: "ts",
				};
			});
		},
	};
}

/** The command that starts `runtime`; Bun is the one running the comparison. */
function executable(runtime: RuntimeName): string {
	return runtime === "bun" ? process.execPath : "node";
}

/** The runtime's name and full version, e.g. `Node 26.15.0`. */
function runtimeLabel(runtime: RuntimeName): string {
	if (runtime === "bun") return `Bun ${Bun.version}`;
	return `Node ${execFileSync("node", ["--version"], { encoding: "utf8" }).trim().replace(/^v/, "")}`;
}

/** The operating system as the caption names it, e.g. `macOS 27.0.1`. */
function operatingSystem(): string {
	if (platform() !== "darwin") return `${platform()} ${release()}`;
	let version = wrap(() => execFileSync("sw_vers", ["-productVersion"], { encoding: "utf8" }));
	return isFailure(version) ? `darwin ${release()}` : `macOS ${version.data.trim()}`;
}

/** The CPU, its core count and the operating system, as the caption names the machine. */
function machine(): string {
	let cores = cpus();
	return `${cores[0]?.model.trim() ?? "an unknown CPU"} (${cores.length} cores), ${operatingSystem()}`;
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
 * The packages the suite keeps out of its bundle, read by importing the cases here, before any
 * bundle exists to list them.
 */
async function externals(casesPath: string): Promise<Result<string[], Error>> {
	let loaded = await wrap(async () => (await import(casesPath)) as { SUITE?: Suite });
	if (isFailure(loaded)) return loaded;
	if (!loaded.data.SUITE) return failure(new Error(`${casesPath} exports no SUITE`));
	return success(loaded.data.SUITE.external ?? []);
}

/**
 * Bundles the cases with the child entry for each runtime into `outdir`, inside the package's own
 * `node_modules/.cache` where its external dependencies resolve, returning each bundle's path.
 * `NODE_ENV` is `production`, so a library with a development build is timed as it deploys.
 */
async function bundle(
	directory: string,
	runtimes: readonly RuntimeName[],
	outdir: string,
): Promise<Result<Map<RuntimeName, string>, Error>> {
	let casesPath = join(directory, CASES_FILE);
	let external = await externals(casesPath);
	if (isFailure(external)) return external;
	let entry = join(outdir, "entry.ts");
	await writeFile(
		entry,
		[
			`import { runChild } from ${JSON.stringify(CHILD_ENTRY)};`,
			`import { SUITE } from ${JSON.stringify(casesPath)};`,
			"await runChild(SUITE, process.argv.slice(2));",
		].join("\n"),
	);
	let plugin = sourceUrl(await realpath(join(directory, "bench")));
	let bundles = new Map<RuntimeName, string>();
	for (let runtime of runtimes) {
		let built = await Bun.build({
			entrypoints: [entry],
			outdir: join(outdir, runtime),
			target: runtime === "bun" ? "bun" : "node",
			external: external.data,
			define: { "process.env.NODE_ENV": '"production"' },
			plugins: [plugin],
		});
		if (!built.success || !built.outputs[0]) {
			let logs = built.logs.map((log) => String(log.message)).join("\n");
			return failure(new Error(`Could not bundle ${casesPath} for ${runtime}:\n${logs}`));
		}
		bundles.set(runtime, built.outputs[0].path);
	}
	return success(bundles);
}

/**
 * Runs a bundle with `args` under `runtime` and parses the line of JSON it prints. The process
 * runs in production mode, so a library kept out of the bundle loads its production build too.
 */
function child<T>(runtime: RuntimeName, file: string, args: string[]): Result<T, Error> {
	let output = wrap(() =>
		execFileSync(executable(runtime), [file, ...args], {
			encoding: "utf8",
			env: { ...process.env, NODE_ENV: "production" },
			maxBuffer: 16 * 1024 * 1024,
			stdio: ["ignore", "pipe", "inherit"],
		}),
	);
	if (isFailure(output)) return output;
	let line = output.data.trim().split("\n").at(-1) ?? "";
	let parsed = wrap((): unknown => JSON.parse(line));
	if (isFailure(parsed)) {
		let printed = line === "" ? "nothing" : JSON.stringify(line);
		return failure(new Error(`${runtime} ${file} ${args.join(" ")} printed ${printed}`));
	}
	return success(parsed.data as T);
}

/** Whether the slow tail of a measurement is wide enough that the run was likely disturbed. */
export function noisy(measurement: Measurement): boolean {
	return measurement.samples > 0 && measurement.p95 > P95_LIMIT * measurement.median;
}

/** Measures one library on one case, rerunning a noisy result and keeping the steadiest run. */
function measure(
	runtime: RuntimeName,
	file: string,
	[caseIndex, libraryIndex]: [number, number],
	retries: number,
): Result<Measurement, Error> {
	let args = ["run", String(caseIndex), String(libraryIndex)];
	let best = child<Measurement>(runtime, file, args);
	if (isFailure(best)) return best;
	for (let retry = 0; retry < retries && noisy(best.data); retry++) {
		let next = child<Measurement>(runtime, file, args);
		if (isFailure(next)) return next;
		if (next.data.p95 / next.data.median < best.data.p95 / best.data.median) best = next;
	}
	return best;
}

/**
 * The README columns in first-seen order across cases, each labelled with its title or name and
 * the version installed for `directory` (or the one a native library reports).
 */
export async function columnsOf(listing: Listing, directory: string): Promise<Column[]> {
	let columns: Column[] = [];
	for (let library of listing.cases.flatMap((benchCase) => benchCase.libraries)) {
		if (columns.some((column) => column.name === library.name)) continue;
		let version = library.package
			? await installedVersion(library.package, directory)
			: library.version;
		let title = library.title ?? (version ? `${library.name} {version}` : library.name);
		columns.push({ name: library.name, label: title.replace("{version}", version ?? "").trim() });
	}
	return columns;
}

/**
 * `listing` narrowed to the cases and libraries `filter` keeps, each library carrying its index
 * in the full listing, which is how the child process names it; fails naming a filter entry that
 * matches nothing, so a typo never prints an empty table.
 */
export function selectListing(
	listing: Listing,
	filter: Filter,
): Result<SelectedCase[], FilterError> {
	let unmatchedCase = filter.cases.find(
		(wanted) =>
			!listing.cases.some((benchCase) =>
				benchCase.name.toLowerCase().includes(wanted.toLowerCase()),
			),
	);
	if (unmatchedCase !== undefined) {
		return failure(new FilterError(`No case name contains "${unmatchedCase}".`));
	}
	let names = listing.cases.flatMap((benchCase) => benchCase.libraries.map(({ name }) => name));
	let unmatchedLibrary = filter.libraries.find((wanted) => !names.includes(wanted));
	if (unmatchedLibrary !== undefined) {
		return failure(
			new FilterError(
				`No library is named "${unmatchedLibrary}"; the suite has ${[...new Set(names)].join(", ")}.`,
			),
		);
	}
	let caseKept = (name: string) =>
		filter.cases.length === 0 ||
		filter.cases.some((wanted) => name.toLowerCase().includes(wanted.toLowerCase()));
	let libraryKept = (name: string) =>
		filter.libraries.length === 0 || filter.libraries.includes(name);
	return success(
		listing.cases.flatMap((benchCase, index) => {
			if (!caseKept(benchCase.name)) return [];
			let libraries = benchCase.libraries.flatMap((library, libraryIndex) =>
				libraryKept(library.name) ? [libraryIndex] : [],
			);
			return libraries.length > 0 ? [{ index, benchCase, libraries }] : [];
		}),
	);
}

/** Times every selected library on every selected case under each runtime, a native one once. */
function measureAll(
	selected: SelectedCase[],
	bundles: Map<RuntimeName, string>,
	options: { runtimes: readonly RuntimeName[]; retries: number; progress: (text: string) => void },
): Result<{ results: Map<string, Measurement>; noisy: string[] }, Error> {
	let { runtimes, retries, progress } = options;
	let [first] = runtimes;
	let results = new Map<string, Measurement>();
	let unsteady: string[] = [];
	for (let runtime of runtimes) {
		let file = bundles.get(runtime) ?? "";
		for (let { index: caseIndex, benchCase, libraries } of selected) {
			for (let libraryIndex of libraries) {
				let library = benchCase.libraries[libraryIndex];
				if (!library || (library.native && runtime !== first)) continue;
				progress(`${runtime}: ${benchCase.name} / ${library.name}… `);
				let measured = measure(runtime, file, [caseIndex, libraryIndex], retries);
				if (isFailure(measured)) return measured;
				results.set(resultKey(runtime, benchCase.name, library.name), measured.data);
				progress(
					measured.data.samples > 0
						? `${measured.data.median.toFixed(2)} ms (p95 ${measured.data.p95.toFixed(2)})\n`
						: `${measured.data.verdict ?? "unavailable"}\n`,
				);
				if (noisy(measured.data)) unsteady.push(`${runtime} ${benchCase.name} / ${library.name}`);
			}
		}
	}
	return success({ results, noisy: unsteady });
}

/**
 * The cases that measured at least one library somewhere, so a case whose input is missing on
 * this machine leaves no empty row.
 */
function measuredCases(
	listing: Listing,
	columns: Column[],
	runtimes: readonly RuntimeName[],
	results: Map<string, Measurement>,
): string[] {
	return listing.cases
		.map((benchCase) => benchCase.name)
		.filter((name) =>
			runtimes.some((runtime) =>
				columns.some((column) => {
					let measured = results.get(resultKey(runtime, name, column.name));
					return measured !== undefined && !measured.unavailable;
				}),
			),
		);
}

/**
 * Benchmarks the suite in `<directory>/bench/cases.ts` under each runtime. Bundles live in the
 * package's `node_modules/.cache/sdxc-bench` for the run and are removed after it.
 *
 * @param directory - The package directory holding `bench/cases.ts`.
 * @returns The report to render, or the bundle or child failure that stopped the run.
 * @example let compared = await compare("packages/qr", { runtimes: ["bun", "node"] });
 */
export async function compare(
	directory: string,
	options: CompareOptions,
): Promise<Result<Comparison, Error>> {
	if (options.runtimes.length === 0) return failure(new Error("Name at least one runtime."));
	let root = resolve(directory);
	let progress = options.progress ?? (() => {});
	let outdir = join(root, "node_modules", ".cache", "sdxc-bench");
	await mkdir(outdir, { recursive: true });
	try {
		let bundles = await bundle(root, options.runtimes, outdir);
		if (isFailure(bundles)) return bundles;
		let [first = "bun"] = options.runtimes;
		let listing = child<Listing>(first, bundles.data.get(first) ?? "", ["list"]);
		if (isFailure(listing)) return listing;
		let filter = options.filter ?? { cases: [], libraries: [] };
		let selected = selectListing(listing.data, filter);
		if (isFailure(selected)) return selected;
		let columns = (await columnsOf(listing.data, root)).filter(
			(column) => filter.libraries.length === 0 || filter.libraries.includes(column.name),
		);
		let measured = measureAll(selected.data, bundles.data, {
			runtimes: options.runtimes,
			retries: options.retries ?? RETRIES,
			progress,
		});
		if (isFailure(measured)) return measured;
		return success({
			report: {
				layout: listing.data.layout,
				rowHeader: listing.data.rowHeader ?? "Case",
				blocking: listing.data.blocking,
				cases: measuredCases(listing.data, columns, options.runtimes, measured.data.results),
				columns,
				runtimes: options.runtimes.map<Runtime>((id) => ({ id, label: runtimeLabel(id) })),
				results: measured.data.results,
				machine: machine(),
				date: new Date().toISOString().slice(0, 10),
			},
			noisy: measured.data.noisy,
		});
	} finally {
		await rm(outdir, { recursive: true, force: true });
	}
}

/**
 * Formats `file` with the nearest installed `vp` (Vite+), from the folder that installs it, so a
 * rewritten table is padded as the repository's formatter keeps it; answers `false` when no `vp`
 * is installed above `file`, leaving the file as written.
 */
export function formatWithVitePlus(file: string): Result<boolean, Error> {
	for (let at = dirname(file); ; at = dirname(at)) {
		let binary = join(at, "node_modules", ".bin", "vp");
		if (existsSync(binary)) {
			let formatted = wrap(() =>
				execFileSync(binary, ["fmt", file], { cwd: at, stdio: "inherit" }),
			);
			return isFailure(formatted) ? formatted : success(true);
		}
		if (dirname(at) === at) return success(false);
	}
}
