/**
 * A message over the game, in a small window of its own: what just happened, or what the button does
 * next to what is near.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { css } from "remix/component";

import type { Voice } from "~/resources/art/voices";

import { atMost } from "~/app/services/play/page";

import { Panel } from "./panel";

namespace Notice {
	export interface Props {
		/** The pixels it leaves free on each side of the page, where the thumbs hold the controls. */
		margin?: number;
		/** Whose words it holds. */
		voice?: Voice;
		children: RemixNode;
	}
}

/** Shows the message in the middle of the page's width, on a whole pixel so no letter is blurred. */
export function Notice(handle: Handle<Notice.Props>) {
	return () => {
		let { children, margin = 0, voice = "game" } = handle.props;
		return (
			<div
				style={{ maxInlineSize: `min(${atMost(300)}, 100vw - ${margin * 2}px)` }}
				mix={css({
					position: "relative",
					insetInlineStart: "round(50vw, 1px)",
					inlineSize: "max-content",
					translate: "round(-50%, 1px) 0",
				})}
			>
				<Panel snug voice={voice}>
					{children}
				</Panel>
			</div>
		);
	};
}
