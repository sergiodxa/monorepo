/**
 * Tests for the message catalogue: ids are well formed, and a message carries exactly the
 * parameters its entry lists, each a raw value of its kind.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createRandom } from "@sdxc/random";
import { isFailure } from "@sdxc/result";
import { describe, expect, test } from "vitest";

import { nonconformities } from "~/app/test/messages";
import { buildStarterUtilities, createSmallWorld, layoutStarterCity } from "~/app/test/simulation";

import type { Message } from "./messages";

import { randomCommand } from "./invariants";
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

	test("every refusal of a random command carries a catalogue message", () => {
		let sim = createSmallWorld({ seed: "messages" }, { trackChanges: false });
		buildStarterUtilities(sim, layoutStarterCity(sim));
		let random = createRandom("messages");
		let seen = new Set<string>();
		for (let attempt = 0; attempt < 400; attempt++) {
			let outcome = sim.preview(randomCommand(sim.world, random));
			if (!isFailure(outcome)) continue;
			seen.add(outcome.error.reason.id);
			expect(outcome.error.message).toBe(outcome.error.reason.id);
			expect(nonconformities(outcome.error.reason)).toEqual([]);
		}

		expect(seen.size).toBeGreaterThan(5);
	});
});
