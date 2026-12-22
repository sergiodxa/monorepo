/**
 * Publishes `ctx.audit`, where a handler records what somebody did. It reads the client address,
 * the trace, the visit, the models and the log, so it runs after the middleware that publish them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Middleware } from "remix/router";

import { createContextKey } from "remix/router";

import type { AppContext } from "~/app/initializers/router";

import { AuditLog } from "~/app/services/audit-log";

/** Where the audit log lives on a request context. */
export const Audit = createContextKey<AuditLog>();

declare module "@remix-run/fetch-router" {
	interface RequestContext {
		/** Records what this request does, saved after it is answered. */
		audit: AuditLog;
	}
}

/** Publishes the audit log of the request about to run. */
export function audit(): Middleware {
	return (context, next) => {
		let ctx = context as AppContext;
		let log = new AuditLog({
			models: ctx.models,
			log: ctx.log,
			ip: ctx.ip?.toString() ?? null,
			userAgent: ctx.request.headers.get("user-agent"),
			traceId: ctx.trace.traceId,
			visitId: (subjectId) => ctx.visit.idFor(subjectId),
			adminId: () => ctx.subject.id,
		});
		ctx.set(Audit, log, { property: "audit" });
		return next();
	};
}
