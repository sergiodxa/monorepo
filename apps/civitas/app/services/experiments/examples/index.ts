/**
 * The example experiments shipped with the app, by the name `sdxc run experiment <name>` takes.
 * Each loads only when it runs, so naming them costs the command line nothing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ExperimentDefinition } from "../definition";

/** Every example's name. */
export const EXPERIMENT_EXAMPLES = ["income-tax", "solar-vs-diesel"] as const;

/** One example's name. */
export type ExperimentExample = (typeof EXPERIMENT_EXAMPLES)[number];

/** Whether `name` is an example rather than a path. */
export function isExperimentExample(name: string): name is ExperimentExample {
	return (EXPERIMENT_EXAMPLES as ReadonlyArray<string>).includes(name);
}

/** The example called `name`. */
export async function loadExample(name: ExperimentExample): Promise<ExperimentDefinition> {
	let loaded =
		name === "income-tax" ? await import("./income-tax") : await import("./solar-vs-diesel");
	return loaded.default;
}
