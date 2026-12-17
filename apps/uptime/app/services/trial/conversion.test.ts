/**
 * Tests `convertTrialWatches`, the sign-in-time claim that turns trial targets into real
 * monitors. The centerpiece is the worked example the window rule exists for: attempts on
 * days 0, 3 and 6, claimed in full on day 30 but only two of three by day 32 — the one pair
 * of outcomes that distinguishes a per-attempt window from a per-lead one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Database } from "remix/data-table";

import { Log } from "@sdxc/logger";
import { unwrap } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v4";
import { beforeEach, describe, expect, test } from "vitest";

import type { UptimeModels } from "~/app/models";
import type { MonitorStatus, SelectMonitor } from "~/database/schema";

import { trialConversionUrls } from "~/app/models/trial-conversions";
import {
	TRIAL_WATCH_CONVERSION_WINDOW_DAYS,
	TRIAL_WATCH_DURATION_DAYS,
} from "~/app/models/trial-watches";
import { convertTrialWatches } from "~/app/services/trial/conversion";
import { createSubscribedTeam } from "~/app/test/billing";
import { createTestDatabase } from "~/app/test/db";
import { bindModels } from "~/app/test/models";
import { monitorDailyStats, monitors, trialWatches, trialWatchResults } from "~/database/schema";

const MS_PER_HOUR = 60 * 60 * 1000;
const MS_PER_DAY = 24 * MS_PER_HOUR;

const EMAIL = "ada@example.com";
const TEAM_ID = "team-1";
const AUTHOR_ID = "user-1";

let db: Database;
let models: UptimeModels;

beforeEach(() => {
	db = createTestDatabase().db;
	models = bindModels(db);
});

/**
 * Makes every insert into `table` matching `when` fail, the way a write the database refuses
 * does, so a test reaches a failure path through real SQL.
 */
async function failInsertsInto(table: string, when = "1") {
	await db.exec(
		`CREATE TRIGGER fail_${table} BEFORE INSERT ON ${table} WHEN ${when}
		 BEGIN SELECT RAISE(ABORT, 'insert failed'); END`,
	);
}

/** Moves `table` out of the way so every read of it fails, as an unavailable database would. */
async function breakReadsOf(table: string) {
	await db.exec(`ALTER TABLE ${table} RENAME TO ${table}_unavailable`);
}

/** The lead a sign-in with {@link EMAIL} finds. */
async function createLead(email: string = EMAIL) {
	return unwrap(
		await models.leads.upsertByEmail({
			email,
			locale: "en",
			consented: false,
		}),
	);
}

/**
 * An attempt made `daysAgo` days ago, carrying the deadlines that attempt would have been
 * given at the time. Backdated after the fact because the deadlines are stamped from the
 * clock, and the whole rule under test is about how far in the past an attempt was made.
 */
async function attempt(leadId: string, url: string, daysAgo: number) {
	let startedAt = Date.now() - daysAgo * MS_PER_DAY;
	let watch = unwrap(await models.trialWatches.create({ lead_id: leadId, url }));

	await db.update(trialWatches, watch.id, {
		created_at: startedAt,
		expires_at: startedAt + TRIAL_WATCH_DURATION_DAYS * MS_PER_DAY,
		converts_until: startedAt + TRIAL_WATCH_CONVERSION_WINDOW_DAYS * MS_PER_DAY,
	});

	return watch.id;
}

/**
 * The worked example: attempts on URLs A, B and C made on days 0, 3 and 6, seeded as they
 * would look to someone signing in on `signInDay`. An hour is shaved off the elapsed time so
 * "day 30" lands inside the first attempt's window rather than exactly on its exclusive edge.
 */
async function threeAttempts(leadId: string, signInDay: number) {
	let first = signInDay - 1 / 24;

	return {
		a: await attempt(leadId, "https://a.example", first),
		b: await attempt(leadId, "https://b.example", first - 3),
		c: await attempt(leadId, "https://c.example", first - 6),
	};
}

/** Every monitor the conversion created, oldest first. */
async function created(): Promise<SelectMonitor[]> {
	return await db.findMany(monitors, { where: { team_id: TEAM_ID }, orderBy: ["url", "asc"] });
}

/** Converts for {@link EMAIL} into {@link TEAM_ID}, the way the sign-in path does. */
async function convert() {
	await convertTrialWatches(models, { email: EMAIL, teamId: TEAM_ID, authorId: AUTHOR_ID });
}

describe("the conversion window, per attempt", () => {
	test("signing in on day 30 claims all three attempts", async () => {
		let lead = await createLead();
		await threeAttempts(lead.id, 30);

		await convert();

		expect((await created()).map((monitor) => monitor.url)).toEqual([
			"https://a.example",
			"https://b.example",
			"https://c.example",
		]);
	});

	test("signing in on day 32 claims only the two attempts still inside their own window", async () => {
		let lead = await createLead();
		let { a } = await threeAttempts(lead.id, 32);

		await convert();

		expect((await created()).map((monitor) => monitor.url)).toEqual([
			"https://b.example",
			"https://c.example",
		]);

		let lapsed = await models.trialWatches.find(a);
		expect(lapsed?.converted_at).toBeNull();
		expect(lapsed?.converted_monitor_id).toBeNull();
	});

	test("claims nothing once every window has closed", async () => {
		let lead = await createLead();
		await threeAttempts(lead.id, 40);

		await convert();

		expect(await created()).toHaveLength(0);
	});

	test("claims nothing for an address that never left a lead", async () => {
		let other = await createLead("grace@example.com");
		await attempt(other.id, "https://grace.example", 1);

		await convert();

		expect(await created()).toHaveLength(0);
	});
});

/**
 * A lead is the person, not the string they typed, and sign-in must find them by the same
 * rule: matching the stored address exactly used to fail for exactly the people careful enough
 * to tag, who signed up as `hello@` but tried as `hello+test@`.
 */
describe("matching a subject to a lead", () => {
	async function convertAs(email: string) {
		await convertTrialWatches(models, { email, teamId: TEAM_ID, authorId: AUTHOR_ID });
	}

	test("claims the targets of an address that was tried with a tag", async () => {
		let lead = await createLead("hello+test@sergiodxa.com");
		await attempt(lead.id, "https://tagged.example", 1);

		await convertAs("hello@sergiodxa.com");

		expect((await created()).map((monitor) => monitor.url)).toEqual(["https://tagged.example"]);
	});

	test("claims them whatever case the subject's address arrives in", async () => {
		let lead = await createLead("hello@sergiodxa.com");
		await attempt(lead.id, "https://cased.example", 1);

		await convertAs("HELLO@SERGIODXA.COM");

		expect((await created()).map((monitor) => monitor.url)).toEqual(["https://cased.example"]);
	});

	/** A dotted local part names a different address, so it gets nothing. */
	test("does not hand one person's targets to a dotted variant of their address", async () => {
		let lead = await createLead("hello@gmail.com");
		await attempt(lead.id, "https://dotted.example", 1);

		await convertAs("he.llo@gmail.com");

		expect(await created()).toHaveLength(0);
	});
});

/**
 * The evidence a trial produced is the reason somebody subscribes, so the moment they pay is
 * the worst possible moment to lose it. The week of checks arrives on the monitor as daily
 * history and a current status, and the conversion itself still succeeds when carrying it fails.
 */
describe("the history a claimed target arrives with", () => {
	/**
	 * A check recorded at a fixed instant. Written straight to the table because
	 * `trialWatches.recordCheck` stamps `checked_at` from the clock, and every case here is about
	 * which past day a check falls in.
	 */
	async function recordAt(watchId: string, at: number, status: MonitorStatus, ms: number | null) {
		await db.create(
			trialWatchResults,
			{
				id: generateUUID(),
				trial_watch_id: watchId,
				status,
				response_time_ms: ms,
				checked_at: at,
			},
			{ touch: true },
		);
	}

	/** Hourly checks over `days`, ending an hour before now — one converted watch's whole life. */
	async function hourlyWeek(watchId: string, days: number, status: MonitorStatus = "up") {
		let end = Date.now() - MS_PER_HOUR;

		for (let hour = 0; hour < days * 24; hour++) {
			await recordAt(watchId, end - hour * MS_PER_HOUR, status, 150);
		}
	}

	/** The carried daily rows for a monitor, oldest first. */
	async function history(monitorId: string) {
		return await db.findMany(monitorDailyStats, {
			where: { monitor_id: monitorId },
			orderBy: ["date", "asc"],
		});
	}

	/**
	 * Seven days of hourly checks span eight calendar days unless they start exactly at midnight,
	 * so the count check is bounded rather than exact — what matters is that every day is present.
	 */
	test("carries a week of hourly checks as one daily row per day", async () => {
		let lead = await createLead();
		let watchId = await attempt(lead.id, "https://example.com", 1);
		await hourlyWeek(watchId, 7);

		await convert();

		let [monitor] = await created();
		let rows = await history(monitor?.id ?? "");

		expect(rows.length).toBeGreaterThanOrEqual(7);
		expect(rows.every((row) => row.total_checks > 0)).toBe(true);
		expect(rows.reduce((sum, row) => sum + row.total_checks, 0)).toBe(7 * 24);
		expect(rows.every((row) => row.status === "up")).toBe(true);
	});

	test("carries the last check as the monitor's current status, at the instant it ran", async () => {
		let lead = await createLead();
		let watchId = await attempt(lead.id, "https://example.com", 1);

		let lastCheckedAt = Date.now() - 2 * MS_PER_HOUR;
		await recordAt(watchId, lastCheckedAt - MS_PER_HOUR, "up", 120);
		await recordAt(watchId, lastCheckedAt, "down", null);

		await convert();

		let [monitor] = await created();
		expect(monitor?.last_status).toBe("down");
		expect(monitor?.last_checked_at).toBe(lastCheckedAt);
		expect(monitor?.last_response_time_ms).toBeNull();
	});

	/** A monitor reading "pending" is what the carry exists to prevent. */
	test("leaves a watch that never ran a check with no history and no status", async () => {
		let lead = await createLead();
		await attempt(lead.id, "https://example.com", 1);

		await convert();

		let [monitor] = await created();
		expect(await history(monitor?.id ?? "")).toHaveLength(0);
		expect(monitor?.last_checked_at).toBeNull();
	});

	test("a down day is carried as down, not smoothed away", async () => {
		let lead = await createLead();
		let watchId = await attempt(lead.id, "https://example.com", 1);
		await hourlyWeek(watchId, 2, "down");

		await convert();

		let [monitor] = await created();
		let rows = await history(monitor?.id ?? "");

		expect(rows.every((row) => row.status === "down")).toBe(true);
		expect(rows.every((row) => row.successful_checks === 0)).toBe(true);
	});

	/**
	 * The carry is a nicety on the one path a user cannot route around. A monitor with no
	 * history is a monitor; a sign-in that threw would cost somebody their account. The claim
	 * itself must still be spent, or the next sign-in mints a second monitor.
	 */
	test("still converts the target when carrying its history fails", async () => {
		let lead = await createLead();
		let watchId = await attempt(lead.id, "https://example.com", 1);
		await hourlyWeek(watchId, 1);

		await breakReadsOf("trial_watch_results");

		await convert();

		let [monitor] = await created();
		expect(monitor?.url).toBe("https://example.com");

		let watch = await models.trialWatches.find(watchId);
		expect(watch?.converted_monitor_id).toBe(monitor?.id ?? null);
	});
});

describe("what a claimed target becomes", () => {
	test("records which monitor the target became, which is what stops a second claim", async () => {
		let lead = await createLead();
		let watchId = await attempt(lead.id, "https://example.com", 1);

		await convert();

		let [monitor] = await created();
		let watch = await models.trialWatches.find(watchId);
		expect(watch?.converted_monitor_id).toBe(monitor?.id ?? null);
		expect(watch?.converted_at).not.toBeNull();
	});

	test("names the monitor after the host, without the www a person would not have typed", async () => {
		let lead = await createLead();
		await attempt(lead.id, "https://www.example.com/health", 1);

		await convert();

		expect((await created()).at(0)?.name).toBe("example.com");
	});

	test("waits for a subscription when the owner has none", async () => {
		let lead = await createLead();
		await attempt(lead.id, "https://example.com", 1);

		await convert();

		let [monitor] = await created();
		expect(monitor?.enabled_at).not.toBeNull();
		expect(monitor?.next_due_at).toBeNull();
	});

	test("arrives enabled and due for an owner who subscribes", async () => {
		await createSubscribedTeam(db, TEAM_ID, AUTHOR_ID);
		let lead = await createLead();
		await attempt(lead.id, "https://example.com", 1);

		await convert();

		let [monitor] = await created();
		expect(monitor?.enabled_at).not.toBeNull();
		expect(monitor?.next_due_at).not.toBeNull();
	});

	test("looks like one made in the create form, not one made from the table defaults", async () => {
		let lead = await createLead();
		await attempt(lead.id, "https://example.com", 1);

		await convert();

		let [monitor] = await created();
		expect(monitor?.interval_seconds).toBe(600);
		expect(monitor?.expected_status).toBe(200);
		expect(monitor?.method).toBe("HEAD");
		expect(monitor?.location_hint).toBe("wnam");
		expect(monitor?.author_id).toBe(AUTHOR_ID);
	});
});

describe("idempotency", () => {
	test("signing in twice creates the monitors once", async () => {
		let lead = await createLead();
		await threeAttempts(lead.id, 30);

		await convert();
		await convert();

		expect(await created()).toHaveLength(3);
	});

	test("an attempt made after the first sign-in is claimed by the second", async () => {
		let lead = await createLead();
		await attempt(lead.id, "https://first.example", 1);

		await convert();
		await attempt(lead.id, "https://second.example", 0);
		await convert();

		expect((await created()).map((monitor) => monitor.url)).toEqual([
			"https://first.example",
			"https://second.example",
		]);
	});
});

describe("the funnel record", () => {
	test("writes the snapshot the report is drawn from", async () => {
		let lead = await createLead();
		await threeAttempts(lead.id, 30);
		await models.leads.recordEmailSent(lead.id);
		await models.leads.recordEmailSent(lead.id);

		await convert();

		let record = await models.trialConversions.findBy({ owner_id: AUTHOR_ID });
		expect(record?.lead_created_at).toBe(lead.created_at);
		expect(record?.emails_sent).toBe(2);
		expect(record?.watch_count).toBe(3);
		expect(record?.paid_at).toBeNull();
		expect(trialConversionUrls(record ?? { urls: "[]" })).toEqual([
			"https://a.example",
			"https://b.example",
			"https://c.example",
		]);
	});

	/**
	 * Someone whose attempts all lapsed before they got around to signing up is still an
	 * account the free page produced, and leaving them out understates the one thing the
	 * report measures.
	 */
	test("records a signup even when there was nothing left to claim", async () => {
		let lead = await createLead();
		await threeAttempts(lead.id, 40);

		await convert();

		expect(await created()).toHaveLength(0);
		expect(await models.trialConversions.findBy({ owner_id: AUTHOR_ID })).not.toBeNull();
	});

	test("records nothing for an address that never left a lead", async () => {
		await convert();

		expect(await models.trialConversions.findBy({ owner_id: AUTHOR_ID })).toBeNull();
	});

	/**
	 * Conversion runs on every sign-in, and a converted lead keeps receiving digests for the
	 * rest of their seven days — so a second sign-in arrives carrying a higher email count and
	 * must not be allowed to rewrite the measurement taken at the first.
	 */
	test("a later sign-in does not move the signup date or the counts taken at the first", async () => {
		let lead = await createLead();
		await attempt(lead.id, "https://example.com", 1);
		await models.leads.recordEmailSent(lead.id);

		await convert();
		let first = await models.trialConversions.findBy({ owner_id: AUTHOR_ID });

		await models.leads.recordEmailSent(lead.id);
		await attempt(lead.id, "https://second.example", 0);
		await convert();

		let second = await models.trialConversions.findBy({ owner_id: AUTHOR_ID });
		expect(second?.id).toBe(first?.id ?? "");
		expect(second?.signed_up_at).toBe(first?.signed_up_at ?? 0);
		expect(second?.emails_sent).toBe(1);
		expect(second?.watch_count).toBe(1);
	});

	test("a payment already recorded survives every later sign-in", async () => {
		let lead = await createLead();
		await attempt(lead.id, "https://example.com", 1);
		await convert();

		let paidAt = Date.now() - MS_PER_DAY;
		await models.trialConversions.markPaid(AUTHOR_ID, paidAt);
		await convert();

		expect((await models.trialConversions.findBy({ owner_id: AUTHOR_ID }))?.paid_at).toBe(paidAt);
	});

	test("a failure recording it costs nobody their monitors", async () => {
		let lead = await createLead();
		await attempt(lead.id, "https://example.com", 1);
		await failInsertsInto("trial_conversions");

		await convert();

		expect(await created()).toHaveLength(1);
	});
});

/**
 * The `funnel.account_created` note, read off the record each sign-in's log emitted. The
 * snapshot above is the durable record; this is the per-account line a funnel query reads,
 * and the two have to agree about when an account was created exactly once.
 */
describe("the account-created funnel event", () => {
	let records: Record<string, unknown>[] = [];

	beforeEach(() => {
		records = [];
	});

	/** Runs one sign-in inside a log of its own and keeps the record it emitted. */
	async function signIn(body: () => Promise<void>): Promise<void> {
		await new Log({ kind: "request", sink: (record) => void records.push(record) }).run(body);
	}

	/** Every `funnel.account_created` note the recorded sign-ins emitted. */
	function events(): Record<string, unknown>[] {
		return records
			.flatMap((record) => (record.notes ?? []) as Log.Note[])
			.filter((note) => note.name === "funnel.account_created");
	}

	test("fires once with the counts and the campaign the sign-in carried", async () => {
		let lead = await createLead();
		await threeAttempts(lead.id, 30);
		await models.leads.recordEmailSent(lead.id);

		await signIn(() =>
			convertTrialWatches(models, {
				email: EMAIL,
				teamId: TEAM_ID,
				authorId: AUTHOR_ID,
				attribution: {
					landingPath: "/for/agencies",
					source: "outreach",
					campaign: "agencies-august",
				},
			}),
		);

		expect(events()).toHaveLength(1);
		expect(events()[0]).toMatchObject({
			ownerId: AUTHOR_ID,
			fromTrial: true,
			watchCount: 3,
			emailsSent: 1,
			source: "outreach",
			campaign: "agencies-august",
			landingPath: "/for/agencies",
		});
	});

	test("carries no address and no URL, only opaque ids and counts", async () => {
		let lead = await createLead();
		await attempt(lead.id, "https://secret.example/private/path?token=abc", 1);

		await signIn(convert);

		let [event] = events();
		expect(event).toBeDefined();
		for (let value of Object.values(event ?? {})) {
			if (typeof value !== "string") continue;
			expect(value).not.toContain(EMAIL);
			expect(value).not.toContain("secret.example");
		}
	});

	test("a second sign-in does not emit a second account", async () => {
		let lead = await createLead();
		await attempt(lead.id, "https://example.com", 1);

		await signIn(convert);
		await signIn(convert);

		expect(events()).toHaveLength(1);
	});

	test("an address that never left a lead emits nothing", async () => {
		await signIn(convert);

		expect(events()).toHaveLength(0);
	});
});

describe("never blocking sign-in", () => {
	test("swallows a failure in the lookup that decides whether there is anything to claim", async () => {
		let lead = await createLead();
		await attempt(lead.id, "https://example.com", 1);
		await breakReadsOf("leads");

		await expect(convert()).resolves.toBeUndefined();
	});

	test("swallows a failure while creating a monitor, leaving the attempt unclaimed", async () => {
		let lead = await createLead();
		let watchId = await attempt(lead.id, "https://example.com", 1);
		await failInsertsInto("monitors");

		await convert();

		expect((await models.trialWatches.find(watchId))?.converted_at).toBeNull();
	});

	test("one failing target does not cost the others their conversion", async () => {
		let lead = await createLead();
		await threeAttempts(lead.id, 30);
		await failInsertsInto("monitors", "NEW.url = 'https://a.example'");

		await convert();

		expect((await created()).map((monitor) => monitor.url)).toEqual([
			"https://b.example",
			"https://c.example",
		]);
	});
});
