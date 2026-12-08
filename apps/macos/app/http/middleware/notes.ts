/**
 * Publishes the note list as `ctx.notes`, so a controller reads the same store the
 * router was built with and a test hands in its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Middleware } from "remix/router";

import { createContextKey } from "remix/router";

import type { NoteStore } from "~/app/models/notes";

declare module "@remix-run/fetch-router" {
	interface RequestContext {
		notes: NoteStore;
	}
}

/** The context key `ctx.notes` is stored under. */
export const Notes: { defaultValue?: NoteStore } = createContextKey<NoteStore>();

/** Where the store appears on the context. */
const NOTES_PROPERTY = { property: "notes" } as const;

/** Middleware that gives every request `store` as `ctx.notes`. */
export default function notes(
	store: NoteStore,
): Middleware<{ key: typeof Notes; value: NoteStore; property: "notes" }> {
	return (ctx, next) => {
		ctx.set(Notes, store, NOTES_PROPERTY);
		return next();
	};
}
