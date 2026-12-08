/**
 * Publishes the platform's own configured sender address as `ctx.platformSender`, the
 * same address the mail middleware's `from` was itself built from.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Address } from "@sdxc/mail";
import type { Middleware } from "remix/router";

import { createContextKey } from "remix/router";

export const PlatformSenderContext = createContextKey<Address>();

declare module "@remix-run/fetch-router" {
	interface RequestContext {
		/** The platform's own configured sender address, before any per-tenant override. */
		platformSender: Address;
	}
}

/**
 * Creates the middleware publishing a fixed platform sender address.
 *
 * @param address - The platform's own configured sender address.
 * @returns The middleware, for the tenant router's global chain.
 * @example
 * createRouter({ middleware: [platformSender(parseSenderAddress(env.EMAIL_FROM))] });
 */
export function platformSender(address: Address): Middleware {
	return (ctx, next) => {
		ctx.set(PlatformSenderContext, address, { property: "platformSender" });
		return next();
	};
}
