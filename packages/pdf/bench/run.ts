/**
 * `bun packages/pdf/bench/run.ts`: bundles the cases for Bun and Node, measures every library
 * on every case in a fresh process, and rewrites the README table between its bench markers
 * with each call's median time and its longest event-loop block, the two numbers a server cares about.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { cpus } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

import type { BunPlugin } from "bun";

import type { Measurement } from "./child.js";

/** The package folder, resolved from this file so the script runs from any directory. */
const PACKAGE = join(import.meta.dirname, "..");

/** Where bundles go: inside the package's own node_modules, so competitors resolve from there. */
const OUTDIR = join(PACKAGE, "node_modules", ".cache", "pdf-bench");

/** Packages left out of the bundle and loaded from node_modules as a consumer would. */
const EXTERNAL = ["pdfkit", "pdf-lib", "@pdf-lib/fontkit", "@react-pdf/renderer", "react"];

/**
 * Rewrites `import.meta.url` in the bench files to each file's own URL, so fixtures read
 * relative to `bench/` resolve after the bundle moves.
 */
const SOURCE_URL: BunPlugin = {
	name: "pdf-bench-source-url",
	setup(build) {
		build.onLoad({ filter: /\/packages\/pdf\/bench\/[^/]+\.ts$/ }, ({ path }) => ({
			contents: readFileSync(path, "utf8").replaceAll(
				"import.meta.url",
				JSON.stringify(pathToFileURL(path).href),
			),
			loader: "ts",
		}));
	},
};

/** The case and library names, read from the bundled suite. */
interface Listing {
	cases: Array<{ name: string; libraries: Array<{ name: string; package?: string }> }>;
}

/** Bundles a child entry for `runtime` and returns its path. */
async function bundle(runtime: "bun" | "node", entry: string): Promise<string> {
	let built = await Bun.build({
		entrypoints: [entry],
		outdir: join(OUTDIR, runtime),
		target: runtime,
		external: EXTERNAL,
		plugins: [SOURCE_URL],
	});
	let output = built.outputs[0];
	if (!built.success || !output)
		throw new AggregateError(built.logs, `Could not bundle for ${runtime}`);
	return output.path;
}

/** Runs a bundle and parses the last line it prints. */
function child<T>(runtime: string, file: string, args: string[]): T {
	let output = execFileSync(runtime === "bun" ? process.execPath : "node", [file, ...args], {
		encoding: "utf8",
		maxBuffer: 16 * 1024 * 1024,
		stdio: ["ignore", "pipe", "inherit"],
	});
	return JSON.parse(output.trim().split("\n").at(-1) ?? "null") as T;
}

/** The installed version of a package, read from this package's node_modules. */
function version(name: string): string {
	let manifest = join(PACKAGE, "node_modules", name, "package.json");
	return (JSON.parse(readFileSync(manifest, "utf8")) as { version: string }).version;
}

/** A number of milliseconds as the table prints it. */
function ms(value: number): string {
	return value >= 100 ? value.toFixed(0) : value.toFixed(1);
}

/** One runtime's table: a row per case, a cell per library with time and longest block. */
function table(
	label: string,
	listing: Listing,
	results: Map<string, Measurement>,
	runtime: string,
): string {
	let libraries = listing.cases[0]?.libraries ?? [];
	let header = `| ${label} | ${libraries
		.map((library) =>
			library.package ? `${library.name} ${version(library.package)}` : library.name,
		)
		.join(" | ")} |`;
	let rows = listing.cases.map((benchCase) => {
		let cells = libraries.map((library) =>
			results.get(`${runtime}\u0000${benchCase.name}\u0000${library.name}`),
		);
		let times = cells.flatMap((cell) => (cell && cell.samples > 0 ? [cell.median] : []));
		let blocks = cells.flatMap((cell) => (cell && cell.samples > 0 ? [cell.block] : []));
		let text = cells.map((cell) => {
			if (!cell || cell.samples === 0) return cell?.verdict ?? "n/a";
			let time = cell.median === Math.min(...times) ? `**${ms(cell.median)}**` : ms(cell.median);
			let block = cell.block === Math.min(...blocks) ? `**${ms(cell.block)}**` : ms(cell.block);
			return `${time} / ${block}`;
		});
		return `| ${benchCase.name} | ${text.join(" | ")} |`;
	});
	return [header, `| --- | ${libraries.map(() => "---:").join(" | ")} |`, ...rows].join("\n");
}

/** Measures every case under each runtime and prints or writes the README block. */
async function main(): Promise<void> {
	let { values } = parseArgs({
		options: {
			only: { type: "string" },
			runtime: { type: "string", multiple: true },
			check: { type: "boolean", default: false },
		},
	});
	let runtimes = (values.runtime ?? ["bun", "node"]) as Array<"bun" | "node">;
	mkdirSync(OUTDIR, { recursive: true });
	let entry = join(OUTDIR, "entry.ts");
	writeFileSync(
		entry,
		[
			`import { runChild } from ${JSON.stringify(join(import.meta.dirname, "child.ts"))};`,
			`import { SUITE } from ${JSON.stringify(join(import.meta.dirname, "cases.ts"))};`,
			"if (process.argv[2] === 'list') {",
			"  console.log(JSON.stringify({ cases: SUITE.cases.map((c) => ({ name: c.name, libraries: c.libraries })) }));",
			"  process.exit(0);",
			"}",
			"await runChild(SUITE, process.argv.slice(2));",
		].join("\n"),
	);
	let bundles = new Map<string, string>();
	for (let runtime of runtimes) bundles.set(runtime, await bundle(runtime, entry));
	let first = runtimes[0] ?? "bun";
	let listing = child<Listing>(first, bundles.get(first) ?? "", ["list"]);
	let results = new Map<string, Measurement>();
	for (let runtime of runtimes) {
		for (let [caseIndex, benchCase] of listing.cases.entries()) {
			if (values.only && !benchCase.name.includes(values.only)) continue;
			for (let [libraryIndex, library] of benchCase.libraries.entries()) {
				process.stderr.write(`${runtime}: ${benchCase.name} / ${library.name}… `);
				let measured = child<Measurement>(runtime, bundles.get(runtime) ?? "", [
					String(caseIndex),
					String(libraryIndex),
				]);
				results.set(`${runtime}\u0000${benchCase.name}\u0000${library.name}`, measured);
				process.stderr.write(
					measured.samples > 0
						? `${ms(measured.median)} ms, block ${ms(measured.block)} (max ${ms(measured.blockMax)}), ${measured.size} B\n`
						: `${measured.verdict}\n`,
				);
			}
		}
	}
	let labels = {
		bun: `Bun ${Bun.version}`,
		node: `Node ${execFileSync("node", ["--version"], { encoding: "utf8" }).trim()}`,
	};
	let block = [
		"<!-- bench:start -->",
		"",
		`Median milliseconds per document / longest event-loop block during it, measured by a 1 ms interval, on ${cpus()[0]?.model.trim() ?? "an unknown CPU"} (${cpus().length} cores), ${new Date().toISOString().slice(0, 10)}. Bold is the best in its row; "unsupported" means the library cannot draw that image. Run \`bun packages/pdf/bench/run.ts\` to refresh.`,
		"",
		...runtimes.flatMap((runtime) => [table(labels[runtime], listing, results, runtime), ""]),
		"<!-- bench:end -->",
	].join("\n");
	if (values.check || values.only) {
		process.stdout.write(`${block}\n`);
		return;
	}
	let readme = join(PACKAGE, "README.md");
	let text = readFileSync(readme, "utf8");
	let replaced = text.replace(/<!-- bench:start -->[\s\S]*<!-- bench:end -->/, block);
	if (replaced === text && !text.includes("<!-- bench:start -->")) {
		process.stderr.write("packages/pdf/README.md has no bench markers.\n");
		process.exitCode = 1;
		return;
	}
	writeFileSync(readme, replaced);
}

if (import.meta.main) await main();
