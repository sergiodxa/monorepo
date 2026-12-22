/**
 * The one-time note that a team just created its only HTTP monitor and its first check is on
 * the way. The create action leaves it in the session and the monitor's page takes it, so the
 * page celebrates that first check once, on the visit the redirect leads to.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Session } from "remix/session";

/** The session flash holding the id of the monitor whose first check is on the way. */
const FIRST_MONITOR_FLASH = "firstMonitor";

/** What the create action knows once the monitor exists. */
export interface CreatedMonitor {
	monitorId: string;
	/** Whether the first check was queued; a team that can't run checks never gets a result. */
	queued: boolean;
	/** The team's HTTP monitors, this one included. */
	monitorCount: number;
}

/**
 * Leaves the note for the next request when the monitor is the team's only one and its check is
 * on the way. Deleting that monitor and creating another counts as a first one again.
 */
export function flashFirstMonitor(session: Session | undefined, created: CreatedMonitor): void {
	if (!created.queued || created.monitorCount !== 1) return;
	session?.flash(FIRST_MONITOR_FLASH, created.monitorId);
}

/**
 * Whether this request is the visit right after `monitorId` was created as the team's first. The
 * session drops the note with this request, so a reload or another monitor's page reads `false`.
 */
export function isFirstMonitorVisit(session: Session | undefined, monitorId: string): boolean {
	return session?.get(FIRST_MONITOR_FLASH) === monitorId;
}
