/**
 * The picture of a person who has not chosen one: their initials in white on a color of their
 * own. It is drawn with attributes alone, so it needs no styles where it is opened.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

namespace DefaultAvatar {
	export interface Props {
		/** One or two characters, or none for a plain square. */
		initials: string;
		/** A color white text can be read on. */
		color: string;
	}
}

/** Renders the drawing as a document of its own, square and sharp at any size. */
export default function DefaultAvatar(handle: Handle<DefaultAvatar.Props>) {
	return () => {
		let { initials, color } = handle.props;

		return (
			<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
				<rect width="512" height="512" fill={color} />
				<text
					x="256"
					y="256"
					fill="#ffffff"
					fontFamily="system-ui, sans-serif"
					fontSize="220"
					fontWeight="600"
					textAnchor="middle"
					dominantBaseline="central"
				>
					{initials}
				</text>
			</svg>
		);
	};
}
