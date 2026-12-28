/**
 * The control that keeps a monster on the build bar, or takes it off. It looks filled while the monster is
 * there.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { css, on } from "remix/component";

namespace PinButton {
	export interface Props {
		isPinned: boolean;
		label: string;
		press: () => void;
	}
}

/** Renders the control. */
export function PinButton(handle: Handle<PinButton.Props>) {
	return () => {
		let { isPinned, label, press } = handle.props;
		return (
			<button
				type="button"
				aria-label={label}
				aria-pressed={isPinned}
				title={label}
				mix={[
					css({
						display: "grid",
						placeItems: "center",
						minBlockSize: "26px",
						"@media (pointer: coarse)": { minBlockSize: "44px" },
						padding: "0",
						border: "0",
						borderRadius: "8px",
						background: "transparent",
						color: "var(--faint)",
						"@media (hover: hover)": { "&:hover": { background: "rgb(255 255 255 / 0.1)" } },
						'&[aria-pressed="true"]': { color: "var(--gold)" },
					}),
					on("click", () => press()),
				]}
			>
				<svg
					width="16"
					height="16"
					viewBox="0 0 16 16"
					aria-hidden="true"
					fill={isPinned ? "currentColor" : "none"}
					stroke="currentColor"
					stroke-width="1.4"
					stroke-linejoin="round"
				>
					<path d="M5 1.7h6L10.2 6l2.6 2.8H3.2L5.8 6zM8 8.8v5.5" />
				</svg>
			</button>
		);
	};
}
