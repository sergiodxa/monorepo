/**
 * One line of a customer's own text, such as a monitor's name or address, that ends in an
 * ellipsis once it is wider than a list column can spare. A list built with it keeps its status
 * and actions in view however long the longest name is.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { inlineBlock } from "@sdxc/u/layout";
import { truncate, verticalAlign } from "@sdxc/u/typography";

import { NARROW_TABLE, NARROW_TEXT_WIDTH } from "~/resources/views/shared/narrow-table";

/** Widest a line grows: room for a usual host name, and two of them beside a status fit a laptop. */
const MAX_WIDTH = "32ch";

namespace ClippedText {
	export interface Props {
		/** Shown up to the width above, and in full as the title a pointer reveals. */
		text: string;
	}
}

/** The whole text stays in the markup, so a screen reader and the page's search still find it. */
export default function ClippedText(handle: Handle<ClippedText.Props>) {
	return () => {
		let { text } = handle.props;

		return (
			<span
				title={text}
				mix={[
					inlineBlock(),
					raw({
						maxInlineSize: MAX_WIDTH,
						[NARROW_TABLE]: { maxInlineSize: `min(${MAX_WIDTH}, ${NARROW_TEXT_WIDTH})` },
					}),
					truncate(),
					verticalAlign("bottom"),
				]}
			>
				{text}
			</span>
		);
	};
}
