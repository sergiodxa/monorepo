/**
 * Tests for the activity wrappers: the message each sends, how an undeclared type maps,
 * and that a continued activity or Spotlight item reaches `on("continue", …)`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { sendEvent, stubNative } from "../test.js";

import type { DesktopEvents } from "./events.js";

import * as activity from "./activity.js";
import { on } from "./events.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

describe("activity", () => {
	test("set sends the window id with the activity, and clear only the id", async () => {
		let native = stubNative({ "activity.set": {}, "activity.clear": {} });
		STUB.native = native;
		let set = await activity.set("w2", {
			type: "com.example.notes.note",
			title: "Groceries",
			path: "/notes/7",
			keywords: ["shopping"],
			searchable: true,
		});
		await activity.clear("w2");

		expect(isSuccess(set)).toBe(true);
		expect(native.calls.map(({ method, args }) => [method, args])).toEqual([
			[
				"set",
				{
					id: "w2",
					type: "com.example.notes.note",
					title: "Groceries",
					path: "/notes/7",
					keywords: ["shopping"],
					searchable: true,
				},
			],
			["clear", { id: "w2" }],
		]);
	});

	test("set maps a type missing from the config to undeclared", async () => {
		STUB.native = stubNative({ "activity.set": { error: { code: "undeclared" } } });
		let result = await activity.set("w1", { type: "com.example.other", title: "x", path: "/" });

		expect(isFailure(result) && result.error.code).toBe("undeclared");
	});

	test("continued activities and Spotlight items reach the continue listeners", async () => {
		let seen: DesktopEvents["continue"][] = [];
		let stop = on("continue", (detail) => seen.push(detail));
		let handoff: DesktopEvents["continue"] = {
			source: "activity",
			type: "com.example.notes.note",
			path: "/notes/7",
			title: "Groceries",
			url: null,
		};
		let item: DesktopEvents["continue"] = {
			source: "spotlight",
			type: "com.apple.corespotlightitem",
			path: "/notes/3",
			id: "3",
			domain: "notes",
		};
		sendEvent("continue", handoff);
		sendEvent("continue", item);
		await Promise.resolve();
		stop();

		expect(seen).toEqual([handoff, item]);
	});
});
