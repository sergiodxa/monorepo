/**
 * Requests by an administrator to open one app as one person: waiting for an answer, allowed
 * for a day, or over. Every change is a single conditional update, so two answers sent at once
 * leave the first one standing, and an ended request stays as the record of what happened.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ModelRow } from "@sdxc/data-model";

import { createModel } from "@sdxc/data-model";
import { toMs } from "@sdxc/duration";
import { unwrap } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v7";
import { gt, isNull, notNull } from "remix/data-table";

import type { SelectClient, SelectSubject, SelectSupportRequest } from "~/database/schema";

import { supportAdmin, supportClient, supportRequests, supportSubject } from "~/database/schema";

/** How long a person has to answer. */
export const SUPPORT_ANSWER_TTL = toMs("3 days");

/** How long an allowed request can be opened for. */
export const SUPPORT_OPEN_TTL = toMs("1 day");

/** How long one visit lasts. */
export const SUPPORT_VISIT_TTL = toMs("1 hour");

/** A request with its app and both people, each `null` once its row is gone. */
export interface SupportRequestDetail extends SelectSupportRequest {
	client: SelectClient | null;
	admin: SelectSubject | null;
	subject: SelectSubject | null;
}

/** Where a request stands. `expired` covers one nobody answered and one whose day passed. */
export type SupportStatus = "waiting" | "allowed" | "declined" | "ended" | "expired";

/** Where a request stands at a given moment. */
export function supportStatus(request: SelectSupportRequest, now: number): SupportStatus {
	if (request.declined_at !== null) return "declined";
	if (request.ended_at !== null) return "ended";
	if (request.allowed_at === null) return request.answer_by > now ? "waiting" : "expired";
	return request.open_by !== null && request.open_by > now ? "allowed" : "expired";
}

export const SupportRequests = createModel(supportRequests, {
	generateId: generateUUID,

	scopes: {
		/** Requests still waiting for an answer that can be given. */
		waiting: (query) =>
			query
				.where(isNull("allowed_at"))
				.where(isNull("declined_at"))
				.where(isNull("ended_at"))
				.where(gt("answer_by", Date.now())),
		/** Requests that can be opened now. */
		allowed: (query) =>
			query.where(notNull("allowed_at")).where(isNull("ended_at")).where(gt("open_by", Date.now())),
	},

	methods: {
		/** A person's requests, newest first, for their account and for the admin area. */
		async findBySubjectId(subjectId: string): Promise<SupportRequestDetail[]> {
			return await this.query()
				.where({ subject_id: subjectId })
				.orderBy("created_at", "desc")
				.with({ client: supportClient, admin: supportAdmin, subject: supportSubject })
				.all();
		},

		/** The requests a person still has to answer, the one that closes first leading. */
		async findWaiting(subjectId: string): Promise<SupportRequestDetail[]> {
			return await this.waiting()
				.where({ subject_id: subjectId })
				.orderBy("answer_by", "asc")
				.with({ client: supportClient, admin: supportAdmin, subject: supportSubject })
				.all();
		},

		/** Ends every request about a person that could still be answered or opened. */
		async endBySubjectId(subjectId: string, now: number): Promise<void> {
			await this.query()
				.where({ subject_id: subjectId })
				.where(isNull("declined_at"))
				.where(isNull("ended_at"))
				.update({ ended_at: now });
		},

		/** One request with its app and both people. */
		async findDetail(id: string): Promise<SupportRequestDetail | null> {
			return await this.query()
				.where({ id })
				.with({ client: supportClient, admin: supportAdmin, subject: supportSubject })
				.first();
		},

		/** Starts the wait for an answer. */
		async ask(request: {
			subjectId: string;
			adminId: string;
			clientId: string;
			reason: string;
			/** The permissions asked for, separated by spaces. */
			scope: string;
		}): Promise<SelectSupportRequest> {
			return unwrap(
				await this.create({
					subject_id: request.subjectId,
					admin_id: request.adminId,
					client_id: request.clientId,
					reason: request.reason,
					scope: request.scope,
					answer_by: Date.now() + SUPPORT_ANSWER_TTL,
				}),
			);
		},

		/** Allows a waiting request of this person, answering whether one was waiting. */
		async allow(id: string, subjectId: string): Promise<boolean> {
			let now = Date.now();
			let { affectedRows } = await this.waiting()
				.where({ id, subject_id: subjectId })
				.update({ allowed_at: now, open_by: now + SUPPORT_OPEN_TTL });
			return affectedRows === 1;
		},

		/** Declines a waiting request of this person, answering whether one was waiting. */
		async decline(id: string, subjectId: string): Promise<boolean> {
			let { affectedRows } = await this.waiting()
				.where({ id, subject_id: subjectId })
				.update({ declined_at: Date.now() });
			return affectedRows === 1;
		},

		/** Ends a request for good, answering whether it was still open. */
		async end(id: string): Promise<boolean> {
			let { affectedRows } = await this.query()
				.where({ id })
				.where(isNull("ended_at"))
				.where(isNull("declined_at"))
				.update({ ended_at: Date.now() });
			return affectedRows === 1;
		},

		/** Records a visit, answering whether the request could still be opened. */
		async recordVisit(id: string): Promise<boolean> {
			let { affectedRows } = await this.allowed()
				.where({ id })
				.update({ last_opened_at: Date.now() });
			return affectedRows === 1;
		},

		/** The requests one administrator made that nobody ended or declined. */
		async openByAdmin(adminId: string): Promise<SelectSupportRequest[]> {
			return await this.query()
				.where({ admin_id: adminId })
				.where(isNull("ended_at"))
				.where(isNull("declined_at"))
				.all();
		},
	},
});

/** A support request, as reads return it. */
export type SupportRequest = ModelRow<typeof SupportRequests>;

export default SupportRequests;
