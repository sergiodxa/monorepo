/**
 * Tests for the README block `sdxc-bench compare` writes: both layouts, the size table, dashes for
 * disqualified libraries, and replacing only the text between the markers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { describe, expect, test } from "vitest";

import type { Measurement } from "./child.js";
import type { Report } from "./table.js";

import { END_MARKER, START_MARKER, renderReport, replaceBlock, resultKey } from "./table.js";

/** A timed measurement with `median` and `p95`, and a size when given. */
function timed(median: number, p95: number, size?: number): Measurement {
	return { median, p95, samples: 50, size };
}

/** A two-runtime report over one decode and one encode case. */
function report(layout: Report["layout"]): Report {
	let results = new Map<string, Measurement>([
		[resultKey("bun", "decode", "ours"), timed(2.24, 2.5)],
		[resultKey("bun", "decode", "theirs"), { ...timed(0, 0), samples: 0, verdict: "fails" }],
		[resultKey("bun", "decode", "native"), timed(0.84, 0.9)],
		[resultKey("node", "decode", "ours"), timed(3.6, 4.1)],
		[resultKey("node", "decode", "theirs"), timed(12, 13)],
		[resultKey("bun", "encode", "ours"), timed(8.5, 9, 15_200)],
		[resultKey("bun", "encode", "theirs"), timed(20.1, 21, 3_260_000)],
		[resultKey("node", "encode", "ours"), timed(11.6, 12, 15_200)],
		[resultKey("node", "encode", "theirs"), timed(20.3, 22, 3_260_000)],
	]);
	return {
		layout,
		rowHeader: "File",
		cases: ["decode", "encode"],
		columns: [
			{ name: "ours", label: "@sdxc/x" },
			{ name: "theirs", label: "other 1.0.0" },
			{ name: "native", label: "native 2.0 (C)" },
		],
		runtimes: [
			{ id: "bun", label: "Bun 1.4.2" },
			{ id: "node", label: "Node 26.15.0" },
		],
		results,
		machine: "Apple M5 (10 cores), macOS 27.0.1",
		date: "2026-12-13",
	};
}

describe("renderReport", () => {
	test("writes one table per runtime, dropping a column the runtime never ran", () => {
		let block = renderReport(report("tables"));
		expect(block.startsWith(START_MARKER)).toBe(true);
		expect(block.endsWith(END_MARKER)).toBe(true);
		expect(block).toContain("Apple M5 (10 cores), macOS 27.0.1 with Bun 1.4.2 and Node 26.15.0");
		expect(block).toContain(
			"| Bun 1.4.2 | @sdxc/x | other 1.0.0 | native 2.0 (C) |\n| --- | --: | --: | --: |",
		);
		expect(block).toContain("| decode | 2.2 (2.5) | – | 0.84 (0.90) |");
		expect(block).toContain("| Node 26.15.0 | @sdxc/x | other 1.0.0 |\n");
		expect(block).toContain("| decode | 3.6 (4.1) | 12.0 (13.0) |");
	});

	test("writes one table with a runtime column in the rows layout", () => {
		let block = renderReport(report("rows"));
		expect(block).toContain("| File | Runtime | @sdxc/x | other 1.0.0 | native 2.0 (C) |");
		expect(block).toContain("| decode | Bun 1.4.2 | 2.2 (2.5) | – | 0.84 (0.90) |");
		expect(block).toContain("| decode | Node 26.15.0 | 3.6 (4.1) | 12.0 (13.0) |  |");
	});

	test("shows the longest event-loop block in place of the 95th percentile when blocking", () => {
		let blocking = report("tables");
		blocking.blocking = true;
		blocking.results.set(resultKey("bun", "decode", "ours"), { ...timed(2.24, 2.5), block: 0.8 });
		let block = renderReport(blocking);
		expect(block).toContain("longest event-loop block during it");
		expect(block).toContain("| decode | 2.2 / 0.80 | – | 0.84 |");
	});

	test("compares the bytes each encoder wrote", () => {
		expect(renderReport(report("tables"))).toContain(
			"| File size | @sdxc/x | other 1.0.0 |\n| --- | --: | --: |\n| encode | 15 KB | 3.26 MB |",
		);
	});
});

describe("replaceBlock", () => {
	test("replaces the text between the markers and keeps the rest", () => {
		let readme = `# x\n\nBefore.\n\n${START_MARKER}\nold\n${END_MARKER}\n\nAfter.\n`;
		expect(replaceBlock(readme, `${START_MARKER}\nnew\n${END_MARKER}`)).toBe(
			`# x\n\nBefore.\n\n${START_MARKER}\nnew\n${END_MARKER}\n\nAfter.\n`,
		);
	});

	test("returns null when a marker is missing", () => {
		expect(replaceBlock(`# x\n${START_MARKER}\n`, "block")).toBeNull();
	});
});
