/**
 * The picture of a resource beside an amount, or a dot of its color until there is one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { css } from "remix/component";

namespace ResourceIcon {
	export interface Props {
		color: string;
		icon: string | null;
		size: number;
	}
}

/** Renders the picture; the name of the resource is said by whoever holds it. */
export function ResourceIcon(handle: Handle<ResourceIcon.Props>) {
	return () => {
		let { color, icon, size } = handle.props;
		let side = `${size}px`;
		return icon === null ? (
			<span
				aria-hidden="true"
				style={{ background: color, inlineSize: `${size / 2}px`, blockSize: `${size / 2}px` }}
				mix={css({ flex: "none", borderRadius: "3px" })}
			/>
		) : (
			<img
				src={icon}
				alt=""
				draggable={false}
				style={{ inlineSize: side, blockSize: side }}
				mix={css({ flex: "none", objectFit: "contain" })}
			/>
		);
	};
}
