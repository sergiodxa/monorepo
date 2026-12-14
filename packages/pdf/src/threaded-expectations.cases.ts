/**
 * The expectations documents with their image work on a thread meet on every runtime, registered
 * over one set of observations from `threaded.cases.ts`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { beforeAll, describe, expect, test } from "vitest";

import type { Observations } from "./threaded.cases.js";

/**
 * Registers one test per behaviour under `title`, observing once before them.
 *
 * @param observeAll - Runs the scenarios on the runtime under test.
 * @param threaded - Whether the runtime has threads, so an abort and a closed pool can land
 *   mid-job; inline, both settle before the signal or the pool can act.
 */
export function describeThreadedPDF(
	title: string,
	observeAll: () => Promise<Observations>,
	threaded = true,
): void {
	describe(title, () => {
		let seen: Observations;

		beforeAll(async () => {
			seen = await observeAll();
		}, 120_000);

		test("every image path writes the same bytes on a thread as inline", () => {
			expect(seen.documents).toHaveLength(10);
			for (let { name, same, length } of seen.documents) {
				expect({ name, same, written: length > 0 }).toEqual({ name, same: true, written: true });
			}
		});

		test("maxDpi stores only the pixels the largest box shows at that density", () => {
			expect(seen.capped).toEqual({
				"PNG capped by maxDpi": 200,
				"JPEG capped by maxDpi": 214,
				"decoded pixels capped by maxDpi": 250,
			});
		});

		test("a document of many images writes the same bytes", () => {
			expect(seen.many).toEqual({ images: 24, same: true });
		});

		test.runIf(threaded)("an abort ends the image at once, and the next image reads", () => {
			expect(seen.aborted.code).toBe("aborted");
			expect(seen.aborted.ms).toBeLessThan(500);
			expect(seen.aborted.next).toBe(true);
		});

		test.runIf(threaded)("a pool closed mid-image aborts it, and the pool reopens", () => {
			expect(seen.closed).toEqual({ code: "aborted", next: true });
		});
	});
}
