/**
 * The buttons only the cheats need: one that turns something on and off, and one that moves a number by a
 * step. They look and answer as the choices of any other menu.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import { css } from "remix/component";

import { Pointer } from "./menu";
import { INK } from "./panel";
import { px } from "./pixel-icon";

namespace Switch {
	export interface Props {
		/** The `intent` the page reads. */
		intent: string;
		isOn: boolean;
		autofocus?: boolean;
		/** Whether it is one of a list where only one is picked. */
		isPick?: boolean;
		children: RemixNode;
	}
}

/** A line of a menu with a light, which is gold while what it says is on. */
export function Switch(handle: Handle<Switch.Props>) {
	return () => {
		let { autofocus = false, children, intent, isOn, isPick = false } = handle.props;
		return (
			<button
				type="button"
				name="intent"
				value={intent}
				role={isPick ? undefined : "switch"}
				aria-checked={isPick ? undefined : isOn}
				aria-pressed={isPick ? isOn : undefined}
				autofocus={autofocus}
				style={{ "--light": isOn ? INK.gold : INK.well }}
				mix={css({
					display: "flex",
					alignItems: "center",
					minBlockSize: "var(--finger, 0px)",
					margin: "0",
					padding: `${px(1)} ${px(4)}`,
					border: "0",
					background: "none",
					color: INK.quiet,
					textAlign: "start",
					cursor: "pointer",
					"&:focus": { outline: "none", color: "#ffffff", background: INK.row },
					"&:focus > [data-pointer]": { visibility: "visible" },
				})}
			>
				<Pointer />
				<span
					aria-hidden="true"
					mix={css({
						flex: "none",
						inlineSize: px(5),
						blockSize: px(5),
						marginInlineEnd: px(6),
						background: "var(--light)",
						outline: `${px(1)} solid ${INK.quiet}`,
					})}
				/>
				<span>{children}</span>
			</button>
		);
	};
}

namespace Step {
	export interface Props {
		/** The `intent` the page reads. */
		intent: string;
		/** What it does, for whoever hears the menu. */
		label: string;
		/** What is written on it, like `+10`. */
		children: RemixNode;
	}
}

/** A small button that moves a number, or takes it to a value. */
export function Step(handle: Handle<Step.Props>) {
	return () => (
		<button
			type="button"
			name="intent"
			value={handle.props.intent}
			aria-label={handle.props.label}
			mix={css({
				flex: "1",
				minBlockSize: "var(--finger, 0px)",
				margin: "0",
				padding: `${px(1)} ${px(4)}`,
				border: "0",
				outline: `${px(1)} solid ${INK.seam}`,
				background: INK.well,
				color: INK.quiet,
				textAlign: "center",
				cursor: "pointer",
				"&:focus": { outlineColor: INK.gold, color: "#ffffff", background: INK.row },
			})}
		>
			{handle.props.children}
		</button>
	);
}

namespace Steps {
	export interface Props {
		children: RemixNode;
	}
}

/** A row of steps, all as wide as each other. */
export function Steps(handle: Handle<Steps.Props>) {
	return () => (
		<div mix={css({ display: "flex", gap: px(3), margin: `${px(3)} ${px(1)}` })}>
			{handle.props.children}
		</div>
	);
}
