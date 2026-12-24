/**
 * Every command the app's command line answers, declared in one contract: the words typed to
 * reach it, its arguments and its flags. Each handler lives in its own file beside this one,
 * and a folder of handlers is a `commands({ … })` group here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { argument, command, commands, flag } from "@sdxc/cli";
import { checkCommand } from "@sdxc/wiki/commands";
import * as s from "remix/data-schema";

import { BENCH_WORKLOADS, isBenchWorkload } from "~/app/services/experiments/benchmark";
import { EXPERIMENT_EXAMPLES } from "~/app/services/experiments/examples";
import { LAYOUTS } from "~/app/services/simulation/layouts";

/** The app's commands; `sdxc make command <name>` declares one here and maps its handler. */
/** The scenario a run founds, by id or by a pack file holding it; a developed one skips the layout. */
const SCENARIO_FLAG = flag.string("scenario", {
	description:
		"The scenario to found: an id in the loaded content, or a pack file holding one scenario (default argentina)",
});

/** Pack files loaded beside the core pack, so a run plays by their content. */
const CONTENT_FLAG = flag
	.string("content", {
		description: "A content pack file to load beside the core pack; repeatable",
	})
	.multiple();

export default commands({
	about: command({
		description: "Print the app's name, its @sdxc/cli and remix versions, and the runtime",
		flags: { json: flag.boolean("json", { description: "Print it as JSON" }) },
	}),
	deploy: command({
		description: "Upload the build in .cloudflare/output to Cloudflare with cf deploy",
		flags: {
			dryRun: flag.boolean("dry-run", {
				description: "Run cf's checks on the build and upload nothing",
			}),
		},
		examples: ["deploy", "deploy --dry-run"],
	}),
	typegen: command({
		description: "Write the Worker's env types from cloudflare.config.ts",
	}),
	simulate: command({
		description:
			"Found a world, lay out a city and run it headless, printing a yearly table of its figures",
		flags: {
			seed: flag.string("seed", { description: "The world's seed", default: "civitas" }),
			years: flag.number("years", {
				description: "Simulated years to run",
				default: 20,
				schema: s
					.number()
					.refine(
						(years) => Number.isInteger(years) && years >= 1 && years <= 500,
						"A whole number of years from 1 to 500",
					),
			}),
			layout: flag.string("layout", {
				description: "The city to lay out before the run",
				default: "starter",
				schema: s.enum_(LAYOUTS),
			}),
			scenario: SCENARIO_FLAG,
			content: CONTENT_FLAG,
			json: flag.boolean("json", { description: "Print the yearly figures as JSON" }),
		},
		examples: [
			"simulate",
			"simulate --seed river-town --years 50",
			"simulate --scenario ./town.json --content ./parks.json",
			"simulate --json",
		],
	}),
	bench: command({
		description:
			"Time the engine headless on fixed, seeded workloads: days per second, ms per tick, time per system, heap, save size and the change stream",
		flags: {
			only: flag.string("only", {
				description: `Run only these workloads, comma-separated: ${BENCH_WORKLOADS.join(", ")}`,
				schema: s
					.string()
					.refine(
						(names) => names.split(",").every((name) => isBenchWorkload(name.trim())),
						`Workload names from ${BENCH_WORKLOADS.join(", ")}`,
					),
			}),
			quick: flag.boolean("quick", {
				description: "Run each workload for a few simulated days, to check the harness",
			}),
			scenario: SCENARIO_FLAG,
			content: CONTENT_FLAG,
			json: flag.boolean("json", { description: "Print the results as JSON" }),
		},
		examples: ["bench", "bench --only city-20y", "bench --scenario ./town.json", "bench --json"],
	}),
	experiment: command({
		description:
			"Run an experiment's variants from one cloned start and compare their metrics; the figures are model output, not a forecast",
		arguments: {
			definition: argument(s.string(), {
				description: `An example (${EXPERIMENT_EXAMPLES.join(", ")}) or the path to a .ts or .json definition`,
			}),
		},
		flags: {
			replicates: flag.number("replicates", {
				description: "Seeds to run every variant with, to separate seed noise from the effect",
				default: 1,
				schema: s
					.number()
					.refine(
						(count) => Number.isInteger(count) && count >= 1 && count <= 100,
						"A whole number of seeds from 1 to 100",
					),
			}),
			seed: flag.string("seed", { description: "Replace the definition's base seed" }),
			scenario: flag.string("scenario", {
				description:
					"Replace the definition's scenario: an id in the loaded content, or a pack file holding one scenario",
			}),
			content: flag
				.string("content", {
					description: "A content pack file to load after the definition's own packs; repeatable",
				})
				.multiple(),
			json: flag.boolean("json", { description: "Print every sample and comparison as JSON" }),
			csv: flag.boolean("csv", {
				description: "Print every sample as CSV rows: seed, variant, minute, metric, value",
			}),
		},
		examples: [
			"experiment income-tax",
			"experiment solar-vs-diesel --replicates 5",
			"experiment ./my-experiment.json --csv",
		],
	}),
	invariants: command({
		description:
			"Hunt for broken engine invariants: seeded runs of random commands, every invariant checked after every step, each run replayed from founding and from a mid-run save",
		flags: {
			seeds: flag.number("seeds", {
				description: "How many seeded runs to make",
				default: 8,
				schema: s
					.number()
					.refine(
						(count) => Number.isInteger(count) && count >= 1 && count <= 1_000,
						"A whole number of runs from 1 to 1000",
					),
			}),
			months: flag.number("months", {
				description: "Simulated months each run lasts",
				default: 60,
				schema: s
					.number()
					.refine(
						(months) => Number.isInteger(months) && months >= 1 && months <= 1_200,
						"A whole number of months from 1 to 1200",
					),
			}),
			prefix: flag.string("prefix", {
				description: "The seeds' common prefix; run n uses <prefix>-<n>",
				default: "long",
			}),
			json: flag.boolean("json", { description: "Print every run's report as JSON" }),
		},
		examples: [
			"invariants",
			"invariants --seeds 50 --months 120",
			"invariants --prefix nightly --json",
		],
	}),
	engine: commands({
		status: command({
			description:
				"Compare the working tree's engine with the newest archived one: whether its results, protocol or features changed",
			flags: {
				json: flag.boolean("json", { description: "Print the identity and comparison as JSON" }),
			},
			examples: ["engine status", "engine status --json"],
		}),
		freeze: command({
			description:
				"Archive the working tree's engine as a new version: one immutable worker bundle under public/engines/, listed in config/engines.json",
			flags: {
				root: flag.string("root", {
					description: "The directory holding config/engines.json and public/",
					default: ".",
				}),
			},
			examples: ["engine freeze"],
		}),
	}),
	scenario: commands({
		validate: command({
			description:
				"Check a scenario file: the pack schema, a test founding of its opening, population and balances, and every engine invariant on the result",
			arguments: {
				file: argument(s.string(), {
					description: "A pack file holding exactly one scenario",
				}),
			},
			flags: {
				content: CONTENT_FLAG,
				seed: flag.string("seed", { description: "The test founding's seed", default: "civitas" }),
				json: flag.boolean("json", { description: "Print the founded city's summary as JSON" }),
			},
			examples: ["scenario validate ./town.json", "scenario validate ./town.json --json"],
		}),
		capture: command({
			description:
				"Turn a save into a scenario file that starts from it, printed as a pack on stdout; the save must pass every engine invariant",
			flags: {
				from: flag.string("from", { description: "The save file to capture", required: true }),
				pack: flag.string("pack", {
					description: "The captured pack's id",
					default: "captured",
					schema: s
						.string()
						.refine(
							(id) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(id),
							"Lowercase letters, digits and dashes",
						),
				}),
				name: flag.string("name", { description: "The scenario's name", default: "Captured city" }),
			},
			examples: ["scenario capture --from ./save.json > town.json"],
		}),
	}),
	wiki: commands({ check: checkCommand }),
	saves: commands({
		write: command({
			description:
				"Write a small game saved by this version's code, which every later version must load and run past a year",
			flags: {
				out: flag.string("out", {
					description: "The folder to write v<version>.json.gz into (default app/test/saves)",
				}),
			},
			examples: ["saves write"],
		}),
	}),
});
