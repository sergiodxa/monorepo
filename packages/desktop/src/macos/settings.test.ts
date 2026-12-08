/**
 * Tests for the `settings` module: the catalog helpers, the messages each call sends, the
 * middleware that publishes the values on a request, the view responses, and the types a
 * catalog gives keys, values and tabs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRouter } from "@remix-run/fetch-router";
import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, expectTypeOf, test } from "vitest";

import type { NativeStubs, StubAnswer } from "../test.js";

import { stubNative } from "../test.js";

import * as settings from "./settings.js";
import * as ui from "./ui.js";

/** The stub each test installs, removed after it. */
const STUB: { restore?: () => void } = {};

afterEach(() => STUB.restore?.());

/** A catalog in tabs: settings, a section, a page row and a page tab. */
const TABBED = settings.define({
	general: settings.tab(
		{ label: "General", symbol: "gearshape" },
		{
			badge: settings.toggle({ label: "Show the count", default: true }),
			appearance: settings.section("Appearance", {
				theme: settings.select({
					label: "Theme",
					default: "system",
					options: [
						{ value: "system", label: "System" },
						{ value: "dark", label: "Dark" },
					],
				}),
			}),
			accounts: settings.page({ href: "/settings/accounts" }),
		},
	),
	editor: settings.tab(
		{ label: "Editor", symbol: "textformat" },
		{ fontSize: settings.number({ label: "Font size", default: 14, min: 10, max: 24, step: 1 }) },
	),
	account: settings.page({
		label: "Account",
		symbol: "person.crop.circle",
		href: "/settings/account",
	}),
});

/** A catalog in one pane, written as raw objects. */
const FLAT = settings.define({
	author: { type: "text", label: "Author", default: "" },
	layout: {
		type: "section",
		label: "Layout",
		settings: {
			rows: { type: "number", label: "Rows", default: 3 },
			order: {
				type: "select",
				label: "Order",
				default: "newest",
				options: [
					{ value: "newest", label: "Newest" },
					{ value: "oldest", label: "Oldest" },
				],
			},
		},
	},
});

/** Installs a stub for the `settings` module answering each method as given. */
function stub(answers: Record<string, StubAnswer>) {
	let stubs: NativeStubs = {};
	for (let [method, answer] of Object.entries(answers)) stubs[`settings.${method}`] = answer;
	let native = stubNative(stubs);
	STUB.restore = () => native.restore();
	return native;
}

describe("catalog", () => {
	test("the helpers answer the raw declarations the config takes", () => {
		expect(TABBED.general).toEqual({
			type: "tab",
			label: "General",
			symbol: "gearshape",
			settings: {
				badge: { type: "toggle", label: "Show the count", default: true },
				appearance: {
					type: "section",
					label: "Appearance",
					settings: {
						theme: {
							type: "select",
							label: "Theme",
							default: "system",
							options: [
								{ value: "system", label: "System" },
								{ value: "dark", label: "Dark" },
							],
						},
					},
				},
				accounts: { type: "page", href: "/settings/accounts" },
			},
		});
	});

	test("keys are tab.key with tabs and plain in one pane, sections adding no part", () => {
		expectTypeOf<settings.KeyOf<typeof TABBED>>().toEqualTypeOf<
			"general.badge" | "general.theme" | "editor.fontSize"
		>();
		expectTypeOf<settings.KeyOf<typeof FLAT>>().toEqualTypeOf<"author" | "rows" | "order">();
		expectTypeOf<settings.TabOf<typeof TABBED>>().toEqualTypeOf<"general" | "editor" | "account">();
	});

	test("values follow each declaration, a select's being one of its options", () => {
		expectTypeOf<settings.ValueAt<typeof TABBED, "general.theme">>().toEqualTypeOf<
			"system" | "dark"
		>();
		expectTypeOf<settings.ValueAt<typeof TABBED, "editor.fontSize">>().toEqualTypeOf<number>();
		expectTypeOf<settings.SettingsValues<typeof TABBED>>().toEqualTypeOf<{
			general: { badge: boolean; theme: "system" | "dark" };
			editor: { fontSize: number };
		}>();
		expectTypeOf<settings.SettingsValues<typeof FLAT>>().toEqualTypeOf<{
			author: string;
			rows: number;
			order: "newest" | "oldest";
		}>();
	});

	test("a select's default must be one of its options", () => {
		settings.select({
			label: "Theme",
			// @ts-expect-error -- sepia is not an option
			default: "sepia",
			options: [{ value: "system", label: "System" }],
		});
	});

	test("defaults lay out every declared default as all() answers", () => {
		expect(settings.defaults(TABBED)).toEqual({
			general: { badge: true, theme: "system" },
			editor: { fontSize: 14 },
		});
		expect(settings.defaults(FLAT)).toEqual({ author: "", rows: 3, order: "newest" });
	});
});

describe("calls", () => {
	test("read one value and all of them", async () => {
		let native = stub({
			get: { value: "dark" },
			all: { value: { general: { theme: "dark" } } },
		});
		let one = await settings.get("general.theme");
		let every = await settings.all();

		expect(isSuccess(one) && one.data).toBe("dark");
		expect(isSuccess(every) && every.data).toEqual({ general: { theme: "dark" } });
		expect(native.calls).toEqual([
			{ module: "settings", method: "get", args: { key: "general.theme" } },
			{ module: "settings", method: "all", args: {} },
		]);
	});

	test("send set, reset and open with their arguments", async () => {
		let done = { value: undefined };
		let native = stub({ set: done, reset: done, open: done });
		await settings.set("editor.fontSize", 16);
		await settings.reset("editor.fontSize");
		await settings.reset();
		await settings.open("editor");
		await settings.open();

		expect(native.calls.map(({ method, args }) => [method, args])).toEqual([
			["set", { key: "editor.fontSize", value: 16 }],
			["reset", { key: "editor.fontSize" }],
			["reset", {}],
			["open", { tab: "editor" }],
			["open", {}],
		]);
	});

	test("answer invalid for a value the declaration rejects", async () => {
		stub({ set: { error: { code: "invalid", message: "Font size moves in steps of 1." } } });
		let result = await settings.set("editor.fontSize", 14.5);

		expect(isFailure(result) && result.error.code).toBe("invalid");
	});
});

describe("middleware", () => {
	test("publishes the current settings as ctx.settings and under the Settings key", async () => {
		stub({
			all: { value: { general: { badge: false, theme: "dark" }, editor: { fontSize: 18 } } },
		});
		let router = createRouter({ middleware: [settings.middleware(TABBED)] });
		router.get("/", (ctx) => {
			expectTypeOf(ctx.settings.general.theme).toEqualTypeOf<"system" | "dark">();
			return Response.json({
				size: ctx.settings.editor.fontSize,
				same: ctx.get(settings.Settings) === ctx.settings,
			});
		});
		let response = await router.fetch("http://app.local/");

		expect(await response.json()).toEqual({ size: 18, same: true });
	});

	test("publishes the defaults when the settings cannot be read", async () => {
		let router = createRouter({ middleware: [settings.middleware(FLAT)] });
		router.get("/", (ctx) => Response.json(ctx.settings));
		let response = await router.fetch("http://app.local/");

		expect(await response.json()).toEqual({ author: "", rows: 3, order: "newest" });
	});
});

describe("view", () => {
	test("answers a tree as the view type, uncached, with colors as sRGB channels", async () => {
		let brand = { toRgb: () => ({ r: 1, g: 0, b: 0, alpha: 1 }) };
		let response = settings.view(
			ui.form("/settings/account", [
				ui.text("Account", { font: "headline", color: brand }),
				ui.field("name", { label: "Name", value: "Ada" }),
				ui.setting("general.badge"),
				ui.button("Save", { prominent: true }),
			]),
			{ status: 422 },
		);

		expect(response.status).toBe(422);
		expect(response.headers.get("Content-Type")).toBe(settings.VIEW_TYPE);
		expect(response.headers.get("Cache-Control")).toBe("no-store");
		expect(await response.json()).toEqual({
			type: "form",
			action: "/settings/account",
			children: [
				{ type: "text", text: "Account", font: "headline", color: { r: 1, g: 0, b: 0, alpha: 1 } },
				{ type: "field", name: "name", label: "Name", value: "Ada" },
				{ type: "setting", key: "general.badge" },
				{ type: "button", label: "Save", prominent: true },
			],
		});
	});
});
