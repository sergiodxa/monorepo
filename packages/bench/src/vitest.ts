/**
 * Registers a package's benchmark suite with Vitest's `bench`, one `describe` per case and one
 * `bench` per library, so iterating under Vitest times the same cases `sdxc-bench compare`
 * publishes. A library whose output fails the suite's check is listed as skipped with the reason.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { bench, describe } from "vitest";

import type { Suite } from "./suite.js";

import { verifyTask } from "./suite.js";

/**
 * Prepares every case of `suite` and registers its libraries as benchmarks; a native library,
 * timed outside JavaScript, has no Vitest benchmark.
 *
 * @param suite - The package's `SUITE` from `bench/cases.ts`.
 * @param time - Milliseconds each library runs per case.
 * @example await benchSuite(SUITE, 1_500);
 */
export async function benchSuite(suite: Suite, time: number): Promise<void> {
	for (let benchCase of suite.cases) {
		let tasks = await benchCase.prepare();
		if (!tasks) continue;
		let checks = await Promise.all(tasks.map((task) => verifyTask(suite, task, tasks[0])));
		describe(benchCase.name, () => {
			tasks.forEach((task, index) => {
				let check = checks[index];
				let { run } = task;
				if (!run) return;
				if (check && "verdict" in check) bench.skip(`${task.library} (${check.verdict})`, () => {});
				else bench(task.library, async () => void (await run()), { time, warmupTime: 300 });
			});
		});
	}
}
