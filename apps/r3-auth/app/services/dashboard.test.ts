/**
 * Tests of the dashboard's facts against a real database: which things need attention, how days
 * are totalled, and that a day before counting began stays unknown.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { toMs } from "@sdxc/duration";
import { unwrap } from "@sdxc/result";
import { beforeEach, describe, expect, test } from "vitest";

import type { TestApp } from "~/app/test/http";
import type { Fixtures } from "~/app/test/seed";

import { dayOf } from "~/app/models/sign-in-days";
import {
	countNewPeople,
	DASHBOARD_DAYS,
	findAttention,
	rankApps,
	totalSignIns,
} from "~/app/services/dashboard";
import { createTestApp } from "~/app/test/http";
import { seed } from "~/app/test/seed";
import { AUTH_SERVER_CLIENT_ID } from "~/config/oidc";

const DAY = toMs("1 day");

let app: TestApp;
let fixtures: Fixtures;
let now: number;

beforeEach(async () => {
	app = await createTestApp();
	fixtures = await seed(app);
	now = Date.now();
});

describe("findAttention", () => {
	test("finds nothing on a server where all is well", async () => {
		expect(await findAttention(app.models, now)).toEqual([]);
	});

	test("finds a waiting reset and an authenticator locked by wrong codes", async () => {
		await app.models.twoStepResets.request(fixtures.subjectId, now);
		unwrap(
			await app.models.authenticators.create({
				subject_id: fixtures.subjectId,
				sealed_secret: "sealed",
				last_used_step: 1,
				last_used_at: now,
				failed_attempts: 5,
				locked_until: now + 60_000,
			}),
		);

		let found = await findAttention(app.models, now);

		expect(found.map((item) => item.kind)).toEqual(["reset", "locked"]);
		expect(await findAttention(app.models, now + 120_000)).toHaveLength(1);
	});

	test("finds an old secret only once its client uses another", async () => {
		let later = now + 91 * DAY;
		let secret = unwrap(await app.models.clientSecrets.issue(fixtures.clientId, "New server"));
		expect(await findAttention(app.models, later)).toEqual([]);

		await app.models.clientSecrets.recordUse(secret, later);

		let found = await findAttention(app.models, later);
		expect(found).toMatchObject([{ kind: "secret", client: { id: fixtures.clientId } }]);
		expect(found[0]).not.toMatchObject({ name: "New server" });
	});
});

describe("totalSignIns", () => {
	test("adds each way in up by day, and leaves the days before the first unknown", async () => {
		await app.models.signInDays.record("pwd", "accepted", now - 2 * DAY);
		await app.models.signInDays.record("email", "accepted", now);
		await app.models.signInDays.record("email", "accepted", now);
		await app.models.signInDays.record("pwd", "refused", now);

		let totals = await totalSignIns(app.models, now);

		expect(totals.accepted.slice(-4).map((day) => day.total)).toEqual([null, 1, 0, 2]);
		expect(totals.refused.slice(-4).map((day) => day.total)).toEqual([null, 0, 0, 1]);
		expect(totals.methods).toEqual([
			{ method: "email", accepted: 2, refused: 0 },
			{ method: "pwd", accepted: 1, refused: 1 },
		]);
	});

	test("counts every one of many sign-ins at once", async () => {
		await Promise.all(
			Array.from({ length: 20 }, () => app.models.signInDays.record("pop", "accepted", now)),
		);

		expect((await totalSignIns(app.models, now)).methods[0]?.accepted).toBe(20);
	});

	test("a month with no sign-in is zero once counting began before it", async () => {
		await app.models.signInDays.record("pwd", "accepted", now - 60 * DAY);

		let totals = await totalSignIns(app.models, now);

		expect(totals.accepted).toHaveLength(DASHBOARD_DAYS);
		expect(totals.accepted.every((day) => day.total === 0)).toBe(true);
	});
});

test("countNewPeople puts each account on the UTC day it was created", async () => {
	unwrap(
		await app.models.subjects.create({
			email_address: "old@example.com",
			display_name: "Old",
			username: "old",
			avatar: "",
			created_at: now - 3 * DAY,
		}),
	);

	let days = await countNewPeople(app.db, now);

	expect(days).toHaveLength(DASHBOARD_DAYS);
	expect(days.filter((day) => day.total)).toEqual([
		{ day: dayOf(now - 3 * DAY), total: 1 },
		{ day: dayOf(now), total: 1 },
	]);
});

test("rankApps counts the people of each app and leaves this server out", async () => {
	await app.models.grants.findOrCreate(fixtures.subjectId, fixtures.clientId);
	await app.models.grants.findOrCreate(fixtures.subjectId, AUTH_SERVER_CLIENT_ID);

	let apps = await rankApps(app.db, app.models);

	expect(apps.map(({ client, people }) => [client.id, people])).toEqual([[fixtures.clientId, 1]]);
});
