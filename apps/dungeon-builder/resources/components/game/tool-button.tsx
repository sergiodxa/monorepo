/**
 * A button of the build bar, or of a row over it: a drawing with its key and its price. A finger resting on
 * it reads what it is, and only a tap uses it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { attrs, css, on } from "remix/component";

import type { Art, IconId } from "~/resources/art/types";

import { TouchHold } from "~/app/services/play/touch-hold";

import { Sign } from "./sign";

namespace ToolButton {
	export interface Props {
		art: Art;
		/** What it shows, or null for a place with nothing in it. */
		sign: IconId | null;
		label: string;
		/** Its name written under the drawing, for a row, where there is room for it. */
		name?: string;
		/** Left out for the options that have no key. */
		hotkey?: string;
		cost?: number;
		/** There is not enough éter for it. */
		isDear?: boolean;
		/** It is in the hand. Left out for a button that only opens something. */
		isOn?: boolean;
		/** The row it opens, which the browser itself opens and closes. */
		opens?: string;
		/** Uses it, for a button that opens nothing. */
		press?: () => void;
		/** The pointer or the focus came to it, or left. */
		point: (isPointed: boolean) => void;
	}
}

/** Renders the button. */
export function ToolButton(handle: Handle<ToolButton.Props>) {
	let touch = new TouchHold();

	return () => {
		let {
			art,
			cost = 0,
			hotkey,
			isDear,
			isOn,
			label,
			name,
			opens,
			point,
			press,
			sign,
		} = handle.props;
		return (
			<button
				type="button"
				aria-label={label}
				aria-pressed={isOn}
				aria-keyshortcuts={hotkey}
				mix={[
					opens === undefined ? null : attrs({ popovertarget: opens }),
					css({
						flex: "none",
						display: "grid",
						justifyItems: "center",
						gap: "2px",
						padding: "5px 5px 4px",
						border: "1px solid transparent",
						borderRadius: "8px",
						background: "transparent",
						"@media (hover: hover)": { "&:hover": { background: "rgb(255 255 255 / 0.07)" } },
						'&[aria-pressed="true"]': {
							borderColor: "var(--gold)",
							background: "rgb(255 212 108 / 0.14)",
						},
					}),
					on("pointerdown", (event) => touch.press(event)),
					on("click", (event) => {
						if (touch.isReading(event)) event.preventDefault();
						else press?.();
					}),
					on("pointerenter", () => point(true)),
					on("pointerleave", () => point(false)),
					on("focus", () => point(true)),
					on("blur", () => point(false)),
				]}
			>
				{sign === null ? (
					<FreePlace />
				) : (
					<span style={{ opacity: isDear === true ? "0.4" : "1" }}>
						<Sign art={art} id={sign} scale={3} />
					</span>
				)}
				{name === undefined ? null : (
					<span
						mix={css({
							alignSelf: "center",
							inlineSize: "76px",
							fontSize: "12px",
							lineHeight: "14px",
							textAlign: "center",
							overflowWrap: "break-word",
						})}
					>
						{name}
					</span>
				)}
				<span
					mix={css({
						display: "flex",
						gap: "6px",
						minBlockSize: "16px",
						fontSize: "13px",
						lineHeight: "16px",
						fontVariantNumeric: "tabular-nums",
					})}
				>
					{hotkey === undefined ? null : (
						<kbd
							mix={css({
								fontFamily: "inherit",
								color: "var(--faint)",
								"@media (hover: none)": { display: "none" },
							})}
						>
							{hotkey}
						</kbd>
					)}
					{cost > 0 ? (
						<strong style={{ color: isDear === true ? "var(--warn)" : "var(--ether)" }}>
							{cost}
						</strong>
					) : null}
				</span>
			</button>
		);
	};
}

/** Renders the outline of a place of the bar that waits for a monster, as large as a drawing. */
function FreePlace() {
	return () => (
		<span
			aria-hidden="true"
			mix={css({
				display: "grid",
				placeItems: "center",
				boxSizing: "border-box",
				inlineSize: "42px",
				blockSize: "42px",
				margin: "3px",
				border: "2px dashed var(--line)",
				borderRadius: "8px",
				color: "var(--faint)",
				fontSize: "20px",
			})}
		>
			+
		</span>
	);
}
