/**
 * Tests for the contacts wrappers: the arguments list, search, get and select send, the
 * contact shape answered, a deleted contact's `not-found`, and a closed picker's `null`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, expectTypeOf, test } from "vitest";

import type { NativeStub } from "../test.js";

import { stubNative } from "../test.js";

import type { DesktopEvents } from "./events.js";

import * as contacts from "./contacts.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

/** A contact as Swift sends it. */
const ADA: contacts.Contact = {
	id: "A1B2:ABPerson",
	type: "person",
	name: "Ada Lovelace",
	givenName: "Ada",
	middleName: "",
	familyName: "Lovelace",
	nickname: "",
	organization: "Analytical Engines",
	department: "",
	jobTitle: "",
	emails: [{ kind: "work", label: "work", value: "ada@example.com" }],
	phones: [],
	urls: [],
	addresses: [],
	birthday: { year: 1815, month: 12, day: 10 },
	image: null,
};

describe("contacts", () => {
	test("list sends the ids, page and fields", async () => {
		let native = stubNative({ "contacts.list": { value: [ADA] } });
		STUB.native = native;
		let result = await contacts.list({ ids: ["A1B2:ABPerson"], limit: 5, offset: 10 });
		await contacts.list();

		expect(isSuccess(result) && result.data).toEqual([ADA]);
		expect(native.calls.map((message) => message.args)).toEqual([
			{ ids: ["A1B2:ABPerson"], limit: 5, offset: 10 },
			{},
		]);
	});

	test("search sends the query with what it matches by", async () => {
		let native = stubNative({ "contacts.search": { value: [ADA] } });
		STUB.native = native;
		let result = await contacts.search("ada");
		await contacts.search("+44 20 7946 0000", { by: "phone", limit: 3 });

		expect(isSuccess(result) && result.data).toEqual([ADA]);
		expect(native.calls.map((message) => message.args)).toEqual([
			{ query: "ada" },
			{ query: "+44 20 7946 0000", by: "phone", limit: 3 },
		]);
	});

	test("fields narrow the contact type and reach Swift", async () => {
		let native = stubNative({ "contacts.search": { value: [{ id: ADA.id, name: ADA.name }] } });
		STUB.native = native;
		let result = await contacts.search("ada", { fields: ["name"] });

		expect(native.calls[0]?.args).toEqual({ query: "ada", fields: ["name"] });
		if (isSuccess(result))
			expectTypeOf(result.data).toEqualTypeOf<{ id: string; name: string }[]>();
	});

	test("get sends the id and maps a deleted contact to not-found", async () => {
		let native = stubNative({ "contacts.get": { error: { code: "not-found" } } });
		STUB.native = native;
		let result = await contacts.get("gone", { fields: ["emails"] });

		expect(native.calls[0]?.args).toEqual({ id: "gone", fields: ["emails"] });
		expect(isFailure(result) && result.error.code).toBe("not-found");
	});

	test("select answers the picked contact", async () => {
		let native = stubNative({ "contacts.select": { value: ADA } });
		STUB.native = native;
		let result = await contacts.select({ fields: ["name", "emails"] });

		expect(native.calls[0]?.args).toEqual({ fields: ["name", "emails"] });
		expect(isSuccess(result) && result.data).toEqual(ADA);
	});

	test("select answers null when the user closes the picker", async () => {
		STUB.native = stubNative({ "contacts.select": { value: undefined } });
		let result = await contacts.select();

		expect(isSuccess(result) && result.data).toBeNull();
	});

	test("select fails with aborted when its signal already aborted", async () => {
		let native = stubNative({ "contacts.select": { value: ADA } });
		STUB.native = native;
		let result = await contacts.select({ signal: AbortSignal.abort() });

		expect(isFailure(result) && result.error.code).toBe("aborted");
		expect(native.calls).toEqual([]);
	});

	test("the contacts:change event is typed for on()", () => {
		expectTypeOf<DesktopEvents["contacts:change"]>().toEqualTypeOf<Record<string, never>>();
	});
});
