/**
 * The daily sweep: deletes sessions past their `expires_at`, unused AI tools, email codes whose
 * send budget has reset, changes of address nobody can undo and audit entries kept for 90 days.
 * It reports to the cron monitor that it still runs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createJobHandler } from "@sdxc/jobs";

import jobs from "~/app/jobs";

/**
 * Reads the expired ids first so the run's record reports what the sweep actually
 * removed, and records the counts alone. Everything else is swept on every run,
 * whether or not any session expired.
 */
export default createJobHandler(jobs.cleanExpiredSessions, async (ctx) => {
	let staleCodes = await ctx.models.emailCodes.deleteStale(Date.now());
	ctx.log.set({ email_codes: { deleted: staleCodes } });

	let settled = await ctx.models.emailChanges.deleteOver(Date.now());
	ctx.log.set({ email_changes: { deleted: settled } });

	let { affectedRows: unusedAgents } = await ctx.models.agentConnections.expired().delete();
	ctx.log.set({ agents: { deleted: unusedAgents } });

	let oldEntries = await ctx.models.auditEvents.deleteOver(Date.now());
	ctx.log.set({ audit_events: { deleted: oldEntries } });

	let expiredSessions = await ctx.models.sessions.expired().all();
	ctx.log.set({ sessions: { expired: expiredSessions.length } });

	if (expiredSessions.length === 0) return;

	let deletedCount = await ctx.models.sessions.deleteExpired();
	ctx.log.set({ sessions: { deleted: deletedCount } });
});
