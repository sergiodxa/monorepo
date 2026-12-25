/**
 * The names of the parts a menu is divided in, with the open one lit. Picking another one changes a
 * field called `section`, which the page or the menu itself answers by showing that part.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { css } from "remix/component";

import { NARROW } from "~/app/services/play/page";

import { INK } from "./panel";
import { px } from "./pixel-icon";

namespace Tabs {
	export interface Props {
		label: string;
		sections: ReadonlyArray<{ id: string; name: string }>;
		value: string;
		/** Whether the screen opens with the focus here, on the part that is open. */
		autofocus?: boolean;
	}
}

/** Shows the names of the parts, side by side. Left and right move between them. */
export function Tabs(handle: Handle<Tabs.Props>) {
	return () => {
		let { autofocus = false, label, sections, value } = handle.props;
		return (
			<fieldset
				data-tabs
				aria-label={label}
				mix={css({
					display: "flex",
					gap: px(2),
					[NARROW]: { gap: px(1) },
					minInlineSize: "0",
					margin: "0",
					padding: "0",
					border: "0",
				})}
			>
				{sections.map((section) => (
					<label
						key={section.id}
						mix={css({
							position: "relative",
							flex: "1 0 auto",
							alignContent: "center",
							minBlockSize: "var(--finger, 0px)",
							padding: `${px(1)} ${px(5)} ${px(2)}`,
							background: INK.well,
							color: INK.quiet,
							textAlign: "center",
							cursor: "pointer",
							[NARROW]: { paddingInline: px(1) },
							"&:has(:checked)": {
								color: INK.gold,
								background: INK.row,
								boxShadow: `inset 0 ${px(-1)} 0 ${INK.gold}`,
							},
							"&:has(:focus)": { color: "#ffffff" },
						})}
					>
						<input
							type="radio"
							name="section"
							value={section.id}
							checked={section.id === value}
							autofocus={autofocus && section.id === value}
							mix={css({
								position: "absolute",
								inset: "0",
								inlineSize: "100%",
								blockSize: "100%",
								margin: "0",
								opacity: "0",
								cursor: "pointer",
							})}
						/>
						{section.name}
					</label>
				))}
			</fieldset>
		);
	};
}
