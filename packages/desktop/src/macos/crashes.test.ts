/**
 * Tests for the `crashes` wrapper: reading and clearing saved reports, and that a crash
 * reaches `on("crash", …)` with its kind.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { sendEvent, stubNative } from "../test.js";

import { clear, reports } from "./crashes.js";
import { on } from "./events.js";

/** The stubs each test installs, removed after it. */
const STUBS: NativeStub[] = [];

afterEach(() => {
	for (let stub of STUBS.splice(0)) stub.restore();
});

/** A report as Swift answers it for a signal crash. */
const REPORT = {
	id: "1765000000-ab12cd34",
	reason: "Signal SIGSEGV (11)",
	stack: ["0 Notes 0x0000000100001000 main + 12"],
	time: "2026-12-06T10:00:00Z",
	version: "1.2.0",
	signal: 11,
};

describe("crashes", () => {
	test("reports answers the saved reports", async () => {
		STUBS.push(stubNative({ "crashes.reports": { value: [REPORT] } }));
		let result = await reports();

		expect(isSuccess(result) && result.data).toEqual([REPORT]);
	});

	test("clear sends the ids, or nothing to clear every report", async () => {
		let native = stubNative({ "crashes.clear": {} });
		STUBS.push(native);
		await clear([REPORT.id]);
		await clear();

		expect(native.calls.map((message) => message.args)).toEqual([{ ids: [REPORT.id] }, {}]);
	});

	test("a crash reaches the crash listeners", async () => {
		let seen: unknown[] = [];
		let stop = on("crash", (detail) => seen.push(detail.kind));
		sendEvent("crash", { kind: "native", message: REPORT.reason, report: REPORT });
		sendEvent("crash", {
			kind: "script",
			process: "page",
			window: "w1",
			message: "x is undefined",
		});
		await Promise.resolve();
		stop();

		expect(seen).toEqual(["native", "script"]);
	});
});
