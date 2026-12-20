/**
 * Tests for the message catalogue: ids are well formed, and a message carries exactly the
 * parameters its entry lists, each a raw value of its kind.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { nonconformities } from "~/app/test/messages";

import type { Message } from "./messages";

import { MESSAGE_IDS, message } from "./messages";

describe("the message catalogue", () => {
	test("ids are dotted lowercase words, listed once", () => {
		for (let id of MESSAGE_IDS) expect(id).toMatch(/^[a-z]+(-[a-z]+)*(\.[a-z]+(-[a-z]+)*)+$/);
		expect(new Set(MESSAGE_IDS).size).toBe(MESSAGE_IDS.length);
	});

	test("a message built from the catalogue conforms, and a stray parameter does not", () => {
		let built = message("migration.arrived", { people: 4, kept: 120, region: 900 });
		let stray = {
			id: "migration.arrived",
			params: { people: 4, kept: "120" },
		} as unknown as Message;

		expect(nonconformities(built)).toEqual([]);
		expect(nonconformities(stray)).toEqual([
			"migration.arrived carries people,kept, not kept,people,region",
			'migration.arrived.kept holds "120", not a currency',
			"migration.arrived.region holds undefined, not a currency",
		]);
	});
});
