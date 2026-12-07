/**
 * The one-time message a page shows after a button posts and redirects back: what a
 * native call did, or why it could not. The session flashes it, so a refresh drops it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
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

/** The message key for each native error code a notice can explain; any other code reads as `failed`. */
const ERROR_KEYS = {
	unavailable: "errors.unavailable",
	unsupported: "errors.unsupported",
	undeclared: "errors.undeclared",
	denied: "errors.denied",
	invalid: "errors.invalid",
	"not-found": "errors.notFound",
	busy: "errors.busy",
	timeout: "errors.timeout",
	aborted: "errors.aborted",
	cancelled: "errors.cancelled",
} as const;

/**
 * Why a call failed, in the reader's language: the error's `code` picks the message, so the
 * English text macOS or the bridge wrote never reaches the page.
 */
export function errorText(t: I18n["t"], error: Error): string {
	let code = "code" in error && typeof error.code === "string" ? error.code : "failed";
	return t(code in ERROR_KEYS ? ERROR_KEYS[code as keyof typeof ERROR_KEYS] : "errors.failed");
}

/** A refusal or failure as a notice: `title` says what didn't happen, the body says why. */
export function failureNotice(t: I18n["t"], title: string, error: Error): Notice {
	return { kind: "warning", title, body: errorText(t, error) };
}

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
