/**
 * Confirms the person at the Mac with Touch ID, Optic ID or, when allowed, the account
 * password. The host remembers each passed check by scope, so `maxAge` skips the prompt
 * for every window and the server alike, and `guard()` puts the check in front of routes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Middleware, RequestContext } from "@remix-run/fetch-router";
import type { Result } from "@sdxc/result";

import { isFailure, success } from "@sdxc/result";

import type { NativeError } from "./call.js";

import { call } from "./call.js";

/** A biometric sensor `verify` can prompt with. */
export type Sensor = "touchID" | "opticID";

/** How `verify` may confirm the user and when it may skip asking. */
export interface VerifyOptions {
	/**
	 * Lets the user type the account password instead of using a sensor, which also lets
	 * a Mac without Touch ID verify at all.
	 *
	 * @default false
	 */
	password?: boolean;
	/**
	 * Milliseconds a passed check stays good: within them `verify` succeeds without a
	 * prompt. Without it every call prompts.
	 */
	maxAge?: number;
	/**
	 * The name a pass is remembered under, so only a check with the same scope reuses it
	 * within `maxAge`. Share one scope between checks guarding the same thing.
	 *
	 * @default the reason
	 */
	scope?: string;
	/** Closes the prompt when aborted, and `verify` fails with `aborted`. */
	signal?: AbortSignal;
}

/**
 * The sensor enrolled on this Mac, or `null` when there is none. A sensor locked after too
 * many failed attempts still answers; `verify` then fails with `locked`.
 *
 * @example let sensor = unwrap(await auth.sensor(), () => null);
 */
export async function sensor(): Promise<Result<Sensor | null, NativeError>> {
	return call<Sensor | null>("auth", "sensor");
}

/**
 * Asks the user to confirm with `reason` and succeeds once they pass, or at once when a
 * check with the same scope passed within `maxAge`. macOS shows the reason after "<App> is
 * trying to", so write it as the rest of that sentence.
 *
 * A pass with `password` allowed satisfies only checks that allow the password too, and
 * an enrollment change since the last pass makes every check prompt. Fails with
 * `cancelled` (the user dismissed the prompt), `aborted` (the signal fired), `locked`
 * (the sensor is locked and the password is not allowed), `unavailable` or `failed`.
 *
 * @example await auth.verify("show your private note", { password: true, maxAge: 300_000 });
 */
export async function verify(
	reason: string,
	options: VerifyOptions = {},
): Promise<Result<void, NativeError>> {
	let { signal, scope = reason, ...rest } = options;
	return call("auth", "verify", { reason, scope, ...rest }, { signal });
}

/**
 * When a check with `scope` last passed, or `null` since launch or `forget`. A check
 * without its own scope is remembered under its reason.
 */
export async function verifiedAt(scope: string): Promise<Result<Date | null, NativeError>> {
	let at = await call<number | null>("auth", "verifiedAt", { scope });
	if (isFailure(at)) return at;
	return success(at.data === null ? null : new Date(at.data));
}

/**
 * Forgets the passes under `scope`, or every pass without one, so the next `verify`
 * prompts whatever its `maxAge`; a Lock menu item calls it with no scope.
 */
export async function forget(scope?: string): Promise<Result<void, NativeError>> {
	return call("auth", "forget", scope === undefined ? {} : { scope });
}

/**
 * Whether the enrolled fingers or face changed since the last passed check, kept across
 * launches, so an app can drop what that check unlocked. Answers `false` until a check
 * passes, and again once a check passes with the new enrollment.
 */
export async function hasChanged(): Promise<Result<boolean, NativeError>> {
	return call<boolean>("auth", "hasChanged");
}

/** What `guard()` asks with and answers when the user does not pass. */
export interface GuardOptions extends Omit<VerifyOptions, "signal"> {
	/** The prompt's reason, the rest of "<App> is trying to …". */
	reason: string;
	/**
	 * The response for a request whose check failed; a request that went away mid-check
	 * skips it, so a notice or redirect runs only for someone still waiting.
	 *
	 * @default a plain-text 401 naming the failure
	 */
	onFailure?: (context: RequestContext, error: NativeError) => Response | Promise<Response>;
}

/**
 * Middleware that runs `verify` before every request it guards, so navigating to a page
 * behind it prompts and a request that does not pass never reaches the handler. Pass
 * `maxAge` so a page's own follow-up requests reuse the check; leaving the page closes the
 * prompt, since the request's signal aborts it.
 *
 * @example router.map(routes.vault, lazy(load, [auth.guard({ reason: "open your vault", maxAge: 300_000 })]));
 */
export function guard(options: GuardOptions): Middleware {
	let { reason, onFailure = unauthorized, ...verifyOptions } = options;
	return async (context, next) => {
		let verified = await verify(reason, { ...verifyOptions, signal: context.request.signal });
		if (isFailure(verified) && verified.error.code === "aborted") return gone();
		if (isFailure(verified)) return onFailure(context, verified.error);
		return next();
	};
}

/** The answer for a request that went away during its check: nobody reads it. */
function gone(): Response {
	return new Response(null, { status: 499 });
}

/** The default answer to a failed check: 401 with the failure's code and message. */
function unauthorized(_context: RequestContext, error: NativeError): Response {
	return new Response(`${error.code}: ${error.message}`, {
		status: 401,
		headers: { "Content-Type": "text/plain; charset=utf-8" },
	});
}
