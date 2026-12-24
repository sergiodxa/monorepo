/**
 * Router middleware that caps how large a request body may be, so a handler that reads one
 * whole holds a bounded amount of memory. An oversized body is answered `413`, whether the
 * request declares its length or streams without one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Middleware, RequestContext } from "@remix-run/fetch-router";

import { declaredLength, limitBody, release } from "@sdxc/outbound";

import { text } from "../response.js";
import { PayloadTooLarge } from "../status-code.js";

/** How one registration of {@link bodyLimit} behaves. */
export interface BodyLimitOptions {
	/**
	 * The most bytes a body may carry; one of exactly this size passes. A function picks the limit
	 * per request, which is how a router lets one route take more than the rest.
	 */
	maxBytes: number | ((context: RequestContext) => number);
	/**
	 * Builds the answer to an oversized body, for an API with its own error format.
	 * @default A plain text `413`
	 */
	refuse?: (context: RequestContext) => Response;
}

/** The answer for an app that brings no error format of its own. */
function refuseInText(): Response {
	return text(PayloadTooLarge.statusText, PayloadTooLarge);
}

/**
 * Creates the middleware. Place it ahead of everything that reads the body. Limits nest and the
 * smallest wins, so one on a route lowers the router's; raise a route's with a `maxBytes`
 * function on the router, which decides before a declared length is refused.
 *
 * @param options - The limit, and how to answer a body over it.
 * @returns A middleware that hands later steps a request whose body is capped.
 * @example createRouter({ middleware: [bodyLimit({ maxBytes: 1024 * 1024 }), formData()] })
 * @example lazy(() => import("./controllers/hook"), [bodyLimit({ maxBytes: 16 * 1024 })])
 */
export function bodyLimit(options: BodyLimitOptions): Middleware {
	let refuse = options.refuse ?? refuseInText;

	return async function bodyLimitMiddleware(context, next) {
		let { request } = context;
		if (request.body === null) return next();

		let maxBytes =
			typeof options.maxBytes === "function" ? options.maxBytes(context) : options.maxBytes;

		if ((declaredLength(request) ?? 0) > maxBytes) return refuse(context);

		/** A body an earlier step already read is whole in memory, with nothing left to count. */
		if (request.bodyUsed || request.body.locked) return next();

		let exceeded = false;
		context.request = limitBody(request, {
			maxBytes,
			onTooLarge() {
				exceeded = true;
			},
		});

		let response: Response;
		try {
			response = await next();
		} catch (error) {
			if (exceeded) return refuse(context);
			throw error;
		}

		if (!exceeded) return response;

		release(response.body);
		return refuse(context);
	};
}
