/**
 * The mark on the sign-in button this browser used last. It sits on the button's corner, so every
 * label stays centered and fits on a phone, and a screen reader hears it with the button's name.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { absolute } from "@sdxc/u/layout";
import { Badge } from "@sdxc/ui";

/** Renders the mark inside a `relative()` button, or nothing without a label. */
export default function LastUsedBadge(handle: Handle<{ label: string | null }>) {
	return () =>
		handle.props.label && (
			<Badge
				color="brand"
				variant="default"
				mix={[
					absolute(),
					raw({
						insetBlockStart: "-0.625rem",
						insetInlineEnd: "0.5rem",
						zIndex: "1",
						boxShadow: "0 0 0 2px var(--ui-surface-raised)",
					}),
				]}
			>
				{handle.props.label}
			</Badge>
		);
}
