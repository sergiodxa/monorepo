/**
 * The expectations image operations on a thread meet on every runtime with threads, registered
 * over one set of observations from `operation.cases.ts`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { beforeAll, describe, expect, test } from "vitest";

import type { Observations } from "./operation.cases.js";

/**
 * Registers one test per behaviour under `title`, observing once before them.
 *
 * @param observeAll - Runs the scenarios on the runtime under test
 */
export function describeOperations(title: string, observeAll: () => Promise<Observations>): void {
	describe(title, () => {
		let seen: Observations;

		beforeAll(async () => {
			seen = await observeAll();
		}, 60_000);

		test("resize, blur, sharpen and quantize give inline's header and pixels", () => {
			expect(seen.operations).toHaveLength(8);
			for (let { name, source, same, info } of seen.operations) {
				expect({ name, source, same, info }).toEqual({ name, source, same: true, info: true });
			}
		});

		test("a source that fails mid-decode fails the operation as inline", () => {
			expect(seen.failed).toEqual({ code: "corrupt", same: true });
		});

		test("an abort mid-operation ends it at once", () => {
			expect(seen.aborted.code).toBe("aborted");
			expect(seen.aborted.ms).toBeLessThan(500);
		});

		test("concurrent operations all match", () => {
			expect(seen.concurrent).toEqual({ jobs: 12, same: 12 });
		});
	});
}
