/**
 * Tests for the `widgets` module: the catalog `define()` answers, the message each call
 * sends to Swift, how each maps the reply, and the view tree builders, with the host stubbed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, expectTypeOf, test } from "vitest";

import type { WidgetFamily } from "../config.js";

import { stubNative } from "../test.js";

import * as widgets from "./widgets.js";

const { ui } = widgets;

/** The stub each test installs, removed after it. */
const STUB: { restore?: () => void } = {};

afterEach(() => STUB.restore?.());

/** A color value the way `@sdxc/color` shapes one: it converts to sRGB channels. */
const BRAND = { toRgb: () => ({ r: 1, g: 0.5, b: 0, alpha: 1 }) };

/** A styled widget limited to two sizes, one offered in every size, and one with its own view. */
const WIDGETSET = widgets.define({
	recent: {
		title: "Recent notes",
		description: "Your latest notes.",
		families: ["small", "medium"],
		view: { symbol: "note.text", tint: BRAND, images: { logo: "assets/logo.png" } },
	},
	stats: { title: "Stats", description: "Counts.", families: [] },
	words: {
		title: "Words",
		description: "Words this week.",
		families: ["medium"],
		view: widgets.view<{ words: number; days: number[] }>("widgets/Words.swift"),
	},
});

/** Installs a stub answering every widgets call with `reply`. */
function stub(method: string, reply: Record<string, unknown> = {}) {
	let native = stubNative({ [`widgets.${method}`]: reply });
	STUB.restore = () => native.restore();
	return native;
}

describe("define", () => {
	test("names every widget after its key and turns colors into sRGB channels", () => {
		expect(WIDGETSET.recent).toEqual({
			name: "recent",
			title: "Recent notes",
			description: "Your latest notes.",
			families: ["small", "medium"],
			view: {
				symbol: "note.text",
				tint: { r: 1, g: 0.5, b: 0, alpha: 1 },
				images: { logo: "assets/logo.png" },
			},
		});
		expect(WIDGETSET.stats.name).toBe("stats");
		expect(JSON.parse(JSON.stringify(WIDGETSET.recent.view))).toEqual(WIDGETSET.recent.view);
	});

	test("view names the Swift file of the widget's own view", () => {
		expect(WIDGETSET.words.view).toEqual({ swift: "widgets/Words.swift" });
	});
});

describe("set", () => {
	test("sends the widget's kind and the fields", async () => {
		let native = stub("set");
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
		let native = stub("set");
		await widgets.set(WIDGETSET.recent, { value: 12 });

		expect(native.calls[0]?.args).toEqual({ kind: "recent", data: { value: "12" } });
	});

	test("sends a view tree with its colors as sRGB channels", async () => {
		let native = stub("set");
		await widgets.set(
			WIDGETSET.recent,
			ui.vstack(
				[ui.text("Today", { font: "headline", color: BRAND }), ui.image({ image: "logo" })],
				{
					align: "leading",
				},
			),
		);

		expect(native.calls[0]?.args).toEqual({
			kind: "recent",
			data: {
				type: "vstack",
				align: "leading",
				children: [
					{
						type: "text",
						text: "Today",
						font: "headline",
						color: { r: 1, g: 0.5, b: 0, alpha: 1 },
					},
					{ type: "image", image: "logo" },
				],
			},
		});
	});

	test("sends one tree per size", async () => {
		let native = stub("set");
		await widgets.set(WIDGETSET.recent, {
			small: ui.text("3"),
			medium: ui.hstack([ui.gauge(0.5, { style: "ring" }), ui.spacer()]),
		});

		expect(native.calls[0]?.args).toEqual({
			kind: "recent",
			data: {
				small: { type: "text", text: "3" },
				medium: {
					type: "hstack",
					children: [{ type: "gauge", value: 0.5, style: "ring" }, { type: "spacer" }],
				},
			},
		});
	});

	test("sends a custom view's data as given", async () => {
		let native = stub("set");
		await widgets.set(WIDGETSET.words, { words: 5120, days: [300, 0] });

		expect(native.calls[0]?.args).toEqual({
			kind: "words",
			data: { words: 5120, days: [300, 0] },
		});
	});

	test("answers the host's failure", async () => {
		stub("set", { error: { code: "invalid", message: "href starts with /" } });
		let result = await widgets.set(WIDGETSET.recent, { href: "notes" });

		expect(isFailure(result) && result.error.code).toBe("invalid");
	});

	test("types the data from each widget's view", () => {
		expectTypeOf(widgets.set<typeof WIDGETSET.words>)
			.parameter(1)
			.toEqualTypeOf<{ words: number; days: number[] }>();
		// @ts-expect-error -- recent bundles no image named banner
		void widgets.set(WIDGETSET.recent, ui.image({ image: "banner" }));
		// @ts-expect-error -- recent is offered only in small and medium
		void widgets.set(WIDGETSET.recent, { large: ui.text("3") });
	});
});

describe("get", () => {
	test("answers the stored data", async () => {
		let native = stub("get", { value: { title: "Notes" } });
		let result = await widgets.get(WIDGETSET.recent);

		expect(isSuccess(result) && result.data).toEqual({ title: "Notes" });
		expect(native.calls[0]?.args).toEqual({ kind: "recent" });
	});

	test("answers null while the widget shows its gallery title", async () => {
		stub("get", { value: undefined });
		let result = await widgets.get(WIDGETSET.recent);

		expect(isSuccess(result) && result.data).toBeNull();
	});
});

describe("delete", () => {
	test("sends the widget's kind", async () => {
		let native = stub("delete");
		let result = await widgets.delete(WIDGETSET.recent);

		expect(isSuccess(result)).toBe(true);
		expect(native.calls).toEqual([
			{ module: "widgets", method: "delete", args: { kind: "recent" } },
		]);
	});
});

describe("placed", () => {
	test("answers the placed sizes, typed from the declared families", async () => {
		let native = stub("placed", { value: ["medium"] });
		let result = await widgets.placed(WIDGETSET.recent);

		expect(isSuccess(result) && result.data).toEqual(["medium"]);
		expect(native.calls[0]?.args).toEqual({ kind: "recent" });
		if (isSuccess(result)) expectTypeOf(result.data).toEqualTypeOf<("small" | "medium")[]>();
	});

	test("types a widget with no declared families as every size", async () => {
		stub("placed", { value: [] });
		let result = await widgets.placed(WIDGETSET.stats);

		expect(isSuccess(result) && result.data).toEqual([]);
		if (isSuccess(result)) expectTypeOf(result.data).toEqualTypeOf<WidgetFamily[]>();
	});
});

describe("ui", () => {
	test("date answers milliseconds since the epoch", () => {
		expect(ui.date(new Date(1000), { style: "timer" })).toEqual({
			type: "date",
			date: 1000,
			style: "timer",
		});
	});

	test("every builder answers a plain node", () => {
		expect(ui.zstack([ui.divider()], { align: "top-leading", padding: 4 })).toEqual({
			type: "zstack",
			align: "top-leading",
			padding: 4,
			children: [{ type: "divider" }],
		});
		expect(ui.image({ symbol: "flame.fill" }, { size: 20, href: "/streak" })).toEqual({
			type: "image",
			symbol: "flame.fill",
			size: 20,
			href: "/streak",
		});
	});
});
