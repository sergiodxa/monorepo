/**
 * Confirms the person at the Mac with Touch ID, Optic ID or, when allowed, the account
 * password. The host remembers when the last check passed, so `maxAge` skips the prompt
 * for every window and the server alike, and `auth()` puts the check in front of routes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";
import type { Middleware, RequestContext } from "remix/router";

import { failure, isFailure } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v4";

import { NativeError, call } from "./call.js";

/** The biometric sensor `verify` can use now, `null` when none is enrolled or usable. */
export interface Availability {
	sensor: "touchID" | "opticID" | null;
}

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
	/** Closes the prompt when aborted, and `verify` fails with `cancelled`. */
	signal?: AbortSignal;
}

/**
 * Whether `verify` can use a sensor on this Mac right now, and which one.
 *
 * @example let { sensor } = (await auth.available()).data ?? { sensor: null };
 */
export async function available(): Promise<Result<Availability, NativeError>> {
	return call<Availability>("auth", "available");
}

/**
 * Asks the user to confirm with `reason` and succeeds once they pass, or at once when they
 * passed within `maxAge`. macOS shows the reason after "<App> is trying to", so write it as
 * the rest of that sentence. Fails with `cancelled`, `unavailable` (no sensor and no
 * password allowed) or `failed`.
 *
 * @example await auth.verify("show your private note", { password: true, maxAge: 300_000 });
 */
export async function verify(
	reason: string,
	options: VerifyOptions = {},
): Promise<Result<void, NativeError>> {
	let { signal, ...rest } = options;
	if (signal?.aborted) return failure(new NativeError("cancelled", "The check was aborted."));
	let id = generateUUID();
	let abort = () => void call("auth", "cancel", { id });
	signal?.addEventListener("abort", abort, { once: true });
	let verified = await call("auth", "verify", { reason, ...rest, id });
	signal?.removeEventListener("abort", abort);
	return verified;
}

/** When the user last passed `verify`, in milliseconds since the epoch, or `null` since launch or `forget`. */
export async function verifiedAt(): Promise<Result<number | null, NativeError>> {
	return call<number | null>("auth", "verifiedAt");
}

/** Forgets the last passed check, so the next `verify` prompts whatever its `maxAge`. */
export async function forget(): Promise<Result<void, NativeError>> {
	return call("auth", "forget");
}

/**
 * Whether the enrolled fingers or face changed since the previous call, so an app can ask
 * again or drop what it trusted. The first call records the enrollment and answers `false`.
 */
export async function changed(): Promise<Result<boolean, NativeError>> {
	return call<boolean>("auth", "changed");
}

/** What `auth()` asks with and answers when the user does not pass. */
export interface AuthMiddlewareOptions extends Omit<VerifyOptions, "signal"> {
	/** The prompt's reason, the rest of "<App> is trying to …". */
	reason: string;
	/**
	 * The response for a request whose check failed.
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
 * @example router.map(routes.vault, { middleware: [auth({ reason: "open your vault", maxAge: 300_000 })], … });
 */
export function auth(options: AuthMiddlewareOptions): Middleware {
	let { reason, onFailure = unauthorized, ...verifyOptions } = options;
	return async (context, next) => {
		let verified = await verify(reason, { ...verifyOptions, signal: context.request.signal });
		if (isFailure(verified)) return onFailure(context, verified.error);
		return next();
	};
}

/** The default answer to a failed check: 401 with the failure's code and message. */
function unauthorized(_context: RequestContext, error: NativeError): Response {
	return new Response(`${error.code}: ${error.message}`, {
		status: 401,
		headers: { "Content-Type": "text/plain; charset=utf-8" },
	});
}
