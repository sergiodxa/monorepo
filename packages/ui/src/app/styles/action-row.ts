/**
 * The placement every settings-style action row shares: a button that acts at once sits at
 * the row's end, centred on the whole row, or under the text at its start, and a
 * narrow container always stacks it under the text.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ElementProps, MixinDescriptor } from "@remix-run/component";

import { raw } from "@sdxc/u/general";

import type { CSSStyles } from "../../utils/css-styles.js";

/** Container width from which an end-placed action leaves the stack for the row's end. */
const ACTION_ROW_MIN = "32rem";

/**
 * Where an action row's button sits on a wide container: `"end"` beside the
 * text, for a description of a line or two; `"below"` under the text, for a longer one or
 * one holding a list or warning.
 */
export type ActionPlacement = "end" | "below";

/**
 * Lays out an action row as a grid of its text block and its control: one column with the
 * control under the text at its start, and for `"end"` on a container at least 32rem wide,
 * the text taking the flexible width and the control its own at the end.
 *
 * @param containerName The container query name the row measures.
 * @param placement Where the control sits on a wide container.
 * @param gap The grid's row and column gap.
 * @returns A mixin for the row's grid element.
 * @example
 * <div mix={[actionRowGrid("ui-settings-card", "end", "0.5rem 1.5rem")]}>{text}{control}</div>
 */
export function actionRowGrid<Node extends Element = Element>(
	containerName: string,
	placement: ActionPlacement,
	gap: string,
): MixinDescriptor<Node, [styles: CSSStyles], ElementProps> {
	return raw<Node>({
		display: "grid",
		gap,
		alignItems: "start",
		justifyItems: "start",
		gridTemplateColumns: "minmax(0, 1fr)",
		...(placement === "end"
			? {
					[`@container ${containerName} (min-width: ${ACTION_ROW_MIN})`]: {
						gridTemplateColumns: "minmax(0, 1fr) auto",
					},
				}
			: {}),
	});
}
