/**
 * The name a record goes by in its list: one line on a wide screen, and two on a phone, where the
 * column is narrower and names that start alike need the room to be told apart.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { inlineBlock } from "@sdxc/u/layout";
import { maxIs } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";
import { lineClamp, overflowWrap, truncate, verticalAlign, whiteSpace } from "@sdxc/u/typography";

import { NARROW_TABLE } from "~/resources/views/shared/narrow-table";

namespace RecordName {
	export interface Props {
		/** Cut where its lines end, and shown in full as the title a pointer reveals. */
		text: string;
	}
}

/** The whole name stays in the markup, so a screen reader and the page's search still find it. */
export default function RecordName(handle: Handle<RecordName.Props>) {
	return () => {
		let { text } = handle.props;

		return (
			<span
				title={text}
				mix={[
					inlineBlock(),
					maxIs("32ch"),
					verticalAlign("bottom"),
					when(NARROW_TABLE, when("&:not(#\\#)", maxIs("100%"))),
				]}
			>
				<span
					mix={[
						inlineBlock(),
						maxIs("100%"),
						truncate(),
						verticalAlign("bottom"),
						when(
							NARROW_TABLE,
							when("&:not(#\\#)", [lineClamp(2), whiteSpace("normal"), overflowWrap("anywhere")]),
						),
					]}
				>
					{text}
				</span>
			</span>
		);
	};
}
