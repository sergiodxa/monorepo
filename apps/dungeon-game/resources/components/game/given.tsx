/**
 * One thing the character has just received: its drawing, what it is and where it went. In a list, each
 * one arrives after the one before.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { css } from "remix/component";

import type { FoeSpecies } from "~/app/services/game/types";
import type { Drawing } from "~/resources/art/item";

import { FoeImage } from "./foe-image";
import { INK } from "./panel";
import { PixelIcon, px } from "./pixel-icon";

/** The seconds between one thing and the next. */
export const GIVEN_STEP = 0.4;

namespace Given {
	export interface Props {
		/** Its drawing, or the kind of foe it is about. */
		icon: Drawing | FoeSpecies;
		name: string;
		/** Its place in the list, which is when it arrives. */
		order: number;
		/** Whether it takes a whole line where the rest go in pairs. */
		isWide?: boolean;
		children: RemixNode;
	}
}

/** Shows the thing. It is there at once for somebody who asked for less motion. */
export function Given(handle: Handle<Given.Props>) {
	return () => {
		let { children, icon, isWide = false, name, order } = handle.props;
		return (
			<li
				style={{
					animationDelay: `${(order + 1) * GIVEN_STEP}s`,
					gridColumn: isWide ? "1 / -1" : undefined,
				}}
				mix={css({
					display: "flex",
					alignItems: "center",
					gap: px(7),
					"@media (prefers-reduced-motion: no-preference)": {
						animation: "given-arrives 0.2s steps(4, end) backwards",
					},
					"@keyframes given-arrives": {
						from: { translate: `0 ${px(-8)}`, opacity: "0" },
					},
				})}
			>
				<span
					mix={css({
						display: "block",
						flex: "none",
						padding: px(2),
						background: INK.well,
						outline: `${px(1)} solid ${INK.seam}`,
					})}
				>
					{typeof icon === "string" ? (
						<FoeImage species={icon} width={16} height={16} />
					) : (
						<PixelIcon grid={icon.grid} palette={icon.palette} />
					)}
				</span>
				<span mix={css({ display: "grid", minInlineSize: "0" })}>
					<span mix={css({ color: "#ffffff" })}>{name}</span>
					<span mix={css({ color: INK.quiet })}>{children}</span>
				</span>
			</li>
		);
	};
}
