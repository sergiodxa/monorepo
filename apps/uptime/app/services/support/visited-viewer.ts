/**
 * Who is being visited, for a layout that says so. It is asked of the request in progress, so
 * the document can draw the visit's strip on every page without each page passing it along.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { isFailure, wrap } from "@sdxc/result";

import type { Viewer } from "~/app/http/middleware/auth";
import type { VisitSession } from "~/app/services/support/visit";

import { getViewer } from "~/app/http/middleware/auth";

/**
 * The signed-in person of a support visit, `null` for anyone using the app as themselves. It
 * answers outside a request too, as `null`, so a layout can ask wherever it is rendered.
 */
export function getVisitedViewer(): (Viewer & { visit: VisitSession }) | null {
	let viewer = wrap(() => getViewer());
	if (isFailure(viewer) || !viewer.data?.visit) return null;
	return { ...viewer.data, visit: viewer.data.visit };
}
