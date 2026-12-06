/**
 * Tests for the `widgets` module wrappers: the message each one sends to Swift and how
 * each maps the reply, with the host stubbed.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import { stubNative } from "../test.js";

import { current, kinds, reload, update } from "./widgets.js";

/** The stub each test installs, removed after it. */
const STUB: { restore?: () => void } = {};

afterEach(() => STUB.restore?.());

describe("widgets", () => {
	test("update sends the kind and the data", async () => {
		let native = stubNative({ "widgets.update": {} });
		STUB.restore = () => native.restore();
		let data = {
			title: "Notes",
			value: "3",
			rows: [{ title: "First", detail: "now" }],
			href: "/notes",
		};
		let result = await update("recent", data);

		expect(isSuccess(result)).toBe(true);
		expect(native.calls).toEqual([
			{ module: "widgets", method: "update", args: { kind: "recent", data } },
		]);
	});

	test("update answers not-found for an undeclared kind", async () => {
		let native = stubNative({
			"widgets.update": { error: { code: "not-found", message: "No widget nope" } },
		});
		STUB.restore = () => native.restore();
		let result = await update("nope", {});

		expect(isFailure(result) && result.error.code).toBe("not-found");
	});

	test("reload sends the kind, or nothing to redraw every widget", async () => {
		let native = stubNative({ "widgets.reload": {} });
		STUB.restore = () => native.restore();
		await reload("recent");
		await reload();

		expect(native.calls.map((call) => call.args)).toEqual([{ kind: "recent" }, {}]);
	});

	test("kinds answers the declared kinds", async () => {
		let native = stubNative({ "widgets.kinds": { value: ["recent", "stats"] } });
		STUB.restore = () => native.restore();
		let result = await kinds();

		expect(isSuccess(result) && result.data).toEqual(["recent", "stats"]);
	});

	test("current answers the stored data", async () => {
		let native = stubNative({ "widgets.current": { value: { title: "Notes" } } });
		STUB.restore = () => native.restore();
		let result = await current("recent");

		expect(isSuccess(result) && result.data).toEqual({ title: "Notes" });
		expect(native.calls[0]?.args).toEqual({ kind: "recent" });
	});

	test("current answers null before the first update", async () => {
		let native = stubNative({ "widgets.current": { value: undefined } });
		STUB.restore = () => native.restore();
		let result = await current("recent");

		expect(isSuccess(result) && result.data).toBeNull();
	});
});
