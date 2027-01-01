/**
 * The space a separated row keeps around the mark it draws inside each item. An item that is
 * itself a flex row spaces that mark by its own gap, so the item states its gap and the row
 * takes it off, leaving every mark the same distance from what follows it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ElementProps, MixinDescriptor } from "@remix-run/component";

import { raw } from "@sdxc/u/general";

import type { CSSStyles } from "../../utils/css-styles.js";

/** Property an item states its own gap in; a row resets it so an outer item's gap stops there. */
const INNER_GAP = "--ui-blog-inner-gap";

/**
 * A flex item's column gap, stated so a separated row around it can take it off.
 *
 * @param gap A CSS length; an `em` resolves against the item's own font size.
 */
export function innerGap(gap: string): MixinDescriptor<Element, [styles: CSSStyles], ElementProps> {
	return raw({ columnGap: gap, [INNER_GAP]: gap });
}

/** Starts a separated row, whose items have no gap of their own until they state one. */
export function resetInnerGap(): MixinDescriptor<Element, [styles: CSSStyles], ElementProps> {
	return raw({ [INNER_GAP]: "0px" });
}

/**
 * The margin after a mark drawn as an item's `::before`, which leaves `gap` before the item's
 * content whether or not the item is a flex row.
 *
 * @param gap The space wanted, as a CSS length.
 */
export function gapAfterMark(gap: string): string {
	return `calc(${gap} - var(${INNER_GAP}, 0px))`;
}
