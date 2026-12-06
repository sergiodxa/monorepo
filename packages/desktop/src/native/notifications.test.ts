/**
 * Tests for the `notifications` wrapper: the message each function sends Swift, how a
 * reply maps to its result, and that a click reaches `on("notification", …)`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { sendEvent, stubNative } from "../test.js";

import { on } from "./events.js";
import {
	cancel,
	cancelAll,
	delivered,
	permission,
	removeDelivered,
	requestPermission,
	show,
} from "./notifications.js";

/** The stubs each test installs, removed after it. */
const STUBS: NativeStub[] = [];

afterEach(() => {
	for (let stub of STUBS.splice(0)) stub.restore();
});

describe("notifications", () => {
	test("permission and requestPermission answer Swift's permission", async () => {
		let native = stubNative({
			"notifications.permission": { value: "not-determined" },
			"notifications.requestPermission": { value: "granted" },
		});
		STUBS.push(native);
		let current = await permission();
		let requested = await requestPermission({ badge: true });

		expect(isSuccess(current) && current.data).toBe("not-determined");
		expect(isSuccess(requested) && requested.data).toBe("granted");
		expect(native.calls[1]).toEqual({
			module: "notifications",
			method: "requestPermission",
			args: { badge: true },
		});
	});

	test("show sends a Date as an ISO string and answers the id", async () => {
		let native = stubNative({ "notifications.show": { value: "n-1" } });
		STUBS.push(native);
		let at = new Date("2026-12-24T10:00:00.000Z");
		let result = await show({
			title: "Reminder",
			body: "Wrap gifts",
			data: { note: "42" },
			actions: [{ id: "done", title: "Done", destructive: true }],
			at,
		});

		expect(isSuccess(result) && result.data).toBe("n-1");
		expect(native.calls[0]?.args).toEqual({
			title: "Reminder",
			body: "Wrap gifts",
			data: { note: "42" },
			actions: [{ id: "done", title: "Done", destructive: true }],
			at: "2026-12-24T10:00:00.000Z",
		});
	});

	test("show answers denied when the user turned notifications off", async () => {
		STUBS.push(stubNative({ "notifications.show": { error: { code: "denied" } } }));
		let result = await show({ title: "Hi" });

		expect(isFailure(result) && result.error.code).toBe("denied");
	});

	test("cancel, cancelAll and removeDelivered send their ids", async () => {
		let native = stubNative({
			"notifications.cancel": {},
			"notifications.cancelAll": {},
			"notifications.removeDelivered": {},
		});
		STUBS.push(native);
		await cancel("n-1");
		await cancelAll();
		await removeDelivered(["n-2"]);
		await removeDelivered();

		expect(native.calls.map((message) => [message.method, message.args])).toEqual([
			["cancel", { id: "n-1" }],
			["cancelAll", {}],
			["removeDelivered", { ids: ["n-2"] }],
			["removeDelivered", {}],
		]);
	});

	test("delivered answers the listed notifications", async () => {
		STUBS.push(
			stubNative({
				"notifications.delivered": { value: [{ id: "n-1", title: "Reminder" }] },
			}),
		);
		let result = await delivered();

		expect(isSuccess(result) && result.data).toEqual([{ id: "n-1", title: "Reminder" }]);
	});

	test("a click reaches the notification listeners", async () => {
		let seen: unknown[] = [];
		let stop = on("notification", (detail) => seen.push(detail));
		sendEvent("notification", { id: "n-1", action: "done", data: { note: "42" } });
		await Promise.resolve();
		stop();

		expect(seen).toEqual([{ id: "n-1", action: "done", data: { note: "42" } }]);
	});
});
