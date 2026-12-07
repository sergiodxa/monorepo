/**
 * Tests for the handoff wrappers: the message each sends, how an undeclared type maps,
 * how a signal ends the activity it set, and that continuing reaches `on("continue", …)`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { sendEvent, stubNative } from "../test.js";

import type { DesktopEvents } from "./events.js";

import { on } from "./events.js";
import * as handoff from "./handoff.js";
import * as windows from "./windows.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

/** The activity type most tests advertise. */
const TYPE = "com.example.notes.note";

/** What most tests show. */
const NOTE = { title: "Groceries", path: "/notes/7" };

afterEach(() => STUB.native?.restore());

/** The method and arguments of every call the stub saw. */
function sent(native: NativeStub) {
	return native.calls.map(({ method, args }) => [method, args]);
}

describe("handoff", () => {
	test("set sends the type's settings with the content and an explicit window", async () => {
		let native = stubNative({ "handoff.set": { value: { window: "w2", token: 1 } } });
		STUB.native = native;
		let notes = handoff.createActivity({ type: TYPE, search: true, devices: false });
		let set = await notes.set({ ...NOTE, keywords: ["shopping"] }, { window: windows.get("w2") });

		expect(isSuccess(set)).toBe(true);
		expect(sent(native)).toEqual([
			[
				"set",
				{ type: TYPE, search: true, devices: false, ...NOTE, keywords: ["shopping"], window: "w2" },
			],
		]);
	});

	test("set leaves the window and unset settings to the host", async () => {
		let native = stubNative({ "handoff.set": { value: { window: "w4", token: 1 } } });
		STUB.native = native;
		await handoff.createActivity({ type: TYPE }).set(NOTE);

		expect(sent(native)).toEqual([["set", { type: TYPE, ...NOTE }]]);
	});

	test("clear names its type, so it ends only an activity of that type", async () => {
		let native = stubNative({ "handoff.clear": {} });
		STUB.native = native;
		let notes = handoff.createActivity({ type: TYPE });
		await notes.clear();
		await notes.clear({ window: windows.get("w2") });

		expect(sent(native)).toEqual([
			["clear", { type: TYPE }],
			["clear", { type: TYPE, window: "w2" }],
		]);
	});

	test("aborting the signal clears the activity set with it, by its token", async () => {
		let native = stubNative({
			"handoff.set": { value: { window: "w4", token: 9 } },
			"handoff.clear": {},
		});
		STUB.native = native;
		let controller = new AbortController();
		let set = await handoff.createActivity({ type: TYPE }).set(NOTE, { signal: controller.signal });
		controller.abort();
		await Promise.resolve();

		expect(isSuccess(set)).toBe(true);
		expect(sent(native)).toEqual([
			["set", { type: TYPE, ...NOTE }],
			["clear", { window: "w4", token: 9 }],
		]);
	});

	test("an already aborted signal fails with aborted before reaching the host", async () => {
		let native = stubNative({ "handoff.set": { value: { window: "w1", token: 1 } } });
		STUB.native = native;
		let result = await handoff
			.createActivity({ type: TYPE })
			.set(NOTE, { signal: AbortSignal.abort() });

		expect(isFailure(result) && result.error.code).toBe("aborted");
		expect(native.calls).toEqual([]);
	});

	test("a signal aborted while set was pending clears the activity and fails", async () => {
		let controller = new AbortController();
		let native = stubNative({
			"handoff.set": () => {
				controller.abort();
				return { value: { window: "w3", token: 5 } };
			},
			"handoff.clear": {},
		});
		STUB.native = native;
		let result = await handoff
			.createActivity({ type: TYPE })
			.set(NOTE, { signal: controller.signal });

		expect(isFailure(result) && result.error.code).toBe("aborted");
		expect(sent(native)).toEqual([
			["set", { type: TYPE, ...NOTE }],
			["clear", { window: "w3", token: 5 }],
		]);
	});

	test("set maps a type missing from the config to undeclared", async () => {
		STUB.native = stubNative({ "handoff.set": { error: { code: "undeclared" } } });
		let result = await handoff.createActivity({ type: "com.example.other" }).set(NOTE);

		expect(isFailure(result) && result.error.code).toBe("undeclared");
	});

	test("continued activities and Spotlight items reach the continue listeners", async () => {
		let seen: DesktopEvents["continue"][] = [];
		let stop = on("continue", (detail) => seen.push(detail));
		let continued: DesktopEvents["continue"] = {
			source: "activity",
			type: TYPE,
			path: "/notes/7",
			title: "Groceries",
			url: null,
		};
		let item: DesktopEvents["continue"] = {
			source: "spotlight",
			type: "com.apple.corespotlightitem",
			path: "/notes/3",
			id: "3",
			domain: null,
		};
		sendEvent("continue", continued);
		sendEvent("continue", item);
		await Promise.resolve();
		stop();

		expect(seen).toEqual([continued, item]);
	});
});
