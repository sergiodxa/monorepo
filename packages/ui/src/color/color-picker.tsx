/**
 * A labeled color control composed from a caption, a {@link ColorPicker.Group} row
 * joining a text input to a {@link ColorPicker.Trigger}, and the
 * {@link ColorPicker.Dialog} picking surface the trigger opens.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { attrs } from "@remix-run/component";
import { outline } from "@sdxc/u/color";
import { opacity, rounded, transition } from "@sdxc/u/effects";
import { cursor, raw, mergeMix } from "@sdxc/u/general";
import { hstack, inlineFlex, items, justify, relative, shrink, vstack } from "@sdxc/u/layout";
import { media } from "@sdxc/u/responsive";
import { bs, is, p } from "@sdxc/u/size";
import { when } from "@sdxc/u/state";

import { Popover } from "../components/popover.js";
import { warnIfNoAccessibleLabel } from "../utils/warn-if-no-accessible-name.js";

import { ColorSwatch } from "./color-swatch.js";

/**
 * Native `<button>` `type` {@link ColorPicker.Trigger} falls back to,
 * keeping an omitted `type` from implicitly submitting an enclosing
 * `<form>` the way a bare `<button>` would.
 */
const DEFAULT_BUTTON_TYPE: NonNullable<ColorPicker.TriggerProps["type"]> = "button";

/**
 * Shape variant {@link ColorPicker.Trigger} falls back to when `shape` is
 * omitted, mirroring {@link ColorSwatch}'s own default so a trigger left
 * unstyled reads the same as a bare swatch.
 */
const DEFAULT_TRIGGER_SHAPE: ColorSwatch.Shape = "rounded";

/**
 * `role` applied to {@link ColorPicker.Dialog}'s host through {@link attrs}
 * unless a consumer supplies its own `role`, identifying the surface as a
 * non-modal dialog layered above the page rather than a full-screen modal.
 */
const DEFAULT_DIALOG_ROLE = "dialog";

/**
 * Side of the trigger {@link ColorPicker.Dialog} renders against when
 * `placement` is left unset, reading down and start-ward the way a dropdown
 * conventionally does.
 */
const DEFAULT_DIALOG_PLACEMENT: Popover.Placement = "bottom-start";

/**
 * Prop types for {@link ColorPicker} and its compound parts.
 */
export namespace ColorPicker {
	/**
	 * Every native `<div>` attribute plus the `mix` passthrough. `children` composes the
	 * control: typically a `Label`, a {@link ColorPicker.Group} and a
	 * {@link ColorPicker.Dialog}. A lone labeled color input is a `ColorField`.
	 */
	export interface Props extends TagProps<"div"> {}

	/**
	 * Every native `<div>` attribute, unchanged, plus the `mix` passthrough.
	 * `children` composes the field's own control and
	 * {@link ColorPicker.Trigger} into one visual row.
	 */
	export interface GroupProps extends TagProps<"div"> {}

	/**
	 * Every native `<button>` attribute except `children`, fixed to this
	 * button's own {@link ColorSwatch}. Point `commandfor` at
	 * {@link ColorPicker.Dialog}'s `id` with `command="toggle-popover"` to wire it up.
	 */
	export interface TriggerProps extends Omit<TagProps<"button">, "children"> {
		/**
		 * The color this trigger previews, already resolved to a literal CSS
		 * color value — the same value its inner {@link ColorSwatch} paints.
		 * Required, since a trigger with nothing to preview has no reason to render.
		 */
		value: string;
		/** Shape variant for the inner {@link ColorSwatch}, mirrored onto the button host so its own corners match. Defaults to {@link DEFAULT_TRIGGER_SHAPE}. */
		shape?: ColorSwatch.Shape;
	}

	/**
	 * Every prop {@link Popover.Props} accepts, since {@link ColorPicker.Dialog}
	 * renders one directly as its host. `placement` defaults to
	 * {@link DEFAULT_DIALOG_PLACEMENT}.
	 */
	export interface DialogProps extends Popover.Props {}
}

/**
 * Renders {@link ColorPicker}'s root: a column stacking the caption, the trigger row and
 * the picking surface the caller writes, in the order written.
 *
 * @param handle Runtime handle carrying the root element's props.
 * @returns The render function producing the color picker's markup.
 * @example
 * <ColorPicker>
 * 	<Label htmlFor="brandColor">{t("form.brandColor.label")}</Label>
 * 	<ColorPicker.Group>
 * 		<Input id="brandColor" type="text" name="brandColor" defaultValue="#3b82f6" />
 * 		<ColorPicker.Trigger
 * 			commandfor="brandColor-panel"
 * 			command="toggle-popover"
 * 			aria-label={t("form.brandColor.toggle")}
 * 			value="#3b82f6"
 * 		/>
 * 	</ColorPicker.Group>
 * 	<ColorPicker.Dialog id="brandColor-panel">
 * 		{...the picking surface — see ColorPicker.Dialog's own doc comment}
 * 	</ColorPicker.Dialog>
 * </ColorPicker>
 */
export function ColorPicker(handle: Handle<ColorPicker.Props>) {
	return () => {
		let { mix, ...rest } = handle.props;

		return <div {...rest} data-slot="color-picker" mix={mergeMix(vstack({ gap: 1 }), mix)} />;
	};
}

/**
 * Renders {@link ColorPicker}'s control row: a plain flex host laying the
 * field's own control and {@link ColorPicker.Trigger} side by side, with a
 * keyboard focus ring on the whole row the moment focus lands anywhere inside.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the row's markup.
 * @example
 * <ColorPicker.Group>
 * 	<Input id="brandColor" type="text" name="brandColor" defaultValue="#3b82f6" />
 * 	<ColorPicker.Trigger
 * 		commandfor="brandColor-panel"
 * 		command="toggle-popover"
 * 		aria-label={t("form.brandColor.toggle")}
 * 		value="#3b82f6"
 * 	/>
 * </ColorPicker.Group>
 */
ColorPicker.Group = function ColorPickerGroup(handle: Handle<ColorPicker.GroupProps>) {
	return () => {
		let { mix, ...rest } = handle.props;

		return (
			<div
				{...rest}
				data-slot="group"
				mix={mergeMix(
					[
						/**
						 * Focus is shown by the control that holds it, the way `Group` shows it: a ring
						 * around the row says the group is focused without saying whether the field or
						 * the preview has it, and it stacks with the ring that control draws for itself.
						 */
						hstack({ gap: 2, align: "center" }),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Renders {@link ColorPicker}'s trailing trigger: a `<button>` housing a
 * {@link ColorSwatch} that fills it as a live preview, wired via
 * `commandfor`/`command="toggle-popover"` to {@link ColorPicker.Dialog}'s `id`.
 *
 * @param handle Runtime handle carrying the host `<button>`'s props.
 * @returns The render function producing the trigger's markup.
 * @example
 * <ColorPicker.Trigger
 * 	commandfor="brandColor-panel"
 * 	command="toggle-popover"
 * 	aria-label={t("form.brandColor.toggle")}
 * 	value="#3b82f6"
 * />
 */
ColorPicker.Trigger = function ColorPickerTrigger(handle: Handle<ColorPicker.TriggerProps>) {
	return () => {
		let { type, value, shape, mix, ...rest } = handle.props;
		let resolvedType = type ?? DEFAULT_BUTTON_TYPE;
		let resolvedShape = shape ?? DEFAULT_TRIGGER_SHAPE;

		warnIfNoAccessibleLabel(
			handle.props,
			"ColorPicker.Trigger: this button needs an `aria-label` describing what it does — its content is a color preview with no accessible name of its own.",
		);

		return (
			<button
				type={resolvedType}
				{...rest}
				data-slot="trigger"
				data-shape={resolvedShape}
				mix={mergeMix(
					[
						when("&:focus-visible", outline({ color: "brand.ring", offset: 2 })),
						relative(),
						inlineFlex(),
						items("center"),
						justify("center"),
						is("var(--ui-color-picker-trigger-size, 2.25rem)"),
						bs("var(--ui-color-picker-trigger-size, 2.25rem)"),
						rounded("md"),
						cursor("pointer"),
						transition("box-shadow"),
						when('&[data-shape="circle"]', rounded("full")),
						when("&:disabled", [cursor("not-allowed"), opacity(50)]),
						p(0),
						shrink(),
						when('&[data-shape="square"]', rounded("none")),
						/**
						 * The swatch grows through the size variable it reads itself: a size passed down as
						 * `mix` compiles into its own cascade layer, which can land before the swatch's own
						 * and leave the preview at its default size in a corner of the button.
						 */
						raw({ "--ui-color-swatch-size-md": "100%" }),
						/**
						 * Hover steps the preview's edge one shade darker, so the edge the swatch already
						 * draws stays the only one and the border reads once.
						 */
						when("&:hover", raw({ boxShadow: "0 0 0 1px var(--ui-neutral-border-hover)" })),
						media("(prefers-reduced-motion: reduce)", raw({ transitionDuration: "0s" })),
					],
					mix,
				)}
			>
				<ColorSwatch value={value} shape={resolvedShape} />
			</button>
		);
	};
};

/**
 * Renders {@link ColorPicker}'s picking surface: a Popover, defaulting
 * `placement` to bottom-start and `role` to `"dialog"`, padding whatever
 * picking controls a consumer composes as `children` in a single column.
 *
 * @param handle Runtime handle carrying the host's `Popover` props.
 * @returns The render function producing the surface's markup.
 * @example
 * <ColorPicker.Dialog id="brandColor-panel">
 * 	<ColorArea aria-label={t("colorPicker.area")} hue={hue} defaultSaturation={saturation} defaultValue={brightness} mix={colorAreaDrag()}>
 * 		<ColorArea.SaturationThumb data-color-area-axis="x" aria-label={t("colorPicker.saturation")} />
 * 		<ColorArea.ValueThumb data-color-area-axis="y" aria-label={t("colorPicker.brightness")} />
 * 	</ColorArea>
 * 	<ColorWheel aria-label={t("colorPicker.hue")} defaultValue={hue} mix={colorWheelDrag()} />
 * 	<ColorSlider channel="alpha" defaultValue={alpha}>
 * 		<ColorSlider.Track hue={hue}>
 * 			<ColorSlider.Thumb aria-label={t("colorPicker.alpha")} />
 * 		</ColorSlider.Track>
 * 	</ColorSlider>
 * 	<ColorField format="hex" defaultValue="#3b82f6" mix={colorPreview()}>
 * 		<ColorField.Label>{t("colorPicker.hex")}</ColorField.Label>
 * 	</ColorField>
 * 	<ColorSwatchPicker aria-label={t("colorPicker.presets")}>
 * 		<ColorSwatchPicker.Swatch value="#ef4444" aria-label={t("color.red")} />
 * 		<ColorSwatchPicker.Swatch value="#3b82f6" aria-label={t("color.blue")} defaultChecked />
 * 	</ColorSwatchPicker>
 * </ColorPicker.Dialog>
 */
ColorPicker.Dialog = function ColorPickerDialog(handle: Handle<ColorPicker.DialogProps>) {
	return () => {
		let { placement, children, mix, ...rest } = handle.props;
		let resolvedPlacement = placement ?? DEFAULT_DIALOG_PLACEMENT;

		return (
			<Popover
				{...rest}
				placement={resolvedPlacement}
				mix={mergeMix(
					[
						attrs({ role: DEFAULT_DIALOG_ROLE }),
						vstack({ gap: 4 }),
						p(4),
						raw({ outline: "none" }),
					],
					mix,
				)}
			>
				{children}
			</Popover>
		);
	};
};
