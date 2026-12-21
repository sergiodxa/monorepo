/**
 * Saves one audit entry, for a job or a command to await. Requests record through `ctx.audit`,
 * which saves after the answer.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Log } from "@sdxc/logger";

import { isFailure, wrap } from "@sdxc/result";

import type { AuthModels } from "~/app/models";
import type { NewAuditEvent } from "~/app/models/audit-events";

/** What saving an entry needs, which a request, a job and a command all have. */
export interface AuditContext {
	models: AuthModels;
	log: Log | undefined;
}

/** Saves one entry. A failure is logged and goes no further. */
export async function saveAuditEvent(
	{ models, log }: AuditContext,
	event: Omit<NewAuditEvent, "at"> & { at?: number },
): Promise<void> {
	let saved = await wrap(
		async () => await models.auditEvents.record({ ...event, at: event.at ?? Date.now() }),
	);
	if (isFailure(saved)) {
		log?.warn("audit.not_saved", { action: event.action, error: saved.error.message });
	}
}
