/**
 * The mirror a glyph drawn for left-to-right reading wears on a right-to-left page, for
 * arrows and chevrons that mean "forward", "back" or "opens onto what follows". Glyphs that
 * mean the same in both directions, such as play or up and down chevrons, go without it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ElementProps, MixinDescriptor } from "@remix-run/component";

import { raw } from "@sdxc/u/general";
import { when } from "@sdxc/u/state";

import type { CSSStyles } from "../utils/css-styles.js";

/**
 * Flips its host left to right under `:dir(rtl)` through the standalone `scale` property. A
 * `transform` on the same host turns inside the mirror, so a chevron that opens with
 * `transform: rotate(90deg)` points down in both directions. An inline host needs a box.
 *
 * @returns A `css()` mixin ready for the glyph's `mix` prop.
 * @example <ChevronRightIcon mix={[mirrorInRtl()]} />
 */
export function mirrorInRtl<Node extends Element = Element>(): MixinDescriptor<
	Node,
	[styles: CSSStyles],
	ElementProps
> {
	return when<Node>("&:dir(rtl)", raw<Node>({ scale: "-1 1" }));
}
