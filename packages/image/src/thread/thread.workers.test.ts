/**
 * Codec jobs on workerd, which has no threads: `thread: true` and the default both run the
 * codec inline, in slices, with the same pixels, bytes and failures.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { isFailure, unwrap } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { MODE, ORIGIN, fakeDecode, fakeEncode, fakeFile } from "./cases/fake.cases.js";
import { poolOf } from "./offloader.js";

describe("codec jobs on workerd", () => {
	test("run inline whatever the thread option says", async () => {
		expect(poolOf(true).threaded).toBe(false);
		for (let thread of [undefined, true]) {
			let image = unwrap(await fakeDecode(fakeFile(8, 6), { thread }).image());
			expect(image.origin).toBe(ORIGIN);
			expect(unwrap(await fakeEncode(image, { prefix: 9, thread }).bytes())).toEqual(
				new Uint8Array([9, 8, 6, 11, 48, 85, 122, 159, 196]),
			);
		}
	});

	test("report a codec failure as they do on a thread", async () => {
		let result = await fakeDecode(fakeFile(8, 6, MODE.fail), { thread: true }).image();
		expect(isFailure(result) && [result.error.code, result.error.message]).toEqual([
			"corrupt",
			"Mode three fails",
		]);
	});
});
