/**
 * The expectations WebP jobs on a thread meet on every runtime with threads, registered over
 * one set of observations from `threaded.cases.ts`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { beforeAll, describe, expect, test } from "vitest";

import type { Observations } from "./threaded.cases.js";

/**
 * Registers one test per behaviour under `title`, observing once before them.
 *
 * @param observeAll - Runs the scenarios on the runtime under test
 */
export function describeThreadedWebP(title: string, observeAll: () => Promise<Observations>): void {
	describe(title, () => {
		let seen: Observations;

		beforeAll(async () => {
			seen = await observeAll();
		}, 60_000);

		test("every kind of file encodes to the same bytes and decodes to the same pixels", () => {
			expect(seen.encodes).toHaveLength(5);
			for (let { options, same, length } of seen.encodes) {
				expect({ options, same, written: length > 0 }).toEqual({
					options,
					same: true,
					written: true,
				});
			}
			for (let { options, same } of seen.decodes)
				expect({ options, same }).toEqual({ options, same: true });
		});

		test("a streamed file decodes to the same pixels with progress along the way", () => {
			expect(seen.streamed.same).toBe(true);
			expect(seen.streamed.bands).toBeGreaterThan(0);
		});

		test("a decode piped into an encode writes the same bytes", () => {
			expect(seen.transcoded.same).toBe(true);
		});

		test("an abort mid-decode ends it at once, and the next decode works", () => {
			expect(seen.aborted.code).toBe("aborted");
			expect(seen.aborted.ms).toBeLessThan(500);
			expect(seen.aborted.next).toBe(true);
		});

		test("concurrent decodes all match", () => {
			expect(seen.concurrent).toEqual({ jobs: 16, same: 16 });
		});
	});
}
