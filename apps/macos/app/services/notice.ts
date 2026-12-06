/**
 * The one-time message a page shows after a button posts and redirects back: what a
 * native call did, or why it could not. The session flashes it, so a refresh drops it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Session } from "remix/session";

import { isSuccess, wrap } from "@sdxc/result";
import * as s from "remix/data-schema";

/** The session key the notice is flashed under. */
const NOTICE_KEY = "notice";

/** The stored shape, checked on read because a cookie from an older build may hold another. */
const STORED_NOTICE = s.object({
	title: s.string(),
	body: s.optional(s.string()),
	kind: s.enum_(["tip", "warning"]),
});

/** What happened, said above the page; `warning` marks a refusal or a failure. */
export interface Notice {
	title: string;
	body?: string;
	kind: "tip" | "warning";
}

/** Flashes `notice` for the next page this session loads. */
export function flashNotice(session: Session, notice: Notice): void {
	session.flash(NOTICE_KEY, JSON.stringify(notice));
}

/** The notice flashed by the last post, or `undefined` when there is none or it cannot be read. */
export function takeNotice(session: Session): Notice | undefined {
	let raw = session.get(NOTICE_KEY);
	if (typeof raw !== "string") return undefined;
	let parsed = wrap((): unknown => JSON.parse(raw));
	if (!isSuccess(parsed)) return undefined;
	let result = s.parseSafe(STORED_NOTICE, parsed.data);
	return result.success ? result.value : undefined;
}
