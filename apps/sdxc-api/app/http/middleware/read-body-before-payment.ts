/**
 * Reads the body of a request that carries a payment before the payment is collected.
 * Settling moves money, so a body that turns out too large or breaks off midway has to
 * be found out while refusing it is still free.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Middleware } from "remix/router";

import { PAYMENT_SIGNATURE } from "@sdxc/x402";

/**
 * Place it after the router's `bodyLimit()`, which bounds the read and answers `413`, and
 * ahead of the payment guard. Later steps get a request whose body is whole in memory; a
 * request without a payment signature passes through unread, since it is never charged.
 */
export const readBodyBeforePayment: Middleware = async (ctx, next) => {
	let { request } = ctx;
	if (request.body === null || !request.headers.has(PAYMENT_SIGNATURE)) return next();

	let body: ArrayBuffer;
	try {
		body = await request.arrayBuffer();
	} catch {
		return Response.json({ error: "unreadable_body" }, { status: 400 });
	}

	ctx.request = new Request(request.url, {
		method: request.method,
		headers: request.headers,
		signal: request.signal,
		body,
	});

	return next();
};
