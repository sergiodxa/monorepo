/**
 * What is read while playing, in the size the player picked for it: everything inside measures its pixels by
 * that size, while the windows of the game keep theirs.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { css } from "remix/component";

import { EM, LINE } from "~/resources/art/true-type";

import { px } from "./pixel-icon";

namespace Spoken {
	export interface Props {
		children: RemixNode;
	}
}

/** Holds the words. It takes no place of its own on the page. */
export function Spoken(handle: Handle<Spoken.Props>) {
	return () => (
		<div
			style={{ "--pixel": "var(--words)" }}
			mix={css({
				display: "contents",
				fontSize: px(EM),
				lineHeight: px(LINE.above + LINE.below),
				textShadow: `${px(1)} ${px(1)} 0 #0a0818`,
			})}
		>
			{handle.props.children}
		</div>
	);
}
