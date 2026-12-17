/**
 * Publishes the service pictures are checked with as `ctx.mediaSafety`, so a form that takes
 * one asks it, and a test decides what it answers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { JobMiddleware } from "@sdxc/jobs";
import type { MediaSafety } from "@sdxc/media-safety";
import type { Middleware } from "remix/router";

import { createContextKey } from "remix/router";

/** Where the service lives on a request's or a job's context; `null` while it is off. */
export const CurrentMediaSafety = createContextKey<MediaSafety | null>();

declare module "@remix-run/fetch-router" {
	interface RequestContext {
		/** What pictures are checked with, or `null` while the check is off. */
		mediaSafety: MediaSafety | null;
	}
}

/**
 * Publishes the service to a request.
 *
 * @param source - Opens it, called per request so its secrets are read when one arrives.
 */
export function mediaSafety(source: () => MediaSafety | null): Middleware {
	return (ctx, next) => {
		ctx.set(CurrentMediaSafety, source(), { property: "mediaSafety" });
		return next();
	};
}

/**
 * Publishes the same service to a background job.
 *
 * @param source - Opens it, called per run.
 */
export function mediaSafetyForJobs(source: () => MediaSafety | null): JobMiddleware<{
	key: typeof CurrentMediaSafety;
	value: MediaSafety | null;
	property: "mediaSafety";
}> {
	return async (ctx, next) => {
		ctx.set(CurrentMediaSafety, source(), { property: "mediaSafety" });
		await next();
	};
}
