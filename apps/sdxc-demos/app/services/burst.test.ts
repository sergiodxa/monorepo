/**
 * Tests the burst ladder: a quiet window writes nothing, the first burst lasts twenty
 * minutes, and a continuing burst extends the block.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import {
	BURST_REQUESTS,
	EXTENDED_BLOCK_SECONDS,
	FIRST_BLOCK_SECONDS,
	LONG_BLOCK_SECONDS,
	blockedResponse,
	nextBlock,
} from "./burst";

describe("nextBlock", () => {
	test("writes nothing while traffic stays under the burst line", () => {
		expect(nextBlock(BURST_REQUESTS - 1, null)).toBeNull();
		expect(nextBlock(BURST_REQUESTS - 1, { level: 2 })).toBeNull();
	});

	test("blocks for twenty minutes on the first burst", () => {
		expect(nextBlock(BURST_REQUESTS, null)).toEqual({
			state: { level: 1 },
			ttl: FIRST_BLOCK_SECONDS,
		});
	});

	test("answers 503 only while the flag is set", () => {
		expect(blockedResponse(null)).toBeNull();
		expect(blockedResponse('{"level":1}')?.status).toBe(503);
	});

	test("extends a continuing burst to an hour, then to six", () => {
		expect(nextBlock(BURST_REQUESTS, { level: 1 })).toEqual({
			state: { level: 2 },
			ttl: EXTENDED_BLOCK_SECONDS,
		});
		expect(nextBlock(BURST_REQUESTS, { level: 2 })).toEqual({
			state: { level: 3 },
			ttl: LONG_BLOCK_SECONDS,
		});
	});
});
