/**
 * A slide kept at its own shape in a square box and in a wide one, with bars filling what is left.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { css } from "@remix-run/component";

import { Letterbox } from "./letterbox.js";

/** A slide whose text is sized from the surface, so it scales with the frame. */
function Slide(handle: Handle<{ ratio?: number }>) {
	return () => (
		<Letterbox ratio={handle.props.ratio}>
			<Letterbox.Surface
				mix={css({
					display: "grid",
					placeItems: "center",
					background: "#4f46e5",
					color: "white",
					fontSize: "12cqh",
				})}
			>
				Q3 review
			</Letterbox.Surface>
		</Letterbox>
	);
}

export default {
	squareBox: () => (
		<div mix={css({ maxInlineSize: "20rem", aspectRatio: 1 })}>
			<Slide />
		</div>
	),
	wideBox: () => (
		<div mix={css({ maxInlineSize: "36rem", blockSize: "10rem" })}>
			<Slide />
		</div>
	),
	portraitRatio: () => (
		<div mix={css({ maxInlineSize: "36rem", aspectRatio: "16 / 9" })}>
			<Slide ratio={3 / 4} />
		</div>
	),
} satisfies Stories;
