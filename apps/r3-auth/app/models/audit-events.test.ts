/**
 * Tests of the audit log's own rules: how long an entry is kept, whose address is cleared with an
 * account, that a search matching many people stays one query, and how entries group by visit.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { unwrap } from "@sdxc/result";
import { beforeEach, expect, test } from "vitest";

import type { AuthModels } from "~/app/models";
import type { NewAuditEvent } from "~/app/models/audit-events";

import { AUDIT_EVENT_TTL, auditDetails } from "~/app/models/audit-events";
import { createTestModels } from "~/app/test/models";

const WINDOW = { limit: 10, offset: 0 };

let models: AuthModels;

beforeEach(() => {
	models = createTestModels().models;
});

/** Adds an entry with an address and a browser, changed by `event`. */
async function record(event: Partial<NewAuditEvent>): Promise<void> {
	await models.auditEvents.record({
		action: "app.opened",
		actorType: "person",
		at: Date.now(),
		ip: "203.0.113.7",
		userAgent: "A browser",
		...event,
	});
}

/** The names a page's entries were recorded with, by visit. */
async function visitNames(window: typeof WINDOW): Promise<(string | undefined)[][]> {
	let visits = await models.auditEvents.visits(window);
	return visits.map((visit) => visit.entries.map((entry) => auditDetails(entry).name));
}

test("entries go after 90 days", async () => {
	let now = Date.now();
	await record({ at: now - AUDIT_EVENT_TTL });
	await record({ at: now - AUDIT_EVENT_TTL + 1000 });

	expect(await models.auditEvents.deleteOver(now)).toBe(1);
	expect(await models.auditEvents.countMatching()).toBe(1);
});

test("forgetting a person clears their addresses and keeps an admin's", async () => {
	await record({ actorId: "ada", subjectId: "ada" });
	await record({ action: "sign_in.refused", subjectId: "ada" });
	await record({ action: "role.changed", actorType: "admin", actorId: "jane", subjectId: "ada" });
	await record({ actorId: "jane", subjectId: "jane" });

	await models.auditEvents.forget("ada");

	let visits = await models.auditEvents.visits(WINDOW);
	let rows = visits.flatMap((visit) => visit.entries);
	expect(rows.map((row) => row.ip_address)).toEqual(["203.0.113.7", "203.0.113.7", null, null]);
	expect(rows.map((row) => row.user_agent)).toEqual(["A browser", "A browser", null, null]);
});

test("a search that matches hundreds of people still finds their entries", async () => {
	for (let index = 0; index < 150; index++) {
		let { id } = unwrap(
			await models.subjects.create({
				email_address: `person-${index}@example.com`,
				display_name: `Person ${index}`,
				username: `person${index}`,
				avatar: "",
			}),
		);
		await record({ actorId: id, subjectId: id });
	}

	expect(await models.auditEvents.countMatching({ person: "person" })).toBe(150);
	let { values } = await models.auditEvents.matching({ person: "person" });
	expect(values.length).toBeLessThan(100);
});

test("pages are newest first", async () => {
	for (let name of ["first", "second", "third"]) await record({ details: { name } });

	expect(await visitNames({ limit: 2, offset: 1 })).toEqual([["second"], ["first"]]);
});

test("a page counts visits, each whole and placed by its latest entry", async () => {
	await record({ visitId: "long", details: { name: "a" } });
	await record({ details: { name: "alone" } });
	await record({ visitId: "short", details: { name: "b" } });
	await record({ visitId: "long", details: { name: "c" } });

	expect(await models.auditEvents.countVisits()).toBe(3);
	expect(await visitNames({ limit: 2, offset: 0 })).toEqual([["a", "c"], ["b"]]);
	expect(await visitNames({ limit: 2, offset: 2 })).toEqual([["alone"]]);
});

test("a filter keeps the whole visit and says which entries it is about", async () => {
	await record({ visitId: "jane", actorId: "jane", subjectId: "jane" });
	await record({ visitId: "jane", actorType: "admin", actorId: "jane", subjectId: "ada" });
	await record({ actorId: "grace", subjectId: "grace" });

	let filter = { subjectId: "ada" };
	let visits = await models.auditEvents.visits(WINDOW, filter);
	expect(visits.map((visit) => visit.entries.map((entry) => entry.matched))).toEqual([
		[false, true],
	]);
	expect(await models.auditEvents.countVisits(filter)).toBe(1);
	expect(await models.auditEvents.countMatching(filter)).toBe(1);
});
