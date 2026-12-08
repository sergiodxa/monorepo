/**
 * Tests for the `crashes` wrapper: setting metadata, reading and clearing saved reports, and
 * that each kind of crash reaches `on("crash", …)` with its metadata.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRouter } from "@remix-run/fetch-router";
import { isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { sendEvent, stubNative } from "../test.js";

import type { CrashEvent, CrashReport } from "./crashes.js";

import { clear, reports, setMetadata, trackRoute } from "./crashes.js";
import { on } from "./events.js";

/** The stubs each test installs, removed after it. */
const STUBS: NativeStub[] = [];

afterEach(() => {
	for (let stub of STUBS.splice(0)) stub.restore();
});

/** A report as Swift answers it for a signal crash. */
const REPORT: CrashReport = {
	id: "1765000000-ab12cd34",
	kind: "signal",
	name: "SIGSEGV",
	reason: "Segmentation fault: 11",
	signal: 11,
	time: "2026-12-06T10:00:00Z",
	version: "1.2.0",
	build: "42",
	os: { version: "15.1.0", build: "24B83" },
	device: { model: "Mac14,2", arch: "arm64" },
	metadata: { user: { id: "42" } },
	frames: [
		{
			address: "0x0000000100001010",
			image: "/Applications/Notes.app/Contents/MacOS/Notes",
			symbol: "main + 16",
		},
	],
	images: [
		{
			path: "/Applications/Notes.app/Contents/MacOS/Notes",
			uuid: "6A1B2C3D-4E5F-6071-8293-A4B5C6D7E8F9",
			address: "0x0000000100000000",
			size: 16384,
		},
	],
};

describe("crashes", () => {
	test("setMetadata sends the values, null included to remove a key", async () => {
		let native = stubNative({ "crashes.setMetadata": {} });
		STUBS.push(native);
		await setMetadata({ user: { id: "42" }, screen: null });

		expect(native.calls.map((message) => message.args)).toEqual([
			{ values: { user: { id: "42" }, screen: null } },
		]);
	});

	test("setMetadata answers the host's invalid error past its size", async () => {
		STUBS.push(
			stubNative({
				"crashes.setMetadata": { error: { code: "invalid", message: "too large" } },
			}),
		);
		let result = await setMetadata({ blob: "x".repeat(20_000) });

		expect(!isSuccess(result) && result.error.code).toBe("invalid");
	});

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

	test("each kind of crash reaches the crash listeners", async () => {
		let seen: CrashEvent[] = [];
		let stop = on("crash", (detail) => seen.push(detail));
		let metadata = { screen: "editor" };
		sendEvent("crash", { kind: "report", report: REPORT });
		sendEvent("crash", {
			kind: "process",
			process: "server",
			message: "The server process ended; it was restarted.",
			exitCode: 1,
			metadata,
		});
		sendEvent("crash", {
			kind: "script",
			process: "page",
			window: "w-1",
			message: "x is undefined",
			metadata,
		});
		await Promise.resolve();
		stop();

		expect(seen.map((event) => event.kind)).toEqual(["report", "process", "script"]);
		expect(seen[0]?.kind === "report" && seen[0].report.images[0]?.uuid).toBe(
			REPORT.images[0]?.uuid,
		);
	});
});

describe("trackRoute()", () => {
	test("records the method, path and params before the handler runs", async () => {
		let native = stubNative({ "crashes.setMetadata": {} });
		STUBS.push(native);
		let router = createRouter();
		let calledFirst = false;
		router.get("/notes/:id", {
			middleware: [trackRoute()],
			handler() {
				calledFirst = native.calls.length === 1;
				return new Response("note");
			},
		});
		let response = await router.fetch("http://app.localhost/notes/7?q=secret");

		expect([response.status, calledFirst]).toEqual([200, true]);
		expect(native.calls[0]?.args).toEqual({
			values: { route: { method: "GET", path: "/notes/7", params: { id: "7" } } },
		});
	});

	test("goes under the key it is given, and serves the request outside the app", async () => {
		let native = stubNative({
			"crashes.setMetadata": { error: { code: "unavailable", message: "No host." } },
		});
		STUBS.push(native);
		let router = createRouter({ middleware: [trackRoute({ key: "page" })] });
		router.get("/", () => new Response("home"));
		let response = await router.fetch("http://app.localhost/");

		expect(await response.text()).toBe("home");
		expect(native.calls[0]?.args).toEqual({
			values: { page: { method: "GET", path: "/", params: {} } },
		});
	});
});
