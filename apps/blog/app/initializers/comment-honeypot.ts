/**
 * The honeypot comment forms carry: a hidden trap and a signed render time, keyed off the
 * session secret under its own label. Its token refuses a comment sent within three seconds of
 * the form opening, which only a script manages, or more than a day after.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Honeypot } from "@sdxc/honeypot";

/** Seconds a reader needs at least between opening the form and sending it. */
export const COMMENT_MIN_SECONDS = 3;

/** Seconds a comment form stays valid. */
export const COMMENT_FORM_MAX_AGE = 60 * 60 * 24;

/**
 * The comment forms' honeypot, built from the session secret the Worker holds, so it needs no
 * secret of its own; the router builds it once per environment.
 *
 * @param sessionSecret The `COOKIE_SESSION_SECRET` binding.
 */
export function commentHoneypot(sessionSecret: string): Honeypot {
	return new Honeypot({
		secret: `honeypot:comments:${sessionSecret}`,
		minSeconds: COMMENT_MIN_SECONDS,
		maxAge: COMMENT_FORM_MAX_AGE,
	});
}
