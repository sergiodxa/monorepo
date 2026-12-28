/**
 * The choices of a menu: lines of text, one under the other, with a pointer beside the one in focus.
 * Under each line there is a native button, so the keyboard and a screen reader know what it is.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { css, on } from "remix/component";

import type { FoeSpecies } from "~/app/services/game/types";

import { INK } from "./panel";
import { PixelIcon, px } from "./pixel-icon";

/** The pointer, lit along its upper edge. */
const POINTER = {
	grid: ["w....", "ww...", "wgg..", "gggg.", "ggd..", "gd...", "d...."],
	palette: { w: "#fff4b8", g: "#ffdf6a", d: "#c08838" },
} as const;

/** How wide the place of the pointer is, with the gap before the text. */
export const POINTER_WIDTH = 10;

/** The pointer, still in its place while hidden so the text beside it never moves. */
export function Pointer() {
	return () => (
		<span
			data-pointer
			aria-hidden="true"
			mix={css({
				flex: "none",
				alignSelf: "start",
				inlineSize: px(POINTER_WIDTH),
				paddingBlockStart: `calc(${px(3)} + max(0px, round(down, (var(--finger, 0px) - ${px(14)}) / 2, 1px)))`,
				visibility: "hidden",
				"@media (prefers-reduced-motion: no-preference)": {
					animation: "dungeon-pointer 0.8s steps(1, end) infinite",
				},
				"@keyframes dungeon-pointer": {
					"0%": { translate: "0 0" },
					"50%": { translate: `${px(1)} 0` },
				},
			})}
		>
			<PixelIcon grid={POINTER.grid} palette={POINTER.palette} />
		</span>
	);
}

namespace Menu {
	export interface Props {
		children: RemixNode;
	}
}

/**
 * Holds the choices. A mouse that moves takes the pointer to the line it is over, and one at rest
 * leaves it where the screen opened with it.
 */
export function Menu(handle: Handle<Menu.Props>) {
	return () => (
		<div
			mix={[
				css({ display: "grid", gridTemplateColumns: "var(--columns, auto)" }),
				on("pointermove", (event) => {
					if (event.pointerType !== "mouse" || !(event.target instanceof Element)) return;
					let choice = event.target.closest("button");
					if (choice !== document.activeElement) choice?.focus();
				}),
			]}
		>
			{handle.props.children}
		</div>
	);
}

namespace Choice {
	export interface Props {
		/** The `intent` the page reads, for a choice it answers itself. */
		intent?: string;
		/** The kind of foe it is about, for the page to read. */
		species?: FoeSpecies;
		/** The dialog the browser opens. */
		opens?: string;
		/** The dialog the browser closes. */
		closes?: string;
		autofocus?: boolean;
		/** Whether pressing it does nothing for now. The pointer still stops at it. */
		isIdle?: boolean;
		children: RemixNode;
	}
}

/** One line of a menu. */
export function Choice(handle: Handle<Choice.Props>) {
	return () => {
		let {
			autofocus = false,
			children,
			closes,
			intent,
			isIdle = false,
			opens,
			species,
		} = handle.props;
		let target = opens ?? closes;
		let action =
			target === undefined
				? { name: "intent", value: intent }
				: {
						commandfor: target,
						command: opens === undefined ? ("close" as const) : ("show-modal" as const),
					};
		return (
			<button
				type="button"
				{...action}
				data-species={species}
				autofocus={autofocus}
				aria-disabled={isIdle ? "true" : undefined}
				mix={css({
					display: "flex",
					alignItems: "center",
					minBlockSize: "var(--finger, 0px)",
					margin: "0",
					padding: `${px(1)} ${px(4)}`,
					border: "0",
					background: "none",
					color: INK.quiet,
					textTransform: "inherit",
					whiteSpace: "nowrap",
					textAlign: "start",
					cursor: "pointer",
					"&[aria-disabled]": { color: INK.faint, cursor: "default" },
					"&:focus": { outline: "none", color: "#ffffff", background: INK.row },
					"&:focus > [data-pointer]": { visibility: "visible" },
				})}
			>
				<Pointer />
				<span>{children}</span>
			</button>
		);
	};
}
