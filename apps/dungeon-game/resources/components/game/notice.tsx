/**
 * A message over the game, in a small window of its own: what just happened, or what the button does
 * next to what is near.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { css } from "remix/component";

import { atMost } from "~/app/services/play/page";

import { Panel } from "./panel";

namespace Notice {
	export interface Props {
		children: RemixNode;
	}
}

/** Shows the message in the middle of the page's width, on a whole pixel so no letter is blurred. */
export function Notice(handle: Handle<Notice.Props>) {
	return () => (
		<div
			mix={css({
				position: "relative",
				insetInlineStart: "round(50vw, 1px)",
				inlineSize: "max-content",
				maxInlineSize: atMost(300),
				translate: "round(-50%, 1px) 0",
			})}
		>
			<Panel snug>{handle.props.children}</Panel>
		</div>
	);
}
