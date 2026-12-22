/**
 * What people, admins, commands and this server did, one row per action and kept for 90 days.
 * The admin audit pages read it, whole or for one person or app. Rows are only added, and
 * outlive the accounts and apps they name.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ModelRow } from "@sdxc/data-model";
import type { SqlStatement } from "remix/data-table";

import { createModel } from "@sdxc/data-model";
import { toMs } from "@sdxc/duration";
import { unwrap } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v7";
import { inList, lte, sql } from "remix/data-table";

import type { SelectAuditEvent } from "~/database/schema";

import { accountNumber, readAccountNumber } from "~/app/services/account-number";
import { auditEvents } from "~/database/schema";

/** How long an entry is kept. */
export const AUDIT_EVENT_TTL = toMs("90 days");

/** Everything that is recorded. Each one has a sentence under `admin.audit.sentences`. */
export const AUDIT_ACTIONS = [
	"sign_in.completed",
	"sign_in.refused",
	"sign_out.completed",
	"session.ended",
	"sessions.ended",
	"code.refused",
	"app.opened",
	"app.allowed",
	"app.disconnected",
	"account.created",
	"account.data_downloaded",
	"account.deletion_requested",
	"account.kept",
	"account.deleted",
	"profile.updated",
	"role.changed",
	"picture.refused",
	"email.verified",
	"email.changed",
	"email.change_undone",
	"backup_email.added",
	"backup_email.removed",
	"recovery.requested",
	"recovery.completed",
	"recovery.stopped",
	"password.added",
	"password.changed",
	"password.refused",
	"password.reset_requested",
	"password.reset",
	"passkey.added",
	"passkey.renamed",
	"passkey.removed",
	"passkey.suspended",
	"provider.connected",
	"provider.disconnected",
	"two_step.enabled",
	"two_step.disabled",
	"two_step.codes_replaced",
	"two_step.recovery_code_used",
	"two_step.reset_requested",
	"two_step.reset_cancelled",
	"two_step.reset",
	"ai_tool.allowed",
	"ai_tool.denied",
	"ai_tool.disconnected",
	"ai_tool.left",
	"ai_tool.stopped",
	"support.requested",
	"support.allowed",
	"support.declined",
	"support.ended",
	"support.visited",
	"client.created",
	"client.updated",
	"client.deleted",
	"client.secret_created",
	"client.secret_revoked",
	"client.scope_created",
	"client.scope_removed",
] as const;

/** The dot name of something that is recorded. */
export type AuditAction = (typeof AUDIT_ACTIONS)[number];

/** What else an entry says. Never a secret, and never a personal value such as an address. */
export interface AuditDetails {
	/** How a sign-in was proved: `email`, `pwd`, `pop`, `fed` or `otp`. */
	method?: string;
	/** Which fields an edit changed, by name and without their values. */
	fields?: string[];
	/** The sign-in service, by id. */
	provider?: string;
	/** The role somebody was given. */
	role?: string;
	/** The name of an app that was deleted, or of the secret an action was about. */
	name?: string;
	/** The permission an action was about. */
	scope?: string;
	/** What the AI tool called itself. */
	tool?: string;
	/** How many sessions ended. */
	count?: number;
}

/** An entry to add. What is left out is stored as unknown. */
export interface NewAuditEvent {
	action: AuditAction;
	/** When it happened, in epoch milliseconds. */
	at: number;
	actorType: SelectAuditEvent["actor_type"];
	outcome?: SelectAuditEvent["outcome"];
	actorId?: string | null;
	subjectId?: string | null;
	clientId?: string | null;
	details?: AuditDetails;
	ip?: string | null;
	userAgent?: string | null;
	traceId?: string | null;
	visitId?: string | null;
}

/** Which entries to read. Every condition that is given has to hold. */
export interface AuditFilter {
	/** One person: what they did, and what was done to their account. */
	subjectId?: string;
	/** A search over people, as the list of users takes it. A deleted one is found by number. */
	person?: string;
	/** Any of these apps. */
	clientIds?: readonly string[];
	/** One visit. */
	visitId?: string;
}

/** An entry, and whether the filter it was read with is about it. */
export interface AuditVisitEntry extends SelectAuditEvent {
	matched: boolean;
}

/** One visit, summed up from all of it. Whatever no browser did is alone in one of its own. */
export interface AuditVisit {
	id: string;
	/** What happened in it, oldest first: everything when it is short, or only the last of it. */
	entries: AuditVisitEntry[];
	total: number;
	refused: number;
	startedAt: number;
	endedAt: number;
	/** Who acted first in it, or `null` when nobody signed in. */
	ownerId: string | null;
	/** The app they signed in to first. */
	clientId: string | null;
	/** Where its latest entry came from. */
	ip_address: string | null;
	user_agent: string | null;
	/** Whether the filter is about only some of it. */
	mixed: boolean;
}

/** An entry with what its whole visit adds up to beside it. */
interface VisitRow extends AuditVisitEntry {
	visit_total: number;
	visit_refused: number;
	visit_start: number;
	visit_end: number;
	visit_owner: string | null;
	visit_client: string | null;
	visit_ip: string | null;
	visit_agent: string | null;
	visit_matched: number;
	visit_latest: string;
}

/** The longest visit that is read whole. */
const SHORT_VISIT = 10;

/** How many entries are read of a visit longer than that. */
const VISIT_EXCERPT = 5;

/** Some visits, and where the ones before them start. */
export interface AuditVisitPage {
	visits: AuditVisit[];
	/** What to ask for the visits after these with, or `null` when these are the oldest. */
	next: string | null;
}

/** The visit of an entry, written as the index on it is. */
const VISIT = sql`coalesce("visit_id", "id")`;

/** An entry's details, read back from its JSON. */
export function auditDetails(row: Pick<SelectAuditEvent, "details">): AuditDetails {
	return JSON.parse(row.details) as AuditDetails;
}

export const AuditEvents = createModel(auditEvents, {
	generateId: generateUUID,

	methods: {
		/** Adds an entry. */
		async record(event: NewAuditEvent): Promise<void> {
			unwrap(
				await this.create({
					created_at: event.at,
					action: event.action,
					outcome: event.outcome ?? "done",
					actor_type: event.actorType,
					actor_id: event.actorId ?? null,
					subject_id: event.subjectId ?? null,
					client_id: event.clientId ?? null,
					details: JSON.stringify(event.details ?? {}),
					ip_address: event.ip ?? null,
					user_agent: event.userAgent ?? null,
					trace_id: event.traceId ?? null,
					visit_id: event.visitId ?? null,
				}),
			);
		},

		/**
		 * Some of the visits with an entry the filter keeps, the one with the latest entry first.
		 * A long one comes with its last entries, those the filter keeps ahead of the others.
		 * Reading on `before` a visit's latest entry repeats and skips nothing while more is
		 * recorded, since whatever is new comes ahead of it.
		 *
		 * @param limit - How many visits to read at most.
		 * @param before - The `next` of the visits read last, or nothing for the latest ones.
		 */
		async visits(
			limit: number,
			filter: AuditFilter = {},
			before: string | null = null,
		): Promise<AuditVisitPage> {
			let older = before === null ? sql`1 = 1` : sql`max("id") < ${before}`;
			let matching = await this.matching(filter);
			let latest = sql`
				select ${VISIT} as "visit", max("id") as "visit_latest" from "audit_events"
				where ${VISIT} in (select ${VISIT} from "audit_events" where ${matching})
				group by "visit" having ${older}
				order by "visit_latest" desc limit ${limit + 1}
			`;
			let entries = sql`
				select "audit_events".*, (${matching}) as "matched", "page"."visit_latest", "page"."visit",
					case when "action" = 'sign_in.completed' then "client_id" end as "opened"
				from "audit_events" join (${latest}) as "page" on ${VISIT} = "page"."visit"
			`;
			let { rows } = await this.db.exec(sql`
				select * from (
					select *,
						count(*) over "whole" as "visit_total",
						sum("outcome" = 'refused') over "whole" as "visit_refused",
						sum("matched") over "whole" as "visit_matched",
						min("created_at") over "whole" as "visit_start",
						max("created_at") over "whole" as "visit_end",
						first_value("actor_id") over (
							partition by "visit" order by "actor_id" is null, "id"
						) as "visit_owner",
						first_value("opened") over (
							partition by "visit" order by "opened" is null, "id"
						) as "visit_client",
						first_value("ip_address") over "latest" as "visit_ip",
						first_value("user_agent") over "latest" as "visit_agent",
						row_number() over (
							partition by "visit" order by "matched" desc, "id" desc
						) as "place"
					from (${entries})
					window "whole" as (partition by "visit"),
						"latest" as (partition by "visit" order by "id" desc)
				)
				where "visit_total" <= ${SHORT_VISIT} or "place" <= ${VISIT_EXCERPT}
				order by "visit_latest" desc, "id" asc
			`);

			let visits = new Map<string, AuditVisit>();
			let latestIds: string[] = [];
			for (let row of (rows ?? []) as unknown as VisitRow[]) {
				let id = row.visit_id ?? row.id;
				let visit = visits.get(id);
				if (!visit) {
					visit = {
						id,
						entries: [],
						total: row.visit_total,
						refused: row.visit_refused,
						startedAt: row.visit_start,
						endedAt: row.visit_end,
						ownerId: row.visit_owner,
						clientId: row.visit_client,
						ip_address: row.visit_ip,
						user_agent: row.visit_agent,
						mixed: row.visit_matched < row.visit_total,
					};
					visits.set(id, visit);
					latestIds.push(row.visit_latest);
				}
				visit.entries.push({ ...row, matched: Boolean(row.matched) });
			}
			return {
				visits: [...visits.values()].slice(0, limit),
				next: visits.size > limit ? (latestIds[limit - 1] ?? null) : null,
			};
		},

		/**
		 * Part of what happened in one visit, oldest first.
		 *
		 * @param after - The last entry read before, or nothing to start from the first.
		 */
		async visitEntries(
			visitId: string,
			limit: number,
			after = "",
		): Promise<{ entries: AuditVisitEntry[]; next: string | null }> {
			let { rows } = await this.db.exec(sql`
				select *, 1 as "matched" from "audit_events"
				where ${VISIT} = ${visitId} and "id" > ${after}
				order by "id" asc limit ${limit + 1}
			`);
			let found = (rows ?? []) as unknown as AuditVisitEntry[];
			let entries = found.slice(0, limit);
			return { entries, next: found.length > limit ? (entries.at(-1)?.id ?? null) : null };
		},

		/** How many entries a filter keeps. */
		async countMatching(filter: AuditFilter = {}): Promise<number> {
			let { rows } = await this.db.exec(sql`
				select count(*) as "total" from "audit_events" where ${await this.matching(filter)}
			`);
			return Number(rows?.[0]?.["total"] ?? 0);
		},

		/**
		 * A filter as a condition. The search over people is a subquery, so one that matches
		 * hundreds of them still fits in the hundred values D1 takes per statement.
		 */
		async matching(filter: AuditFilter): Promise<SqlStatement> {
			let { subjectId, person, clientIds, visitId } = filter;
			let condition = sql`1 = 1`;
			if (visitId) condition = sql`${condition} and ${VISIT} = ${visitId}`;
			if (subjectId) {
				condition = sql`${condition} and ("subject_id" = ${subjectId} or "actor_id" = ${subjectId})`;
			}
			if (clientIds?.length) condition = sql`${condition} and "client_id" in ${clientIds}`;
			if (person) {
				let like = `%${person}%`;
				let ids = [person, ...(await this.numbered(person))];
				let people = sql`
					select "id" from "subjects"
					where "display_name" like ${like} or "username" like ${like}
						or "email_address" like ${like}
				`;
				condition = sql`${condition} and (
					"subject_id" in (${people}) or "actor_id" in (${people})
					or "subject_id" in ${ids} or "actor_id" in ${ids}
				)`;
			}
			return condition;
		},

		/**
		 * The ids with the account number a term is, deleted accounts included, and none when it is
		 * not one. Numbers are computed, so this reads the id of everyone who has an entry.
		 */
		async numbered(term: string): Promise<string[]> {
			let wanted = readAccountNumber(term);
			if (wanted === null) return [];
			let { rows } = await this.db.exec(sql`
				select "subject_id" as "id" from "audit_events" where "subject_id" is not null
				union select "actor_id" as "id" from "audit_events" where "actor_id" is not null
			`);
			return (rows ?? []).flatMap(({ id }) =>
				typeof id === "string" && accountNumber(id) === wanted ? [id] : [],
			);
		},

		/** Every entry about a person or by them, newest first, for the copy of their data. */
		async findBySubjectId(subjectId: string): Promise<SelectAuditEvent[]> {
			let { rows } = await this.db.exec(sql`
				select * from "audit_events" where ${await this.matching({ subjectId })}
				order by "id" desc
			`);
			return (rows ?? []) as unknown as SelectAuditEvent[];
		},

		/** The names deleted apps had, by id, from the entries of their deletion. */
		async deletedClientNames(clientIds: readonly string[]): Promise<Map<string, string>> {
			if (clientIds.length === 0) return new Map();
			let rows = await this.query()
				.where({ action: "client.deleted" satisfies AuditAction })
				.where(inList("client_id", [...clientIds]))
				.all();
			return new Map(
				rows.flatMap((row) => {
					let { name } = auditDetails(row);
					return row.client_id && name ? [[row.client_id, name] as const] : [];
				}),
			);
		},

		/**
		 * Clears where a deleted person's entries came from. An admin's own address stays on what
		 * the admin did to the account.
		 */
		async forget(subjectId: string): Promise<void> {
			await this.db.exec(sql`
				update "audit_events" set "ip_address" = null, "user_agent" = null
				where "actor_id" = ${subjectId} or ("subject_id" = ${subjectId} and "actor_id" is null)
			`);
		},

		/** Removes the entries kept long enough, answering how many went. */
		async deleteOver(now: number): Promise<number> {
			let over = this.query().where(lte("created_at", now - AUDIT_EVENT_TTL));
			return (await over.delete()).affectedRows;
		},
	},
});

/** An entry, as reads return it. */
export type AuditEvent = ModelRow<typeof AuditEvents>;

export default AuditEvents;
