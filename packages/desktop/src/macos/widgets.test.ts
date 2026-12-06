/**
 * Tests for the `widgets` module: the catalog `define()` answers, the message each call
 * sends to Swift, and how each maps the reply, with the host stubbed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, expectTypeOf, test } from "vitest";

import type { WidgetFamily } from "../config.js";

import { stubNative } from "../test.js";

import * as widgets from "./widgets.js";

/** The stub each test installs, removed after it. */
const STUB: { restore?: () => void } = {};

afterEach(() => STUB.restore?.());

/** A catalog with a widget limited to two sizes and one offered in every size. */
const WIDGETSET = widgets.define({
	recent: {
		title: "Recent notes",
		description: "Your latest notes.",
		families: ["small", "medium"],
	},
	stats: { title: "Stats", description: "Counts.", families: [] },
});

describe("define", () => {
	test("names every widget after its key and keeps its definition", () => {
		expect(WIDGETSET.recent).toEqual({
			name: "recent",
			title: "Recent notes",
			description: "Your latest notes.",
			families: ["small", "medium"],
		});
		expect(WIDGETSET.stats.name).toBe("stats");
	});
});

describe("set", () => {
	test("sends the widget's kind and the data", async () => {
		let native = stubNative({ "widgets.set": {} });
		STUB.restore = () => native.restore();
		let data = {
			title: "Notes",
			value: "3",
			rows: [{ title: "First", detail: "now" }],
			href: "/notes",
		};
		let result = await widgets.set(WIDGETSET.recent, data);

		expect(isSuccess(result)).toBe(true);
		expect(native.calls).toEqual([
			{ module: "widgets", method: "set", args: { kind: "recent", data } },
		]);
	});

	test("sends a number value as its decimal text", async () => {
		let native = stubNative({ "widgets.set": {} });
		STUB.restore = () => native.restore();
		await widgets.set(WIDGETSET.recent, { value: 12 });

		expect(native.calls[0]?.args).toEqual({ kind: "recent", data: { value: "12" } });
	});

	test("answers the host's failure", async () => {
		let native = stubNative({
			"widgets.set": { error: { code: "invalid", message: "href starts with /" } },
		});
		STUB.restore = () => native.restore();
		let result = await widgets.set(WIDGETSET.recent, { href: "notes" });

		expect(isFailure(result) && result.error.code).toBe("invalid");
	});
});

describe("get", () => {
	test("answers the stored data", async () => {
		let native = stubNative({ "widgets.get": { value: { title: "Notes" } } });
		STUB.restore = () => native.restore();
		let result = await widgets.get(WIDGETSET.recent);

		expect(isSuccess(result) && result.data).toEqual({ title: "Notes" });
		expect(native.calls[0]?.args).toEqual({ kind: "recent" });
	});

	test("answers null while the widget shows its gallery title", async () => {
		let native = stubNative({ "widgets.get": { value: undefined } });
		STUB.restore = () => native.restore();
		let result = await widgets.get(WIDGETSET.recent);

		expect(isSuccess(result) && result.data).toBeNull();
	});
});

describe("delete", () => {
	test("sends the widget's kind", async () => {
		let native = stubNative({ "widgets.delete": {} });
		STUB.restore = () => native.restore();
		let result = await widgets.delete(WIDGETSET.recent);

		expect(isSuccess(result)).toBe(true);
		expect(native.calls).toEqual([
			{ module: "widgets", method: "delete", args: { kind: "recent" } },
		]);
	});
});

describe("placed", () => {
	test("answers the placed sizes, typed from the declared families", async () => {
		let native = stubNative({ "widgets.placed": { value: ["medium"] } });
		STUB.restore = () => native.restore();
		let result = await widgets.placed(WIDGETSET.recent);

		expect(isSuccess(result) && result.data).toEqual(["medium"]);
		expect(native.calls[0]?.args).toEqual({ kind: "recent" });
		if (isSuccess(result)) expectTypeOf(result.data).toEqualTypeOf<("small" | "medium")[]>();
	});

	test("types a widget with no declared families as every size", async () => {
		let native = stubNative({ "widgets.placed": { value: [] } });
		STUB.restore = () => native.restore();
		let result = await widgets.placed(WIDGETSET.stats);

		expect(isSuccess(result) && result.data).toEqual([]);
		if (isSuccess(result)) expectTypeOf(result.data).toEqualTypeOf<WidgetFamily[]>();
	});
});
