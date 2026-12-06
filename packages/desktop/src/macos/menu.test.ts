/**
 * Tests for the `menu` module wrappers: the message each function sends Swift and how a
 * `not-found` reply for an undeclared command or menu bar item comes back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import { stubNative } from "../test.js";

import * as menu from "./menu.js";

/** The stub each test installs, removed after it. */
const STUB: { restore?: () => void } = {};

afterEach(() => STUB.restore?.());

describe("menu", () => {
	test("sends each change with its arguments", async () => {
		let done = { value: undefined };
		let native = stubNative({
			"menu.setCommandEnabled": done,
			"menu.setCommandChecked": done,
			"menu.setCommandLabel": done,
			"menu.setStatusTitle": done,
			"menu.setStatusSymbol": done,
			"menu.setStatusVisible": done,
		});
		STUB.restore = () => native.restore();
		let results = await Promise.all([
			menu.setCommandEnabled("save", false),
			menu.setCommandChecked("pin", true),
			menu.setCommandLabel("pin", "Unpin"),
			menu.setStatusTitle(null),
			menu.setStatusSymbol("note.text"),
			menu.setStatusVisible(false),
		]);

		expect(results.every(isSuccess)).toBe(true);
		expect(native.calls.map(({ method, args }) => [method, args])).toEqual([
			["setCommandEnabled", { command: "save", enabled: false }],
			["setCommandChecked", { command: "pin", checked: true }],
			["setCommandLabel", { command: "pin", label: "Unpin" }],
			["setStatusTitle", { title: null }],
			["setStatusSymbol", { symbol: "note.text" }],
			["setStatusVisible", { visible: false }],
		]);
	});

	test("answers not-found for a command the config does not declare", async () => {
		let native = stubNative({
			"menu.setCommandEnabled": { error: { code: "not-found", message: "No command" } },
		});
		STUB.restore = () => native.restore();
		let result = await menu.setCommandEnabled("missing", true);

		expect(isFailure(result) && result.error.code).toBe("not-found");
	});

	test("pops up a declared context menu by name and answers the chosen command", async () => {
		let native = stubNative({ "menu.popup": { value: { command: "pin" } } });
		STUB.restore = () => native.restore();
		let result = await menu.popup("note", { x: 12, y: 40 });

		expect(isSuccess(result) && result.data).toEqual({ command: "pin" });
		expect(native.calls[0]?.args).toEqual({ name: "note", x: 12, y: 40 });
	});

	test("pops up inline items over a given window, answering null when dismissed", async () => {
		let native = stubNative({ "menu.popup": { value: { command: null } } });
		STUB.restore = () => native.restore();
		let items = [{ type: "command" as const, command: "pin" }, { type: "separator" as const }];
		let result = await menu.popup(items, { x: 1, y: 2, window: "w3" });

		expect(isSuccess(result) && result.data).toEqual({ command: null });
		expect(native.calls[0]?.args).toEqual({ items, x: 1, y: 2, window: "w3" });
	});
});
