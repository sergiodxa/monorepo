/**
 * Tests for the passkeys model: recording a use only against the counter it was checked
 * with, and the unique credential id refusing a second enrolment of one key.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RegisteredPasskey } from "@sdxc/passkey/server";

import { isFailure, unwrap } from "@sdxc/result";
import { beforeEach, describe, expect, test } from "vitest";

import type { AuthModels } from "~/app/models";

import { createTestModels } from "~/app/test/models";

const CREDENTIAL: RegisteredPasskey = {
	id: "credential-1",
	publicKey: "key",
	algorithm: -7,
	counter: 0,
	transports: ["internal"],
	aaguid: "00000000-0000-0000-0000-000000000000",
	attestation: "none",
	userVerified: true,
	syncable: true,
	backedUp: true,
};

let models: AuthModels;
let subjectId: string;

beforeEach(async () => {
	models = createTestModels().models;
	subjectId = unwrap(
		await models.subjects.create({
			email_address: "jane@example.com",
			display_name: "Jane",
			username: "jane",
			avatar: "",
			email_verified_at: Date.now(),
		}),
	).id;
});

describe("recordUse", () => {
	test("records once per read: a second use checked against the same counter loses", async () => {
		let passkey = unwrap(await models.passkeys.enrol(subjectId, CREDENTIAL, "Phone"));

		let outcomes = await Promise.all([
			models.passkeys.recordUse(passkey, 1, Date.now()),
			models.passkeys.recordUse(passkey, 1, Date.now()),
		]);

		expect(outcomes.filter(Boolean)).toHaveLength(1);
		expect((await models.passkeys.find(passkey.id))?.counter).toBe(1);
	});
});

describe("enrol", () => {
	test("refuses a credential id already enrolled", async () => {
		unwrap(await models.passkeys.enrol(subjectId, CREDENTIAL, "Phone"));

		expect(isFailure(await models.passkeys.enrol(subjectId, CREDENTIAL, "Again"))).toBe(true);
	});
});
