/**
 * Who is being visited, and what their visitor may be offered. It is asked of the request in
 * progress, so the document can draw the visit's strip, and a page leave out a control, without
 * every page passing the visit along.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, wrap } from "@sdxc/result";
import { getContext } from "remix/middleware/async-context";
import { Auth } from "remix/middleware/auth";

import type { Viewer } from "~/app/http/middleware/auth";
import type { Permission } from "~/app/policies/permissions";
import type { VisitSession } from "~/app/services/support/visit";

import { covers } from "~/app/policies/permissions";

/**
 * The signed-in person of a support visit, `null` for anyone using the app as themselves. It
 * answers outside a request too, as `null`, so a layout can ask wherever it is rendered.
 */
export function getVisitedViewer(): (Viewer & { visit: VisitSession }) | null {
	let read = wrap(() => getContext().get(Auth) as { ok: boolean; identity?: Viewer } | undefined);
	if (isFailure(read) || !read.data?.ok || !read.data.identity?.visit) return null;
	return { ...read.data.identity, visit: read.data.identity.visit };
}

/**
 * Whether a page should offer what a permission covers. A reader is offered everything, so a
 * page asks this about each control and a visitor sees only the ones their visit can use.
 *
 * @param permission - What using the control takes.
 * @example offers("posts:write") ? <MarkAllRead /> : null;
 */
export function offers(permission: Permission): boolean {
	let visited = getVisitedViewer();
	return visited === null || covers(visited.visit.permissions, permission);
}
