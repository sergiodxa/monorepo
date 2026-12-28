/**
 * A control of the start screen under its name.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { css } from "remix/component";

namespace Field {
	export interface Props {
		label: string;
		children: RemixNode;
	}
}

/** Renders the name of a control over it. */
export function Field(handle: Handle<Field.Props>) {
	return () => (
		<label
			mix={css({
				display: "grid",
				gap: "4px",
				fontSize: "13px",
				"& select, & input": {
					padding: "7px 10px",
					borderRadius: "6px",
					border: "1px solid color-mix(in srgb, var(--ink) 30%, transparent)",
					background: "var(--panel)",
				},
			})}
		>
			{handle.props.label}
			{handle.props.children}
		</label>
	);
}
