/**
 * A god beside what they say: their statue, in a place sunk into the window, lit from behind when what
 * they give is one of a kind.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { GodId } from "~/app/services/game/types";

import { GOD_STATUES } from "~/resources/art/gods";

import { INK } from "./panel";
import { PixelIcon, px } from "./pixel-icon";

namespace GodPortrait {
	export interface Props {
		god: GodId;
		/** Whether it glows. */
		isBright?: boolean;
	}
}

/** Shows the statue. The name of the god goes in the words beside it. */
export function GodPortrait(handle: Handle<GodPortrait.Props>) {
	return () => {
		let { god, isBright = false } = handle.props;
		let { grid, palette } = GOD_STATUES[god];
		return (
			<div
				style={{
					"--behind": isBright ? "radial-gradient(#b49cff, #5a3cb0 45%, #1c1450 75%)" : INK.well,
				}}
				mix={css({
					flex: "none",
					alignSelf: "start",
					padding: `${px(4)} ${px(3)}`,
					background: "var(--behind)",
					boxShadow: `inset ${px(1)} ${px(1)} 0 ${INK.seam}, inset ${px(-1)} ${px(-1)} 0 ${INK.row}`,
				})}
			>
				<PixelIcon grid={grid} palette={palette} />
			</div>
		);
	};
}
