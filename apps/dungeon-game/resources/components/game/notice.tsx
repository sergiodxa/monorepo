/**
 * A message over the game, in a small window of its own: what just happened, or what the button does
 * next to what is near.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { css } from "remix/component";

import { INK, Panel } from "./panel";
import { px } from "./pixel-icon";

namespace Notice {
	export interface Props {
		/** Whether it only helps, so it is a plain strip instead of a window. */
		quiet?: boolean;
		children: RemixNode;
	}
}

/** Shows the message in the middle of the page's width, on a whole pixel so no letter is blurred. */
export function Notice(handle: Handle<Notice.Props>) {
	return () => {
		let { children, quiet = false } = handle.props;
		return (
			<div
				style={{ maxInlineSize: quiet ? `calc(100vw - ${px(8)})` : px(300) }}
				mix={css({
					position: "relative",
					insetInlineStart: "round(50vw, 1px)",
					inlineSize: "max-content",
					translate: "round(-50%, 1px) 0",
				})}
			>
				{quiet ? (
					<div
						mix={css({
							marginBlockStart: px(2),
							padding: `${px(2)} ${px(5)} ${px(3)}`,
							background: INK.window,
							color: INK.quiet,
						})}
					>
						{children}
					</div>
				) : (
					<Panel snug>{children}</Panel>
				)}
			</div>
		);
	};
}
