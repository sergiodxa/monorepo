/**
 * Chips that name a product's controls inside help-doc prose: one chip per button, menu or
 * setting, and a path of chips joined by arrows for where to click in order. Each chip
 * stays whole on one line, so a path wraps only between its steps.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { bg, border, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { mergeMix, raw } from "@sdxc/u/general";
import { font, nowrap, weight } from "@sdxc/u/typography";

import { mirrorInRtl } from "../styles/mirror-in-rtl.js";

/** Separator {@link UiPath} draws between steps when `separator` is omitted. */
const DEFAULT_SEPARATOR = "→";

/**
 * Prop types for {@link UiLabel}.
 */
export namespace UiLabel {
	/** Native `<span>` attributes plus the control's name exactly as the product shows it. */
	export interface Props extends TagProps<"span"> {
		children: RemixNode;
	}
}

/**
 * Renders a control's name as a light, hairline-bordered chip in the sans face, so it
 * reads as something on screen rather than as code. It never breaks inside, and sizes
 * relative to the sentence around it.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the chip's markup.
 * @example
 * Click <UiLabel>{t("monitors.add")}</UiLabel> to open the form.
 */
export function UiLabel(handle: Handle<UiLabel.Props>) {
	return () => {
		let { mix, ...rest } = handle.props;

		return (
			<span
				{...rest}
				data-slot="ui-label"
				mix={mergeMix(
					[
						raw({
							display: "inline-block",
							fontSize: "0.875em",
							lineHeight: "1.4",
							padding: "0.0625em 0.4em",
							verticalAlign: "baseline",
						}),
						rounded("0.3125rem"),
						bg("neutral.tint"),
						border({ color: "neutral.border", width: 1, style: "solid" }),
						fg("neutral.emphasis"),
						font("sans"),
						weight("medium"),
						nowrap(),
					],
					mix,
				)}
			/>
		);
	};
}

/**
 * Prop types for {@link UiPath}.
 */
export namespace UiPath {
	/** Native `<span>` attributes plus the controls to click, in order. */
	export interface Props extends TagProps<"span"> {
		/** One {@link UiLabel} per control, in the order the reader clicks them. */
		children: RemixNode;
		/** Drawn between steps as given. Defaults to an arrow that points toward the next step in either writing direction. */
		separator?: string;
	}
}

/**
 * The steps a path's children hold, flattened and with empty entries dropped, so a
 * conditional step or a mapped list joins with one separator between each pair.
 *
 * @param children The path's children.
 * @returns Each step to draw, in order.
 */
function pathSteps(children: RemixNode): RemixNode[] {
	let list: RemixNode[] = Array.isArray(children)
		? (children as unknown[]).flat(Infinity as 1).map((child) => child as RemixNode)
		: [children];
	return list.filter(
		(child) => child !== null && child !== undefined && typeof child !== "boolean",
	);
}

/**
 * Renders a click path: the {@link UiLabel} chips it is given, joined by a muted separator.
 * Spaces sit around each separator, so a long path breaks between steps and every chip
 * stays whole.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the path's markup.
 * @example
 * Open <UiPath><UiLabel>{t("nav.settings")}</UiLabel><UiLabel>{t("channels.add")}</UiLabel></UiPath>.
 */
export function UiPath(handle: Handle<UiPath.Props>) {
	return () => {
		let { children, mix, separator, ...rest } = handle.props;
		let glyph = separator ?? DEFAULT_SEPARATOR;

		return (
			<span {...rest} data-slot="ui-path" mix={mix}>
				{pathSteps(children).flatMap((step, index) => {
					if (index === 0) return [step];
					return [
						" ",
						<span
							key={`separator-${index}`}
							data-slot="ui-path-separator"
							mix={[
								fg("neutral.muted"),
								separator === undefined ? [raw({ display: "inline-block" }), mirrorInRtl()] : [],
							]}
						>
							{glyph}
						</span>,
						" ",
						step,
					];
				})}
			</span>
		);
	};
}
