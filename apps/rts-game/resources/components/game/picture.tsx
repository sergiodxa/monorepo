/**
 * The picture of something of a pack, or the first letters of its name when it has none.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { css } from "remix/component";

namespace Picture {
	export interface Props {
		icon: string | null;
		name: string;
	}
}

/** Renders the picture as large as its place. */
export function Picture(handle: Handle<Picture.Props>) {
	return () => {
		let { icon, name } = handle.props;
		if (icon !== null) {
			return (
				<img
					src={icon}
					alt=""
					draggable={false}
					mix={css({
						display: "block",
						inlineSize: "100%",
						blockSize: "100%",
						objectFit: "contain",
						padding: "4px",
						boxSizing: "border-box",
						pointerEvents: "none",
					})}
				/>
			);
		}
		return (
			<span
				aria-hidden="true"
				mix={css({
					display: "grid",
					placeItems: "center",
					blockSize: "100%",
					padding: "8px 2px 2px",
					boxSizing: "border-box",
					fontSize: "10px",
					lineHeight: "1.15",
					textAlign: "center",
					overflow: "hidden",
					overflowWrap: "anywhere",
				})}
			>
				{name}
			</span>
		);
	};
}
