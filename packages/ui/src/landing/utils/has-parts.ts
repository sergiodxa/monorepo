/**
 * Tells a compound root whether a caller wrote any part into it, so a root that wraps its
 * optional parts in a row or a ruled line leaves that wrapper out entirely when none are
 * given, instead of drawing an empty, bordered box.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "@remix-run/component";

/**
 * Whether `children` holds anything to draw. `undefined`, `null`, booleans, empty strings and
 * lists made only of those (such as a map over no items) count as nothing.
 *
 * @param children The parts a caller wrote.
 * @returns `true` when at least one child would render.
 */
export function hasParts(children: RemixNode | undefined): boolean {
	if (children === undefined || children === null || typeof children === "boolean") return false;
	if (children === "") return false;
	if (Array.isArray(children)) return children.some((child) => hasParts(child));
	return true;
}
