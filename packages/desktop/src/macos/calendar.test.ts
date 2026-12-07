/**
 * Tests for the calendar wrappers: a handle sends its calendar id with every call, dates
 * travel as ISO strings and come back as `Date`s, and a `YYYY-MM-DD` due saves only a day.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { stubNative } from "../test.js";

import * as calendar from "./calendar.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

/** An event as Swift sends it. */
const STANDUP = {
	id: "E1",
	title: "Standup",
	start: "2026-12-07T13:00:00.000Z",
	end: "2026-12-07T13:15:00.000Z",
	allDay: false,
	location: null,
	notes: null,
	url: null,
	alert: 900_000,
	recurring: false,
	calendarId: "C1",
};

/** An all-day reminder as Swift sends it. */
const MILK = {
	id: "R1",
	title: "Buy milk",
	notes: null,
	due: "2026-12-08T03:00:00.000Z",
	allDay: true,
	completed: false,
	completedAt: null,
	priority: "high",
	alert: null,
	listId: "L1",
};

describe("calendar", () => {
	test("list asks for every declared kind unless given a type", async () => {
		let native = stubNative({ "calendar.list": { value: [] } });
		STUB.native = native;
		await calendar.list();
		await calendar.list({ type: "reminders" });

		expect(native.calls.map((message) => message.args)).toEqual([{}, { type: "reminders" }]);
	});

	test("an event calendar sends its id and answers events with Date start and end", async () => {
		let native = stubNative({ "calendar.listEvents": { value: [STANDUP] } });
		STUB.native = native;
		let result = await calendar.events("C1").list({
			from: new Date("2026-12-07T00:00:00.000Z"),
			to: "2026-12-08",
		});

		expect(native.calls[0]?.args).toEqual({
			calendar: "C1",
			from: "2026-12-07T00:00:00.000Z",
			to: "2026-12-08",
		});
		let [event] = isSuccess(result) ? result.data : [];
		expect(event?.start).toEqual(new Date("2026-12-07T13:00:00.000Z"));
		expect(event?.end).toBeInstanceOf(Date);
	});

	test("the default event calendar sends no id", async () => {
		let native = stubNative({ "calendar.addEvent": { value: STANDUP } });
		STUB.native = native;
		await calendar.events().add({
			title: "Standup",
			start: new Date("2026-12-07T13:00:00.000Z"),
			end: new Date("2026-12-07T13:15:00.000Z"),
			alert: "15 minutes",
		});

		expect(native.calls[0]?.args).toEqual({
			title: "Standup",
			start: "2026-12-07T13:00:00.000Z",
			end: "2026-12-07T13:15:00.000Z",
			alert: 900,
		});
	});

	test("update sends only the changed fields, null clearing one", async () => {
		let native = stubNative({ "calendar.updateEvent": { value: STANDUP } });
		STUB.native = native;
		await calendar.events("C1").update("E1", { title: "Sync", location: null, alert: null });

		expect(native.calls[0]?.args).toEqual({
			calendar: "C1",
			id: "E1",
			title: "Sync",
			location: null,
			alert: null,
		});
	});

	test("an unknown calendar id fails with not-found", async () => {
		STUB.native = stubNative({
			"calendar.addReminder": { error: { code: "not-found", message: "There is no Inbox." } },
		});
		let result = await calendar.reminders("Inbox").add({ title: "Buy milk" });

		expect(isFailure(result) && result.error.code).toBe("not-found");
	});

	test("a YYYY-MM-DD due saves the reminder as all-day", async () => {
		let native = stubNative({ "calendar.addReminder": { value: MILK } });
		STUB.native = native;
		let result = await calendar.reminders("L1").add({ title: "Buy milk", due: "2026-12-08" });

		expect(native.calls[0]?.args).toEqual({
			calendar: "L1",
			title: "Buy milk",
			due: "2026-12-08",
			allDay: true,
		});
		expect(isSuccess(result) && result.data.due).toEqual(new Date("2026-12-08T03:00:00.000Z"));
	});

	test("a Date due stays timed unless allDay says otherwise", async () => {
		let native = stubNative({ "calendar.addReminder": { value: MILK } });
		STUB.native = native;
		await calendar.reminders().add({
			title: "Buy milk",
			due: new Date("2026-12-08T09:00:00.000Z"),
			priority: "high",
		});

		expect(native.calls[0]?.args).toEqual({
			title: "Buy milk",
			due: "2026-12-08T09:00:00.000Z",
			priority: "high",
		});
	});

	test("list, complete and remove a reminder in its list", async () => {
		let native = stubNative({
			"calendar.listReminders": { value: [MILK] },
			"calendar.updateReminder": { value: { ...MILK, completed: true } },
			"calendar.removeReminder": {},
		});
		STUB.native = native;
		let inbox = calendar.reminders("L1");
		let open = await inbox.list({ from: "2026-12-01", to: "2026-12-31" });
		await inbox.complete("R1");
		await inbox.remove("R1");

		expect(isSuccess(open) && open.data[0]?.completedAt).toBeNull();
		expect(native.calls.map((message) => message.args)).toEqual([
			{ calendar: "L1", from: "2026-12-01", to: "2026-12-31" },
			{ calendar: "L1", completed: true, id: "R1" },
			{ calendar: "L1", id: "R1" },
		]);
	});

	test("a refused calendar fails with denied", async () => {
		STUB.native = stubNative({ "calendar.listEvents": { error: { code: "denied" } } });
		let result = await calendar.events().list({ from: "2026-12-01", to: "2026-12-31" });

		expect(isFailure(result) && result.error.code).toBe("denied");
	});
});
