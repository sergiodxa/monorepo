/**
 * Words for whoever listens to the page, where everyone else sees a drawing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { css } from "remix/component";

namespace Unseen {
	export interface Props {
		children: RemixNode;
	}
}

/** Renders the words out of sight. */
export function Unseen(handle: Handle<Unseen.Props>) {
	return () => (
		<span
			mix={css({
				position: "absolute",
				inlineSize: "1px",
				blockSize: "1px",
				overflow: "hidden",
				clipPath: "inset(50%)",
				whiteSpace: "nowrap",
			})}
		>
			{handle.props.children}
		</span>
	);
}
