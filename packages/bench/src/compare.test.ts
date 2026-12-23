/**
 * Tests for `sdxc-bench compare`: under Node it answers a usage error through `invoke()`; under
 * Bun, spawned as the published bin would be, it bundles a fixture suite, times it in child
 * processes and writes the README block.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { spawnSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { invoke } from "@sdxc/cli/test";
import { describe, expect, test } from "vitest";

import type { Listing } from "./child.js";

import { cli } from "./cli.js";
import { columnsOf, selectListing } from "./compare.js";
import { END_MARKER, START_MARKER } from "./table.js";

/** The bin's source entry, run with Bun the way `bunx --bun sdxc-bench` runs it. */
const CLI_ENTRY = join(import.meta.dirname, "cli.ts");

/**
 * A suite whose first library adds two numbers and whose second throws, titled from
 * `import.meta.url` and `NODE_ENV` (as bundled, and as the process sees it) so the table shows
 * whether the bundle kept the source file's URL and both ran in production mode.
 */
const FIXTURE_CASES = `
export const SUITE = {
	layout: "tables",
	cases: [
		{
			name: "add",
			libraries: [
				{ name: "ours", title: import.meta.url.endsWith("/bench/cases.ts") ? "source url" : "moved" },
				{ name: "theirs", title: process.env.NODE_ENV + " bundle, " + Reflect.get(process.env, "NODE_ENV") + " process" },
			],
			async prepare() {
				return [
					{ library: "ours", run: () => 1 + 1 },
					{ library: "theirs", run: () => { throw new Error("unsupported"); } },
				];
			},
		},
	],
};
`;

/** A package directory holding the fixture suite and a README with `readme` as its text. */
async function fixturePackage(readme: string): Promise<string> {
	let directory = await mkdtemp(join(tmpdir(), "sdxc-bench-compare-"));
	await mkdir(join(directory, "bench"));
	await writeFile(join(directory, "bench/cases.ts"), FIXTURE_CASES);
	await writeFile(join(directory, "README.md"), readme);
	return directory;
}

/** Runs `sdxc-bench` under Bun with `args`, answering its exit code and output. */
function runUnderBun(args: string[]) {
	let run = spawnSync("bun", [CLI_ENTRY, ...args], { encoding: "utf8" });
	return { code: run.status, stdout: run.stdout, stderr: run.stderr };
}

describe("compare", () => {
	test("is a usage error outside Bun", async () => {
		let run = await invoke(cli, ["compare", "."]);
		expect(run.code).toBe(2);
		expect(run.stderr).toContain("runs under Bun only");
		expect(run.stderr).toContain("bunx --bun sdxc-bench compare");
	});

	test("is a usage error without bench/cases.ts", async () => {
		let directory = await mkdtemp(join(tmpdir(), "sdxc-bench-compare-"));
		let run = runUnderBun(["compare", directory, "--check"]);
		expect(run.code).toBe(2);
		expect(run.stderr).toContain("bench/cases.ts does not exist");
	});

	test("exits 1 before measuring when the README has no markers", async () => {
		let directory = await fixturePackage("# fixture\n");
		let run = runUnderBun(["compare", directory, "--runtime", "bun"]);
		expect(run.code).toBe(1);
		expect(run.stderr).toContain("has no <!-- bench:start -->");
	});

	test("rejects an unknown runtime", async () => {
		let directory = await fixturePackage("# fixture\n");
		let run = runUnderBun(["compare", directory, "--runtime", "deno"]);
		expect(run.code).toBe(2);
		expect(run.stderr).toContain("Unknown --runtime deno");
	});

	test("times the suite bundled under Bun and Node and writes the block between the markers", async () => {
		let directory = await fixturePackage(
			`# fixture\n\n${START_MARKER}\nold\n${END_MARKER}\n\nAfter.\n`,
		);
		let run = runUnderBun(["compare", directory, "--json"]);
		expect(run.code).toBe(0);
		let body = JSON.parse(run.stdout) as {
			ok: boolean;
			written: boolean;
			block: string;
			report: {
				results: Array<{ runtime: string; library: string; samples: number; verdict?: string }>;
			};
		};
		expect(body.written).toBe(true);
		expect(body.block).toContain("| Bun ");
		expect(body.block).toContain("| Node ");
		expect(body.block).toContain("| source url |");
		expect(body.block.match(/production bundle, production process/g)).toHaveLength(2);
		expect(body.block).toMatch(/\| add \| [\d.]+ \([\d.]+\) \|/);
		expect(body.report.results).toEqual([
			expect.objectContaining({ runtime: "bun", library: "ours" }),
			expect.objectContaining({ runtime: "bun", library: "theirs", samples: 0, verdict: "fails" }),
			expect.objectContaining({ runtime: "node", library: "ours" }),
			expect.objectContaining({ runtime: "node", library: "theirs", samples: 0, verdict: "fails" }),
		]);
		let readme = await readFile(join(directory, "README.md"), "utf8");
		expect(readme).toBe(`# fixture\n\n${body.block}\n\nAfter.\n`);
	}, 60_000);

	test("refuses --case or --library without --check, before measuring", async () => {
		for (let filter of [
			["--case", "add"],
			["--library", "ours"],
		]) {
			let run = await invoke(cli, ["compare", ".", ...filter]);
			expect(run.code).toBe(2);
			expect(run.stderr).toContain("add --check");
		}
	});

	test("prints only the cases and libraries the filters keep", async () => {
		let readme = `# fixture\n\n${START_MARKER}\nold\n${END_MARKER}\n`;
		let directory = await fixturePackage(readme);
		let run = runUnderBun([
			"compare",
			directory,
			"--runtime",
			"bun",
			"--check",
			"--json",
			"--case",
			"ADD",
			"--library",
			"ours",
		]);
		expect(run.code).toBe(0);
		let body = JSON.parse(run.stdout) as {
			written: boolean;
			block: string;
			report: { results: Array<{ library: string }> };
		};
		expect(body.written).toBe(false);
		expect(body.report.results).toEqual([expect.objectContaining({ library: "ours" })]);
		expect(body.block).not.toContain("theirs");
		expect(await readFile(join(directory, "README.md"), "utf8")).toBe(readme);
	}, 60_000);

	test("is a usage error when a filter matches nothing", async () => {
		let directory = await fixturePackage("# fixture\n");
		let run = runUnderBun(["compare", directory, "--runtime", "bun", "--check", "--case", "nope"]);
		expect(run.code).toBe(2);
		expect(run.stderr).toContain('No case name contains "nope"');
	}, 60_000);
});

describe("selectListing", () => {
	let listing: Listing = {
		layout: "tables",
		cases: [
			{ name: "parse small", libraries: [{ name: "ours" }, { name: "theirs" }] },
			{ name: "parse large", libraries: [{ name: "theirs" }, { name: "ours" }] },
			{ name: "stringify", libraries: [{ name: "ours" }] },
		],
	};

	test("keeps every case and library without filters", () => {
		let selected = selectListing(listing, { cases: [], libraries: [] });
		expect(selected).toMatchObject({
			data: [
				{ index: 0, libraries: [0, 1] },
				{ index: 1, libraries: [0, 1] },
				{ index: 2, libraries: [0] },
			],
		});
	});

	test("matches cases by substring and libraries by exact name, keeping full-listing indexes", () => {
		let selected = selectListing(listing, { cases: ["Parse"], libraries: ["ours"] });
		expect(selected).toMatchObject({
			data: [
				{ index: 0, libraries: [0] },
				{ index: 1, libraries: [1] },
			],
		});
	});

	test("fails on a library name that is only a substring", () => {
		let selected = selectListing(listing, { cases: [], libraries: ["our"] });
		expect(selected).toMatchObject({ error: { name: "FilterError" } });
	});
});

describe("columnsOf", () => {
	test("labels a column with its installed version, or its title with the version in place", async () => {
		let listing: Listing = {
			layout: "tables",
			cases: [
				{
					name: "one",
					libraries: [
						{ name: "@sdxc/x" },
						{ name: "vitest", package: "vitest" },
						{ name: "native", title: "native {version} (C)", version: "2.0" },
					],
				},
				{ name: "two", libraries: [{ name: "@sdxc/x" }] },
			],
		};
		let columns = await columnsOf(listing, import.meta.dirname);
		expect(columns.map((column) => column.name)).toEqual(["@sdxc/x", "vitest", "native"]);
		expect(columns[0]?.label).toBe("@sdxc/x");
		expect(columns[1]?.label).toMatch(/^vitest \d+\.\d+\.\d+/);
		expect(columns[2]?.label).toBe("native 2.0 (C)");
	});
});
