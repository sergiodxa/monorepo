/**
 * The `sdxc-bench` command line as a contract: `weigh` for entry gzipped budgets,
 * `http` for latency against a running URL, and `compare` for a package against its rivals.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "@remix-run/data-schema";
import { argument, command, commands, flag } from "@sdxc/cli";

/** Print the machine-readable report. */
const JSON_OUTPUT = flag.boolean("json", { description: "Print the result as JSON" });

/** Every command `sdxc-bench` takes. */
export const BENCH_COMMANDS = commands({
	description: "@sdxc/bench — bundle weight, HTTP latency budgets and rival comparisons",
	weigh: command({
		description:
			"Bundle an entry for the browser (minified, dependencies inlined) and check its gzipped size against a budget.",
		arguments: {
			entry: argument(s.string(), { description: "Path to the entry module to weigh" }),
		},
		flags: {
			root: flag.string("root", {
				description: "Directory the build runs from (default: cwd)",
			}),
			maxGzipped: flag.string("max-gzipped", {
				description: "Maximum gzipped bytes (required to fail on budget; omit to only print)",
			}),
			maxMinified: flag.string("max-minified", {
				description: "Optional maximum minified bytes",
			}),
			json: JSON_OUTPUT,
		},
		examples: [
			"weigh packages/markdown/src/index.ts --max-gzipped 25600",
			"weigh ./src/index.ts --root . --json",
		],
	}),
	http: command({
		description:
			"Sample latency against a running URL with bounded concurrency; optional percentile budgets accept duration strings or milliseconds.",
		arguments: {
			url: argument(s.string(), { description: "Absolute URL to request" }),
		},
		flags: {
			requests: flag.number("requests", {
				short: "n",
				default: 50,
				description: "How many requests to issue",
			}),
			concurrency: flag.number("concurrency", {
				short: "c",
				default: 5,
				description: "How many requests may be in flight",
			}),
			timeout: flag.string("timeout", {
				default: "5s",
				description: "Per-request timeout (duration string or milliseconds)",
			}),
			method: flag.string("method", {
				default: "GET",
				description: "HTTP method",
			}),
			p50: flag.string("p50", { description: "Fail when p50 exceeds this duration or ms" }),
			p95: flag.string("p95", { description: "Fail when p95 exceeds this duration or ms" }),
			p99: flag.string("p99", { description: "Fail when p99 exceeds this duration or ms" }),
			mean: flag.string("mean", { description: "Fail when mean exceeds this duration or ms" }),
			json: JSON_OUTPUT,
		},
		examples: [
			"http https://example.com/ --requests 20 --p95 200ms",
			"http http://127.0.0.1:8787/ --concurrency 10 --timeout 2s --json",
		],
	}),
	compare: command({
		description:
			"Time a package against its rivals on the cases in bench/cases.ts, bundled per runtime and each library in its own process, and rewrite the table between the README's bench markers. Requires Bun.",
		arguments: {
			directory: argument(s.string(), {
				optional: true,
				description: "The package directory holding bench/cases.ts (default: cwd)",
			}),
		},
		flags: {
			runtime: flag
				.string("runtime", { description: "A runtime to time under, bun or node (default: both)" })
				.multiple(),
			check: flag.boolean("check", {
				description: "Print the generated block and leave the README unchanged",
			}),
			case: flag
				.string("case", {
					description:
						"Only cases whose name contains this text, case ignored; prints only, with --check",
				})
				.multiple(),
			library: flag
				.string("library", {
					description: "Only the library with exactly this name; prints only, with --check",
				})
				.multiple(),
			json: JSON_OUTPUT,
		},
		examples: [
			"compare packages/qr",
			"compare --runtime node --check",
			"compare packages/uuid --check --json",
			"compare packages/csv --check --case parse --library @sdxc/csv --library papaparse",
		],
	}),
});
