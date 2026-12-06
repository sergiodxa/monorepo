/**
 * Tests for the `dialogs` wrapper: the message each function sends Swift, that a
 * cancelled panel is a successful `null`, and that an aborted signal dismisses the dialog.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { stubNative } from "../test.js";

import { alert, confirm, open, save } from "./dialogs.js";

/** The stubs each test installs, removed after it. */
const STUBS: NativeStub[] = [];

afterEach(() => {
	for (let stub of STUBS.splice(0)) stub.restore();
});

describe("dialogs", () => {
	test("open sends its options and answers the chosen path", async () => {
		let native = stubNative({ "dialogs.open": { value: "/tmp/a.md" } });
		STUBS.push(native);
		let result = await open({ types: ["md", "public.plain-text"], directory: "~/Documents" });

		expect(isSuccess(result) && result.data).toBe("/tmp/a.md");
		expect(native.calls).toEqual([
			{
				module: "dialogs",
				method: "open",
				args: { types: ["md", "public.plain-text"], directory: "~/Documents" },
			},
		]);
	});

	test("open answers every path with multiple", async () => {
		let native = stubNative({ "dialogs.open": { value: ["/tmp/a", "/tmp/b"] } });
		STUBS.push(native);
		let result = await open({ multiple: true, select: "directories" });

		expect(isSuccess(result) && result.data).toEqual(["/tmp/a", "/tmp/b"]);
		expect(native.calls[0]?.args).toEqual({ multiple: true, select: "directories" });
	});

	test("a cancelled panel succeeds with null", async () => {
		STUBS.push(stubNative({ "dialogs.open": { value: null }, "dialogs.save": { value: null } }));
		let opened = await open();
		let saved = await save({ suggestedName: "note.md" });

		expect(isSuccess(opened) && opened.data).toBeNull();
		expect(isSuccess(saved) && saved.data).toBeNull();
	});

	test("alert answers the label pressed and the checkbox", async () => {
		let native = stubNative({ "dialogs.alert": { value: { button: "Delete", checked: true } } });
		STUBS.push(native);
		let result = await alert({
			message: "Delete note?",
			style: "warning",
			buttons: ["Delete", "Cancelar"],
			cancel: "Cancelar",
			checkbox: "Don't ask again",
		});

		expect(isSuccess(result) && result.data).toEqual({ button: "Delete", checked: true });
		expect(native.calls[0]?.args).toEqual({
			message: "Delete note?",
			style: "warning",
			buttons: ["Delete", "Cancelar"],
			cancel: "Cancelar",
			checkbox: "Don't ask again",
		});
	});

	test("alert answers invalid for what Swift rejects", async () => {
		STUBS.push(stubNative({ "dialogs.alert": { error: { code: "invalid" } } }));
		let result = await alert({ message: "" });

		expect(isFailure(result) && result.error.code).toBe("invalid");
	});

	test("confirm answers whether the confirm button was pressed", async () => {
		let native = stubNative({
			"dialogs.alert": (args) => ({ value: { button: args.cancel, checked: false } }),
		});
		STUBS.push(native);
		let declined = await confirm({ message: "Delete?", confirm: "Delete", style: "critical" });

		expect(isSuccess(declined) && declined.data).toBe(false);
		expect(native.calls[0]?.args).toEqual({
			message: "Delete?",
			style: "critical",
			buttons: ["Delete", "Cancel"],
			cancel: "Cancel",
		});
	});

	test("confirm refuses two buttons with one label", async () => {
		let native = stubNative();
		STUBS.push(native);
		let result = await confirm({ message: "Delete?", confirm: "OK", cancel: "OK" });

		expect(isFailure(result) && result.error.code).toBe("invalid");
		expect(native.calls).toEqual([]);
	});

	test("aborting the signal dismisses the dialog by its id", async () => {
		let controller = new AbortController();
		let native = stubNative({
			"dialogs.save": () => {
				controller.abort();
				return { error: { code: "aborted" } };
			},
			"dialogs.dismiss": {},
		});
		STUBS.push(native);
		let result = await save({ signal: controller.signal });

		expect(isFailure(result) && result.error.code).toBe("aborted");
		let id = native.calls[0]?.args.id;
		expect(typeof id).toBe("string");
		expect(native.calls[1]).toEqual({ module: "dialogs", method: "dismiss", args: { id } });
	});

	test("an already aborted signal shows nothing", async () => {
		let native = stubNative();
		STUBS.push(native);
		let result = await alert({ message: "Hi", signal: AbortSignal.abort() });

		expect(isFailure(result) && result.error.code).toBe("aborted");
		expect(native.calls).toEqual([]);
	});
});
