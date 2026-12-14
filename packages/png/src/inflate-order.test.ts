/**
 * Tests that a decode's outcome follows from the file alone when the inflater fails after the
 * last row: the rows reaching the decoder before the failure, or the failure dropping them,
 * depends on timing, and both orders end the same way.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */
import { isFailure } from "@sdxc/result";
import { afterEach, describe, expect, test, vi } from "vitest";

import platform from "#platform/zlib";

import type { ZlibStream } from "./platform/types.js";

import { decode } from "./decode.js";

/**
 * A 4 × 2 4-bit palette file whose 14-byte image data inflates to every row and then fails
 * with an invalid distance, the zlib stream having no valid end.
 */
const LATE_FAILURE = Uint8Array.from(
	(
		"89504e470d0a1a0a0000000d49484452000000040000000204030000008d8660" +
		"5000000030504c5445ff000000ff000000ffffffff0000000000000000000000" +
		"000000000000000000000000000000000000000000000000005b7dc6a5000000" +
		"0474524e53ff8000ffa1a194660000000e49444154789c636054663012004e01" +
		"0b0067bd2726950000000049454e44ae426082"
	)
		.replaceAll(" ", "")
		.match(/../g) ?? [],
	(hex) => Number.parseInt(hex, 16),
);

/**
 * An inflater that hands out `rows` and then fails, in that order, which is the order a slow
 * failure takes: the decoder reads every row before it learns the data was invalid.
 */
function rowsThenFailure(rows: Uint8Array): ZlibStream {
	let sent = false;
	return {
		readable: new ReadableStream<Uint8Array>({
			pull(controller) {
				if (sent) return controller.error(new Error("invalid distance too far back"));
				sent = true;
				controller.enqueue(rows);
			},
		}),
		writable: new WritableStream<Uint8Array>(),
	};
}

afterEach(() => {
	vi.restoreAllMocks();
});

describe("an inflater failing after the last row", () => {
	test("fails the decode whether the failure arrives before or after the rows", async () => {
		let first = await decode(LATE_FAILURE, { thread: false }).image();
		expect(isFailure(first) && first.error.code).toBe("corrupt");

		vi.spyOn(platform, "inflate").mockImplementationOnce(() => rowsThenFailure(new Uint8Array(6)));
		let rowsFirst = await decode(LATE_FAILURE, { thread: false }).image();
		expect(isFailure(rowsFirst) && rowsFirst.error.code).toBe("corrupt");
	});
});
