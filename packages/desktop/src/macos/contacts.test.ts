/**
 * Tests for the contacts wrappers: the query and limit a search sends, the contact
 * shape answered, and a deleted contact's `not-found`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, test } from "vitest";

import type { NativeStub } from "../test.js";

import { stubNative } from "../test.js";

import * as contacts from "./contacts.js";

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

/** A contact as Swift sends it. */
const ADA: contacts.Contact = {
	id: "A1B2:ABPerson",
	name: "Ada Lovelace",
	givenName: "Ada",
	familyName: "Lovelace",
	nickname: "",
	organization: "Analytical Engines",
	jobTitle: "",
	emails: [{ label: "work", value: "ada@example.com" }],
	phones: [],
	addresses: [],
	birthday: "1815-12-10",
};

describe("contacts", () => {
	test("search sends the query and limit and answers the contacts", async () => {
		let native = stubNative({ "contacts.search": { value: [ADA] } });
		STUB.native = native;
		let result = await contacts.search("ada", { limit: 5 });
		await contacts.search("");

		expect(isSuccess(result) && result.data).toEqual([ADA]);
		expect(native.calls.map((message) => message.args)).toEqual([
			{ query: "ada", limit: 5 },
			{ query: "" },
		]);
	});

	test("get sends the id and maps a deleted contact to not-found", async () => {
		let native = stubNative({ "contacts.get": { error: { code: "not-found" } } });
		STUB.native = native;
		let result = await contacts.get("gone");

		expect(native.calls[0]?.args).toEqual({ id: "gone" });
		expect(isFailure(result) && result.error.code).toBe("not-found");
	});
});
