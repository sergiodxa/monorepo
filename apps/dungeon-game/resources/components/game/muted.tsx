/**
 * A crossed-out speaker beside the way into the options, so a player who hears nothing learns that
 * the volume is at zero and where to raise it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { css } from "remix/component";

import type { Grid } from "~/resources/art/sprite";

import { PixelIcon, px } from "./pixel-icon";

const SPEAKER: Grid = [
	"....oo........",
	"...oso........",
	"oooosoooo.ooo.",
	"ossssoorrorro.",
	"ossssooorrro..",
	"ossssoo.rrr...",
	"ossssooorrro..",
	"ossssoorrorro.",
	"oooosoooo.ooo.",
	"...oso........",
	"....oo........",
];

const PAINT = { o: "#0a0818", s: "#c8c4e4", r: "#ff6a5a" } as const;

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
			<PixelIcon grid={SPEAKER} palette={PAINT} label={handle.props.label} />
		</span>
	);
}
