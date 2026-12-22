/**
 * The visit a browser is on, so the audit log can put together what one person did in one go. Its
 * id lives in a cookie of its own that ends 30 minutes after the last request, starts with the
 * first page somebody loads, and identifies nobody by itself.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Cookie } from "remix/cookie";
import type { Middleware } from "remix/router";

import { generateUUID } from "@sdxc/uuid/v4";
import { createCookie } from "remix/cookie";
import { createContextKey } from "remix/router";

/** Name of the signed cookie. Over HTTPS it is bound to this exact host. */
const VISIT_COOKIE_NAME = "auth:visit";

/** Seconds without a request that end a visit. */
const VISIT_IDLE_SECONDS = 60 * 30;

/** What separates the id from the person the visit belongs to. */
const SEPARATOR = ".";

/** Where the visit lives on a request context. */
const CurrentVisit = createContextKey<Visit>();

declare module "@remix-run/fetch-router" {
	interface RequestContext {
		/** The visit this browser is on. */
		visit: Visit;
	}
}

/** One browser's visit, which belongs to the first person who does something in it. */
export class Visit {
	#id: string | null;
	#owner: string | null;
	#ended = false;

	/** Reads the visit back from what its cookie held, or from nothing for a request without one. */
	constructor(value: string | null) {
		let [id = "", owner = ""] = (value ?? "").split(SEPARATOR);
		this.#id = id || null;
		this.#owner = owner || null;
	}

	/** Begins a visit that belongs to nobody yet. */
	static start(): Visit {
		return new Visit(generateUUID());
	}

	/**
	 * The visit something happens in, or `null` for a request that is on none. The first person to
	 * act makes it theirs, and somebody else acting in the same browser begins another.
	 *
	 * @param subjectId - Who is acting, or `null` when they have not proved who they are.
	 */
	idFor(subjectId: string | null): string | null {
		if (this.#id === null || subjectId === null) return this.#id;
		if (this.#owner !== null && this.#owner !== subjectId) this.#id = generateUUID();
		this.#owner = subjectId;
		return this.#id;
	}

	/** Ends it with this response, as signing out does. What this request records is still in it. */
	end(): void {
		this.#ended = true;
	}

	/** What the cookie has to hold after this request: nothing once the visit is over. */
	toString(): string {
		if (this.#ended || this.#id === null) return "";
		return this.#owner ? `${this.#id}${SEPARATOR}${this.#owner}` : this.#id;
	}
}

/** Creates the cookie a visit is kept in, signed so nobody can join someone else's. */
export function createVisitCookie(secret: string, secure: boolean): Cookie {
	return createCookie(secure ? `__Host-${VISIT_COOKIE_NAME}` : VISIT_COOKIE_NAME, {
		path: "/",
		maxAge: VISIT_IDLE_SECONDS,
		httpOnly: true,
		sameSite: "Lax",
		secure,
		secrets: [secret],
	});
}

/**
 * Publishes `ctx.visit`, starting one for a page load that has none, and writes the cookie when the
 * visit changed. Requests from servers carry no cookie and get none, so they are on no visit.
 *
 * @param cookie - Holds the visit. Something else renews it while it stays the same.
 */
export function visit(cookie: Cookie): Middleware {
	return async (ctx, next) => {
		let held = await cookie.parse(ctx.request.headers.get("Cookie"));
		let current = held || !isPageLoad(ctx.request) ? new Visit(held) : Visit.start();
		ctx.set(CurrentVisit, current, { property: "visit" });

		let response = await next();

		let value = current.toString();
		if (value === (held ?? "") || isPublic(response)) return response;

		let changed = new Response(response.body, response);
		let props = value === "" ? { maxAge: 0 } : undefined;
		changed.headers.append("Set-Cookie", await cookie.serialize(value, props));
		return changed;
	};
}

/** Whether a browser is asking for a page, which is what starts a visit. */
function isPageLoad(request: Request): boolean {
	return request.headers.get("Accept")?.includes("text/html") ?? false;
}

/** Whether a cache may hand this response to other people, as it may a picture opened by itself. */
function isPublic(response: Response): boolean {
	return response.headers.get("Cache-Control")?.includes("public") ?? false;
}
