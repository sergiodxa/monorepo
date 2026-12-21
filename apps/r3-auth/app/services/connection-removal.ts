/**
 * Taking another provider's account away from the person it signs in, from their own page or
 * from administration. Whoever does it, the person is told by email, so nobody loses a way in
 * without knowing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure } from "@sdxc/result";

import type { AppContext } from "~/app/initializers/router";
import type { SelectSubject } from "~/database/schema";

import emails from "~/app/emails";
import { providerName } from "~/config/providers";

/** Who took the account away, which decides what the email asks the person to do. */
export type RemovedBy = "owner" | "admin";

/**
 * Disconnects one of a person's accounts and tells them.
 *
 * @returns Whether it was theirs; an id of somebody else's connection changes nothing.
 */
export async function removeConnection(
	ctx: AppContext,
	subject: Pick<SelectSubject, "id" | "email_address">,
	connectionId: string,
	removedBy: RemovedBy,
): Promise<boolean> {
	let owned = await ctx.models.connections.findBySubjectId(subject.id);
	let target = owned.find((connection) => connection.id === connectionId);
	if (!target || !(await ctx.models.connections.disconnect(subject.id, connectionId))) {
		ctx.log.note("connection.not_found");
		return false;
	}

	ctx.log.note("connection.removed", { provider: target.provider, removed_by: removedBy });
	let details = { provider: target.provider };
	if (removedBy === "admin") {
		ctx.audit.admin("provider.disconnected", { subjectId: subject.id, details });
	} else {
		ctx.audit.person("provider.disconnected", subject.id, { details });
	}
	let queued = await ctx.email.queue(emails.connectionRemoved, {
		to: subject.email_address,
		props: { provider: providerName(target.provider), removedBy },
	});
	if (isFailure(queued)) {
		ctx.log.warn("connection.notice_not_queued", { error: queued.error.message });
	}
	return true;
}
