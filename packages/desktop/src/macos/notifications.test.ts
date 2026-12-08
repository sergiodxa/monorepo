/**
 * Tests for the `notifications` wrapper: the catalog Swift registers, the messages a post,
 * an update and a dismissal send, and how a response reaches its kind's handler.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "@remix-run/data-schema";
import { createContextKey } from "@remix-run/fetch-router";
import { failure, isFailure, isSuccess, success } from "@sdxc/result";
import { afterEach, describe, expect, expectTypeOf, test, vi } from "vitest";

import type { NativeStub } from "../test.js";

import { sendEvent, stubNative } from "../test.js";

import type { DesktopEvents } from "./events.js";
import type { NotificationMiddleware, NotificationRequest } from "./notifications.js";

import {
	createNotification,
	createNotifications,
	define,
	dismiss,
	get,
	list,
	show,
} from "./notifications.js";

/** The stubs each test installs, removed after it. */
const STUBS: NativeStub[] = [];

/** The catalog every test posts from. */
const NOTIFICATIONSET = define({
	reminder: {
		data: s.object({ note: s.number() }),
		actions: {
			done: { title: "Mark Done", background: true },
			append: { title: "Add a Line", reply: { placeholder: "More…" } },
		},
		dismiss: true,
	},
	saved: {},
});

/** The key a middleware publishes the notes store under. */
const NOTES = createContextKey<string[]>();

/** Publishes a fresh notes store for every response. */
const OPEN_NOTES: NotificationMiddleware<{ key: typeof NOTES; value: string[] }> = async (
	context,
	next,
) => {
	context.set(NOTES, []);
	return next();
};

/** Every response the reminder handler received, with the notes the middleware published. */
const SEEN: unknown[] = [];

/** A reminder handler recording what it receives. */
const REMINDER = createNotification(NOTIFICATIONSET.reminder, {
	middleware: [OPEN_NOTES],
	handler({ type, action, data, reply, get: read }) {
		SEEN.push({ type, action, note: data.note, reply, notes: read(NOTES) });
		if (action === "done") return failure(new Error("Already done."));
	},
});

/** Lets the listener's handler chain settle. */
async function settle() {
	await new Promise((resolve) => setTimeout(resolve, 0));
}

afterEach(() => {
	for (let stub of STUBS.splice(0)) stub.restore();
	SEEN.splice(0);
	vi.unstubAllGlobals();
});

describe("notifications", () => {
	test("define names every kind after its key", () => {
		expect(NOTIFICATIONSET.reminder.name).toBe("reminder");
		expect(NOTIFICATIONSET.saved.name).toBe("saved");
	});

	test("a handler reads its kind's data and action ids typed", () => {
		createNotification(NOTIFICATIONSET.reminder, (context) => {
			expectTypeOf(context.data).toEqualTypeOf<{ note: number }>();
			if (context.type === "action") {
				expectTypeOf(context.action).toEqualTypeOf<"done" | "append">();
			}
		});
	});

	test("listen registers the catalog as one category per kind", async () => {
		let native = stubNative({ "notifications.register": {} });
		STUBS.push(native);
		let controller = new AbortController();
		let runner = createNotifications(NOTIFICATIONSET).map(NOTIFICATIONSET.reminder, REMINDER);
		let listened = await runner.listen({ signal: controller.signal });
		controller.abort();

		expect(isSuccess(listened)).toBe(true);
		expect(native.calls[0]).toEqual({
			module: "notifications",
			method: "register",
			args: {
				kinds: [
					{
						name: "reminder",
						dismiss: true,
						actions: [
							{ id: "done", title: "Mark Done", background: true },
							{ id: "append", title: "Add a Line", reply: { placeholder: "More…" } },
						],
					},
					{ name: "saved", dismiss: false, actions: [] },
				],
			},
		});
	});

	test("a click and a reply reach the kind's handler with its data parsed", async () => {
		STUBS.push(stubNative({ "notifications.register": {} }));
		let controller = new AbortController();
		let runner = createNotifications(NOTIFICATIONSET).map(NOTIFICATIONSET.reminder, REMINDER);
		await runner.listen({ signal: controller.signal });
		let base = { id: "n-1", kind: "reminder", data: '{"note":42}' };
		sendEvent("notification", { ...base, type: "click", action: null });
		sendEvent("notification", { ...base, type: "action", action: "append", reply: "Milk" });
		sendEvent("notification", { ...base, kind: null, type: "click", action: null });
		await settle();
		controller.abort();

		expect(SEEN).toEqual([
			{ type: "click", action: null, note: 42, reply: null, notes: [] },
			{ type: "action", action: "append", note: 42, reply: "Milk", notes: [] },
		]);
	});

	test("a failed handler or data its schema rejects reaches reportError", async () => {
		STUBS.push(stubNative({ "notifications.register": {} }));
		let reported: unknown[] = [];
		vi.stubGlobal("reportError", (error: Error) => reported.push(error.message));
		let controller = new AbortController();
		let runner = createNotifications(NOTIFICATIONSET).map(NOTIFICATIONSET.reminder, REMINDER);
		await runner.listen({ signal: controller.signal });
		sendEvent("notification", {
			id: "n-1",
			kind: "reminder",
			type: "action",
			action: "done",
			data: '{"note":42}',
		});
		sendEvent("notification", {
			id: "n-2",
			kind: "reminder",
			type: "click",
			action: null,
			data: '{"note":"x"}',
		});
		await settle();
		controller.abort();

		expect(reported).toEqual(
			expect.arrayContaining(["Already done.", expect.stringMatching(/failed its schema/)]),
		);
		expect(reported).toHaveLength(2);
	});

	test("aborting listen's signal stops answering responses", async () => {
		STUBS.push(stubNative({ "notifications.register": {} }));
		let controller = new AbortController();
		let runner = createNotifications(NOTIFICATIONSET).map(NOTIFICATIONSET.reminder, REMINDER);
		await runner.listen({ signal: controller.signal });
		controller.abort();
		sendEvent("notification", {
			id: "n-1",
			kind: "reminder",
			type: "click",
			action: null,
			data: '{"note":1}',
		});
		await settle();

		expect(SEEN).toEqual([]);
	});

	test("invoke runs a kind's handler and fails for a kind nothing is mapped to", async () => {
		let runner = createNotifications(NOTIFICATIONSET).map(NOTIFICATIONSET.reminder, REMINDER);
		let done = await runner.invoke(NOTIFICATIONSET.reminder, {
			type: "action",
			action: "done",
			reply: null,
			data: { note: 7 },
		});
		let unmapped = await runner.invoke(NOTIFICATIONSET.saved, {
			type: "click",
			action: null,
			reply: null,
			data: undefined,
		});

		expect(isFailure(done) && done.error.message).toBe("Already done.");
		expect(isFailure(unmapped) && unmapped.error.message).toMatch(/No handler is mapped/);
	});

	test("show registers the catalog once and posts the kind with its data as JSON", async () => {
		let native = stubNative({
			"notifications.register": {},
			"notifications.show": { value: "n-1" },
		});
		STUBS.push(native);
		let runner = createNotifications(NOTIFICATIONSET);
		let at = new Date("2026-12-24T10:00:00.000Z");
		let shown = await runner.show(NOTIFICATIONSET.reminder, {
			id: "n-1",
			title: "Reminder",
			data: { note: 42 },
			at,
			group: "reminders",
		});
		await runner.show(NOTIFICATIONSET.saved, { title: "Saved", silent: true });

		expect(isSuccess(shown) && shown.data.id).toBe("n-1");
		expect(native.calls.map((message) => [message.method, message.args])).toEqual([
			["register", expect.anything()],
			[
				"show",
				{
					id: "n-1",
					title: "Reminder",
					group: "reminders",
					kind: "reminder",
					at: "2026-12-24T10:00:00.000Z",
					data: '{"note":42}',
				},
			],
			["show", { title: "Saved", silent: true, kind: "saved" }],
		]);
	});

	test("show answers invalid for data the kind's schema rejects, posting nothing", async () => {
		let native = stubNative({ "notifications.register": {} });
		STUBS.push(native);
		let runner = createNotifications(NOTIFICATIONSET);
		let shown = await runner.show(NOTIFICATIONSET.reminder, {
			title: "Reminder",
			data: { note: "x" as unknown as number },
		});

		expect(isFailure(shown) && shown.error.code).toBe("invalid");
		expect(native.calls).toEqual([]);
	});

	test("show answers denied when the user turned notifications off", async () => {
		STUBS.push(stubNative({ "notifications.show": { error: { code: "denied" } } }));
		let result = await show({ title: "Hi" });

		expect(isFailure(result) && result.error.code).toBe("denied");
	});

	test("a signal withdraws the notification it posted, and an aborted one posts nothing", async () => {
		let native = stubNative({
			"notifications.show": { value: "n-1" },
			"notifications.dismiss": {},
		});
		STUBS.push(native);
		let controller = new AbortController();
		await show({ title: "Exporting…", signal: controller.signal });
		controller.abort();
		await settle();
		let late = await show({ title: "Late", signal: controller.signal });

		expect(isFailure(late) && late.error.code).toBe("aborted");
		expect(native.calls.map((message) => [message.method, message.args])).toEqual([
			["show", { title: "Exporting…" }],
			["dismiss", { ids: ["n-1"] }],
		]);
	});

	test("a handle updates and dismisses its notification by id", async () => {
		let native = stubNative({
			"notifications.update": { value: "n-1" },
			"notifications.dismiss": {},
		});
		STUBS.push(native);
		let handle = get<{ note: number }>("n-1");
		let updated = await handle.update({ title: "Exported 3 notes", data: { note: 3 } });
		await handle.dismiss();

		expect(isSuccess(updated)).toBe(true);
		expect(native.calls.map((message) => [message.method, message.args])).toEqual([
			["update", { title: "Exported 3 notes", id: "n-1", data: '{"note":3}' }],
			["dismiss", { ids: ["n-1"] }],
		]);
	});

	test("update answers not-found once the notification is gone", async () => {
		STUBS.push(stubNative({ "notifications.update": { error: { code: "not-found" } } }));
		let updated = await get("gone").update({ title: "Hi" });

		expect(isFailure(updated) && updated.error.code).toBe("not-found");
	});

	test("dismiss sends the ids given, or none to withdraw every notification", async () => {
		let native = stubNative({ "notifications.dismiss": {} });
		STUBS.push(native);
		await dismiss(["n-1", "n-2"]);
		await dismiss();

		expect(native.calls.map((message) => message.args)).toEqual([{ ids: ["n-1", "n-2"] }, {}]);
	});

	test("list parses each notification's data and moment", async () => {
		STUBS.push(
			stubNative({
				"notifications.list": {
					value: [
						{
							id: "n-1",
							kind: "reminder",
							title: "Later",
							subtitle: "",
							body: "",
							data: '{"note":1}',
							at: "2026-12-24T10:00:00Z",
							delivered: false,
						},
						{
							id: "n-2",
							kind: null,
							title: "Saved",
							subtitle: "",
							body: "",
							data: null,
							delivered: true,
						},
					],
				},
			}),
		);
		let result = await list();

		expect(isSuccess(result) && result.data).toEqual([
			{
				id: "n-1",
				kind: "reminder",
				title: "Later",
				subtitle: "",
				body: "",
				data: { note: 1 },
				at: new Date("2026-12-24T10:00:00Z"),
				delivered: false,
			},
			{
				id: "n-2",
				kind: null,
				title: "Saved",
				subtitle: "",
				body: "",
				data: undefined,
				delivered: true,
			},
		]);
	});

	test("a middleware may end a response early with its own outcome", async () => {
		let stop: NotificationMiddleware = async () => success(undefined);
		let runner = createNotifications(NOTIFICATIONSET, { middleware: [stop] }).map(
			NOTIFICATIONSET.reminder,
			REMINDER,
		);
		let outcome = await runner.invoke(NOTIFICATIONSET.reminder, {
			type: "click",
			action: null,
			reply: null,
			data: { note: 1 },
		});

		expect(isSuccess(outcome)).toBe(true);
		expect(SEEN).toEqual([]);
	});

	test("the notification event carries the request the runner answers", () => {
		expectTypeOf<DesktopEvents["notification"]>().toEqualTypeOf<NotificationRequest>();
	});
});
