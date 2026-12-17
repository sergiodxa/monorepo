/**
 * Pins the number each account has, since people write theirs down and read it out later.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { generateUUID } from "@sdxc/uuid/v7";
import { describe, expect, test } from "vitest";

import { accountNumber, readAccountNumber } from "~/app/services/account-number";

describe("accountNumber", () => {
	test("never changes for an account", () => {
		expect(accountNumber("20000000-0000-4000-8000-000000000001")).toBe("305-852-8830");
		expect(accountNumber("20000000-0000-4000-8000-000000000002")).toBe("361-859-7811");
	});

	test("is ten digits, whatever the id", () => {
		let numbers = Array.from({ length: 500 }, () => accountNumber(generateUUID()));

		expect(numbers.every((number) => /^\d{3}-\d{3}-\d{4}$/.test(number))).toBe(true);
		expect(new Set(numbers).size).toBe(500);
	});
});

describe("readAccountNumber", () => {
	test.each(["094-171-9670", "0941719670", "094 171 9670"])("reads %s", (typed) => {
		expect(readAccountNumber(typed)).toBe("094-171-9670");
	});

	test.each(["094-171", "094-171-96700", "jane-doe-1234", ""])("is none for %j", (typed) => {
		expect(readAccountNumber(typed)).toBeNull();
	});
});
