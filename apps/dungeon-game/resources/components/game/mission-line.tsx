/**
 * What is left of the mission of a god, in one short line under the status, for as long as the character
 * is in the middle of it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { css } from "remix/component";

import { SAFE } from "~/app/services/play/page";

import { INK } from "./panel";
import { px } from "./pixel-icon";

/** The CSS pixels the pause button takes at the left of a screen held sideways. */
const PAUSE = 64;

/** The CSS pixels the map takes at most at the right of a phone. */
const MAP = 104;

namespace MissionLine {
	export interface Props {
		/** Whether the buttons lie over the game, with the one that pauses right under the status. */
		covered: boolean;
		children: RemixNode;
	}
}

/** Shows the line, clear of the map and of the pause button. */
export function MissionLine(handle: Handle<MissionLine.Props>) {
	return () => {
		let start = handle.props.covered ? PAUSE : 0;
		return (
			<p
				style={{
					insetInlineStart: `calc(${SAFE.left} + ${start}px + ${px(2)})`,
					maxInlineSize: `calc(100% - ${SAFE.left} - ${SAFE.right} - ${start + MAP}px - ${px(4)})`,
				}}
				mix={css({
					position: "absolute",
					insetBlockStart: `calc(${SAFE.top} + var(--status, 0px) + ${px(4)})`,
					boxSizing: "border-box",
					margin: "0",
					padding: `${px(2)} ${px(5)} ${px(3)}`,
					background: INK.window,
					color: INK.text,
					pointerEvents: "none",
				})}
			>
				{handle.props.children}
			</p>
		);
	};
}
