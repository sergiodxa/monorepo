/**
 * Registers a package's benchmark suite with Vitest, one `describe` per case holding a test that
 * compares its libraries, so iterating under Vitest times the same cases `sdxc-bench compare`
 * publishes. A library whose output fails the suite's check is listed as skipped with the reason.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { describe, test } from "vitest";

import type { Suite } from "./suite.js";

import { verifyTask } from "./suite.js";

/**
 * Prepares every case of `suite` and registers its libraries as benchmarks; a native library,
 * timed outside JavaScript, has no Vitest benchmark. A case runs until its libraries are timed,
 * whatever the project's `testTimeout`.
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
			let timed: { library: string; run: () => unknown }[] = [];
			tasks.forEach(({ library, run }, index) => {
				let check = checks[index];
				if (!run) return;
				if (check && "verdict" in check) test.skip(`${library} (${check.verdict})`, () => {});
				else timed.push({ library, run });
			});
			if (timed.length === 0) return;

			test("compare", { timeout: 0 }, async ({ bench }) => {
				let entries = timed.map(({ library, run }) =>
					bench(library, async () => void (await run())),
				);
				await bench.compare(...entries, { time, warmupTime: 300 });
			});
		});
	}
}
