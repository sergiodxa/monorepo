/**
 * Writes down who did what. A request records through `ctx.audit`, which notes the time and where
 * it came from at once and saves the entry after the answer, so an entry never holds anybody up.
 * A job or a command awaits {@link saveAuditEvent}. An entry that cannot be saved is only logged.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, wrap } from "@sdxc/result";
import { waitUntil } from "cloudflare:workers";

import type { AuditAction, NewAuditEvent } from "~/app/models/audit-events";
import type { AuditContext } from "~/app/services/save-audit-event";

import { saveAuditEvent } from "~/app/services/save-audit-event";

/** What a request says about itself on every entry it records. */
interface AuditSource extends AuditContext {
	ip: string | null;
	userAgent: string | null;
	traceId: string;
	/** The visit somebody is on while they act, or `null` for a request that is on none. */
	visitId: (subjectId: string | null) => string | null;
	/** The signed-in person, read only for what an admin does. */
	adminId: () => string;
}

/** What an entry may add to its action and who did it. */
export type AuditExtra = Pick<NewAuditEvent, "outcome" | "subjectId" | "clientId" | "details">;

/**
 * Records what one request does, published as `ctx.audit`. Every method returns at once. Record
 * after the action went through, or once it was refused.
 */
export class AuditLog {
	readonly #source: AuditSource;

	constructor(source: AuditSource) {
		this.#source = source;
	}

	/**
	 * Something a person did to their own account.
	 *
	 * @example ctx.audit.person("password.changed", ctx.subject.id);
	 */
	person(action: AuditAction, subjectId: string, extra: Omit<AuditExtra, "subjectId"> = {}): void {
		this.#save({ ...extra, action, actorType: "person", actorId: subjectId, subjectId });
	}

	/**
	 * Something the signed-in admin did, to `subjectId`'s account when it was about somebody. Only
	 * where no guard published the signed-in person does `adminId` have to name them.
	 *
	 * @example ctx.audit.admin("client.updated", { clientId, details: { fields: ["name"] } });
	 */
	admin(action: AuditAction, extra: AuditExtra & { adminId?: string } = {}): void {
		let { adminId = this.#source.adminId(), ...event } = extra;
		this.#save({ ...event, action, actorType: "admin", actorId: adminId });
	}

	/**
	 * Something done by somebody who did not prove who they are, such as a wrong password. The
	 * account behind a typed `address` is looked up while saving, away from the answer.
	 *
	 * @example ctx.audit.stranger("sign_in.refused", { address, clientId, outcome: "refused" });
	 */
	stranger(action: AuditAction, extra: AuditExtra & { address?: string } = {}): void {
		let { address, ...event } = extra;
		this.#save({ ...event, action, actorType: "person" }, address);
	}

	/** Something this server did by itself. */
	system(action: AuditAction, extra: AuditExtra = {}): void {
		this.#save({ ...extra, action, actorType: "system" });
	}

	#save(event: Omit<NewAuditEvent, "at">, address?: string): void {
		let { ip, userAgent, traceId, models, log } = this.#source;
		let visitId = event.actorType === "system" ? null : this.#source.visitId(event.actorId ?? null);
		let entry = { ...event, at: Date.now(), ip, userAgent, traceId, visitId };

		let save = async () => {
			if (address) {
				let found = await wrap(
					async () => await models.subjects.findByEmailIgnoringCase(address.trim()),
				);
				if (!isFailure(found)) entry.subjectId = found.data?.id ?? null;
			}
			await saveAuditEvent({ models, log }, entry);
		};
		waitUntil(save());
	}
}
