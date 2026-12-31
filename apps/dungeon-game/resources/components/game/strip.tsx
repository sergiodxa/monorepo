/**
 * One short line in a corner at the bottom of the page: what to press for something new, or what just
 * happened in the dungeon. It is kept low so it lies over the wall of a room, off its floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { css, ref } from "remix/component";

import type { Corner } from "~/app/services/play/clearing";

import { VOICE_FRAMES } from "~/resources/art/voices";

import { INK } from "./panel";
import { px } from "./pixel-icon";

/** The line around the words of the game itself, the same as around its notices. */
const GAME_LINE = VOICE_FRAMES.game.bitmap.colors["l"];

namespace Strip {
	export interface Props {
		/** Where it goes; null hides it, still taking its place, until a corner is free. */
		corner: Corner | null;
		/** Whether it tells of something that happened, which stands out more than a lesson. */
		loud?: boolean;
		/** Receives the element, whose size decides which corner has room for it. */
		onNode: (node: HTMLElement) => void;
		children: RemixNode;
	}
}

/** Shows the line. */
export function Strip(handle: Handle<Strip.Props>) {
	return () => {
		let { children, corner, loud = false, onNode } = handle.props;
		return (
			<div
				style={{
					marginInline: corner === "right" ? `auto ${px(2)}` : `${px(2)} auto`,
					visibility: corner === null ? "hidden" : "visible",
					color: loud ? INK.text : INK.quiet,
				}}
				mix={[
					css({
						boxSizing: "border-box",
						inlineSize: "max-content",
						maxInlineSize: `calc(100% - ${px(4)})`,
						padding: `${px(1)} ${px(4)} ${px(2)}`,
						border: `${px(1)} solid ${GAME_LINE}`,
						background: INK.window,
					}),
					ref((node: HTMLElement) => onNode(node)),
				]}
			>
				{children}
			</div>
		);
	};
}
