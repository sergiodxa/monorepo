/**
 * A crossed-out speaker beside the way into the options, so a player who hears nothing learns that
 * the volume is at zero and where to raise it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { css } from "remix/component";

import { SPEAKER } from "~/resources/art/menus/speaker";

import { PixelIcon, px } from "./pixel-icon";

namespace Muted {
	export interface Props {
		/** What it says to a screen reader. */
		label: string;
	}
}

/** Shows the speaker, with the gap after the text it follows. */
export function Muted(handle: Handle<Muted.Props>) {
	return () => (
		<span
			mix={css({
				display: "inline-block",
				marginInlineStart: px(6),
				marginBlock: px(-2),
				verticalAlign: "baseline",
			})}
		>
			<PixelIcon bitmap={SPEAKER} label={handle.props.label} />
		</span>
	);
}
