/**
 * What the admin dashboard is made of: the things that may need an administrator, and how many
 * people joined, which apps they use and how they signed in over the last {@link DASHBOARD_DAYS}
 * days. It answers with facts; the page words them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Database } from "remix/data-table";

import { toMs } from "@sdxc/duration";
import { gt, inList, notNull, sql } from "remix/data-table";

import type { AuthModels } from "~/app/models";
import type { CountedMethod } from "~/app/models/sign-in-days";
import type { SelectClient, SelectSubject } from "~/database/schema";

import { dayOf } from "~/app/models/sign-in-days";
import { AUTH_SERVER_CLIENT_ID } from "~/config/oidc";

/** How many days the charts cover, today included. */
export const DASHBOARD_DAYS = 30;

/** How long a secret goes unused before an app that has another one can likely drop it. */
export const IDLE_SECRET_DAYS = 90;

/** The most of each kind of thing that needs attention, newest concern first. */
const ATTENTION_LIMIT = 5;

/** How many apps and people the two lists name. */
const LIST_LIMIT = 5;

const DAY = toMs("1 day");

/** Something an administrator may want to look at. */
export type Attention =
	| { kind: "reset"; subject: SelectSubject; opensAt: number }
	| { kind: "passkey"; subject: SelectSubject; name: string }
	| { kind: "locked"; subject: SelectSubject; until: number }
	| { kind: "secret"; client: SelectClient; name: string };

/** One day of a chart; `null` is a day nothing was counted on yet. */
export interface DayTotal {
	day: string;
	total: number | null;
}

/** An app and how many people have opened it. */
export interface AppPeople {
	client: SelectClient;
	people: number;
}

/** One way in, with how often it worked and how often it was refused. */
export interface MethodTotal {
	method: CountedMethod;
	accepted: number;
	refused: number;
}

/** The last days up to `now`, oldest first. */
function lastDays(now: number): string[] {
	return Array.from({ length: DASHBOARD_DAYS }, (_, index) =>
		dayOf(now - (DASHBOARD_DAYS - 1 - index) * DAY),
	);
}

/** Everything that may need an administrator, the most urgent kind first. */
export async function findAttention(models: AuthModels, now: number): Promise<Attention[]> {
	let [resets, passkeys, locked, secrets] = await Promise.all([
		models.twoStepResets.waiting(now),
		models.passkeys
			.query()
			.where(notNull("suspended_at"))
			.orderBy("suspended_at", "desc")
			.limit(ATTENTION_LIMIT)
			.all(),
		models.authenticators
			.query()
			.where(gt("locked_until", now))
			.orderBy("locked_until", "desc")
			.limit(ATTENTION_LIMIT)
			.all(),
		models.clientSecrets.idle(now - IDLE_SECRET_DAYS * DAY, ATTENTION_LIMIT),
	]);

	let subjects = await subjectsById(
		models,
		[...passkeys, ...locked].map((row) => row.subject_id),
	);
	let clients = await clientsById(
		models,
		secrets.map((row) => row.client_id),
	);

	return [
		...resets
			.slice(0, ATTENTION_LIMIT)
			.flatMap((reset): Attention[] =>
				reset.subject ? [{ kind: "reset", subject: reset.subject, opensAt: reset.opens_at }] : [],
			),
		...passkeys.flatMap((passkey): Attention[] => {
			let subject = subjects.get(passkey.subject_id);
			return subject ? [{ kind: "passkey", subject, name: passkey.name }] : [];
		}),
		...locked.flatMap((row): Attention[] => {
			let subject = subjects.get(row.subject_id);
			return subject ? [{ kind: "locked", subject, until: row.locked_until ?? now }] : [];
		}),
		...secrets.flatMap((secret): Attention[] => {
			let client = clients.get(secret.client_id);
			return client ? [{ kind: "secret", client, name: secret.name }] : [];
		}),
	];
}

/** How many accounts were created on each of the last days. */
export async function countNewPeople(db: Database, now: number): Promise<DayTotal[]> {
	let days = lastDays(now);
	let { rows = [] } = await db.exec(sql`
		select date("created_at" / 1000, 'unixepoch') as "day", count(*) as "total"
		from "subjects"
		where "created_at" >= ${Date.parse(days[0]!)}
		group by "day"
	`);
	let totals = new Map(rows.map((row) => [String(row["day"]), Number(row["total"])]));
	return days.map((day) => ({ day, total: totals.get(day) ?? 0 }));
}

/** The apps most people have opened, leaving out this server's own account area. */
export async function rankApps(db: Database, models: AuthModels): Promise<AppPeople[]> {
	let { rows = [] } = await db.exec(sql`
		select "client_id", count(*) as "people"
		from "grants"
		where "client_id" <> ${AUTH_SERVER_CLIENT_ID}
		group by "client_id"
		order by "people" desc, "client_id" asc
		limit ${LIST_LIMIT}
	`);
	let clients = await clientsById(
		models,
		rows.map((row) => String(row["client_id"])),
	);
	return rows.flatMap((row) => {
		let client = clients.get(String(row["client_id"]));
		return client ? [{ client, people: Number(row["people"]) }] : [];
	});
}

/** The accounts created last, newest first. */
export function newestPeople(models: AuthModels): Promise<SelectSubject[]> {
	return models.subjects
		.query()
		.orderBy("created_at", "desc")
		.orderBy("id", "desc")
		.limit(LIST_LIMIT)
		.all();
}

/** How people signed in and were refused over the last days, by day and by way in. */
export interface SignInTotals {
	accepted: DayTotal[];
	refused: DayTotal[];
	/** Every way in used or refused, the most used first. */
	methods: MethodTotal[];
}

/** Totals the last days. A day before the first one counted is unknown, and any other is at least zero. */
export async function totalSignIns(models: AuthModels, now: number): Promise<SignInTotals> {
	let days = lastDays(now);
	let [rows, firstDay] = await Promise.all([
		models.signInDays.since(days[0]!),
		models.signInDays.firstDay(),
	]);

	let methods = new Map<CountedMethod, MethodTotal>();
	for (let { method, accepted, refused } of rows) {
		let total = methods.get(method) ?? { method, accepted: 0, refused: 0 };
		total.accepted += accepted;
		total.refused += refused;
		methods.set(method, total);
	}

	/** One outcome of every day, adding the ways in together. */
	function perDay(outcome: "accepted" | "refused"): DayTotal[] {
		return days.map((day) => {
			if (firstDay === null || day < firstDay) return { day, total: null };
			let total = 0;
			for (let row of rows) if (row.day === day) total += row[outcome];
			return { day, total };
		});
	}

	return {
		accepted: perDay("accepted"),
		refused: perDay("refused"),
		methods: [...methods.values()].sort((a, b) => b.accepted - a.accepted || b.refused - a.refused),
	};
}

/** Reads the rows `ids` name in one query, by id; with no ids there is nothing to ask for. */
async function byId<Row extends { id: string }>(
	ids: readonly string[],
	read: (ids: string[]) => Promise<Row[]>,
): Promise<Map<string, Row>> {
	if (ids.length === 0) return new Map();
	let rows = await read([...new Set(ids)]);
	return new Map(rows.map((row) => [row.id, row]));
}

/** The clients `ids` name, by id. */
function clientsById(models: AuthModels, ids: readonly string[]) {
	return byId(ids, (unique) => models.clients.query().where(inList("id", unique)).all());
}

/** The people `ids` name, by id. */
function subjectsById(models: AuthModels, ids: readonly string[]) {
	return byId(ids, (unique) => models.subjects.query().where(inList("id", unique)).all());
}
