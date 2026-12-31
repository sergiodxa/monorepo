/**
 * A native `<button>` that reflects an on/off state through its own
 * `aria-pressed` attribute instead of a separate boolean prop — muting a
 * track, toggling bold text, filtering a view. Shares {@link Button}'s
 * semantic color role, visual weight variant, and size, and fills in once
 * pressed: a tint over the outline and ghost variants, the solid color over
 * the solid one, so a toggled control reads as active in every variant.
 * {@link ToggleButtonGroup} lays a run of these out along a shared axis.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { attrs } from "@remix-run/component";
import { bg, border, fg, outline } from "@sdxc/u/color";
import { rounded, opacity } from "@sdxc/u/effects";
import { cursor, userSelect, mergeMix } from "@sdxc/u/general";
import { flex, flexCol, inlineFlex, items, justify, gap, shrink } from "@sdxc/u/layout";
import { bs, is, maxIs, minBs, pi, pb, pie, pis } from "@sdxc/u/size";
import { when, hover, active, data } from "@sdxc/u/state";
import { text, weight } from "@sdxc/u/typography";

import type { SemanticColor } from "../utils/semantic-color.js";

import { hitArea } from "../styles/hit-area.js";
import { interactiveTransition } from "../styles/interactive-transition.js";
import { glyphEdges, holdsOnlyAGlyph } from "../utils/glyph-edges.js";
import { warnIfNoAccessibleName } from "../utils/warn-if-no-accessible-name.js";

/** Semantic color role {@link ToggleButton} falls back to when `color` is omitted. */
const DEFAULT_COLOR: ToggleButton.Color = "neutral";

/** Visual weight {@link ToggleButton} falls back to when `variant` is omitted. */
const DEFAULT_VARIANT: ToggleButton.Variant = "outline";

/** Size variant {@link ToggleButton} falls back to when `size` is omitted. */
const DEFAULT_SIZE: ToggleButton.Size = "md";

/** Role {@link ToggleButtonGroup} carries by default, matching the arrow-key-navigable pattern a row of grouped toggle buttons follows. */
const DEFAULT_GROUP_ROLE = "toolbar";

/** Layout axis {@link ToggleButtonGroup} falls back to when `orientation` is omitted. */
const DEFAULT_GROUP_ORIENTATION: ToggleButtonGroup.Orientation = "horizontal";

/**
 * Folds the pressed state a consumer passed into the token the host renders.
 * ARIA reads text, so a boolean `true`/`false` would serialize as the bare
 * name or vanish; `"false"` stays explicit since its absence would leave the button with no toggle semantics at all.
 *
 * @param pressed The state as the consumer expressed it.
 * @returns The token to render.
 */
function resolveAriaPressed(
	pressed: ToggleButton.Props["aria-pressed"],
): "true" | "false" | "mixed" {
	if (pressed === "mixed") return "mixed";
	if (pressed === true || pressed === "true") return "true";
	return "false";
}

/**
 * Prop types for {@link ToggleButton}.
 */
export namespace ToggleButton {
	/**
	 * Semantic color role, each mapped to its matching `--ui-*` variables.
	 */
	export type Color = SemanticColor;

	/**
	 * Visual weight: a tinted fill that turns solid once pressed, a transparent
	 * fill with a strong colored border, or a fully transparent fill with just a
	 * colored label. `"outline"` and `"ghost"` take a tint once pressed.
	 */
	export type Variant = "solid" | "outline" | "ghost";

	/**
	 * Size variant controlling the button's padding and font size.
	 */
	export type Size = "sm" | "md" | "lg";

	/**
	 * Props accepted by {@link ToggleButton}, with `aria-pressed` made
	 * required: it carries the entire pressed state, read straight off the
	 * rendered attribute by this component's styling and the `pressToggle()` mixin.
	 */
	export interface Props extends Omit<TagProps<"button">, "aria-pressed"> {
		/** The button's pressed state, reflected directly onto the host's own `aria-pressed` attribute. */
		"aria-pressed": NonNullable<TagProps<"button">["aria-pressed"]>;
		/** Semantic color role. Defaults to {@link DEFAULT_COLOR}. */
		color?: Color;
		/** Visual weight. Defaults to {@link DEFAULT_VARIANT}. */
		variant?: Variant;
		/** Size variant. Defaults to {@link DEFAULT_SIZE}. */
		size?: Size;
	}
}

/**
 * Renders a native `<button aria-pressed>` host clicking which submits its
 * enclosing form by default, flipping the state through a server round-trip
 * with no script required; pair `pressToggle()` through `mix` in a hydrated island to skip the round-trip.
 *
 * @param handle Runtime handle carrying the host `<button>`'s props.
 * @returns The render function producing the toggle button's markup.
 * @example
 * <ToggleButton aria-pressed={isMuted} aria-label={t("player.mute")}>
 * 	<VolumeXIcon />
 * </ToggleButton>
 * @example
 * <ToggleButton aria-pressed={isBold} variant="ghost" size="sm" aria-label={t("editor.bold")}>
 * 	<BoldIcon />
 * </ToggleButton>
 * @example
 * <ToggleButton aria-pressed={filter === "active"} color="brand" name="filter" value="active">
 * 	{t("tasks.filterActive")}
 * </ToggleButton>
 */
export function ToggleButton(handle: Handle<ToggleButton.Props>) {
	return () => {
		let { color, variant, size, children, mix, "aria-pressed": pressed, ...rest } = handle.props;
		let resolvedColor = color ?? DEFAULT_COLOR;
		let resolvedVariant = variant ?? DEFAULT_VARIANT;
		let resolvedSize = size ?? DEFAULT_SIZE;
		let resolvedPressed = resolveAriaPressed(pressed);
		let edges = glyphEdges(children);
		let iconOnly = holdsOnlyAGlyph(children);

		warnIfNoAccessibleName(
			handle.props,
			children,
			"ToggleButton: an icon-only toggle needs an `aria-label` describing what it does — assistive technology has no accessible name to announce otherwise.",
		);

		return (
			<button
				{...rest}
				aria-pressed={resolvedPressed}
				data-color={resolvedColor}
				data-variant={resolvedVariant}
				data-size={resolvedSize}
				data-glyph-start={edges.start || undefined}
				data-glyph-end={edges.end || undefined}
				data-icon-only={iconOnly || undefined}
				mix={mergeMix(
					[
						when("&:focus-visible", [
							outline({ color: "brand.ring", offset: 2 }),
							when('&[data-color="neutral"]', outline("neutral.ring")),
							when('&[data-color="success"]', outline("success.ring")),
							when('&[data-color="warning"]', outline("warning.ring")),
							when('&[data-color="danger"]', outline("danger.ring")),
						]),
						interactiveTransition(),
						inlineFlex(),
						items("center"),
						justify("center"),
						gap("0.5rem"),
						/**
						 * A glyph is sized against the label beside it and holds that size, so the row keeps the
						 * height its text and padding ask for; the default `flex-shrink: 1` would squash the glyph
						 * ahead of the words. The page reset caps an svg at 100% of its container, which WebKit
						 * resolves to zero in the smallest container, so the glyph lifts that cap.
						 */
						when("& > svg", [shrink(), is(4), bs(4), maxIs("none")]),
						rounded("md"),
						weight(500),
						cursor("default"),
						/** A small control reaches `--ui-target-size` however a consumer positions it. */
						hitArea({ anchor: "flex-center" }),
						userSelect(),
						pi("1rem"),
						pb("0.5rem"),
						/**
						 * The row measure is stated, so the control lines up with a field of the same size when
						 * a Group fuses the two, and still grows when a long label wraps.
						 */
						minBs("2.5rem"),

						when('&[data-size="sm"]', [
							pi("0.75rem"),
							pb("0.375rem"),
							minBs("2rem"),
							when("& > svg", [is(3), bs(3)]),
						]),
						when('&[data-size="lg"]', [
							pi("1.25rem"),
							pb("0.625rem"),
							minBs("3rem"),
							when("& > svg", [is(5), bs(5)]),
						]),
						/**
						 * A glyph beside a label carries its own side bearing, so the padding on that
						 * side drops one step and the glyph and the words read as evenly inset.
						 */
						when("&[data-glyph-start]:has(> svg:first-child)", [
							pis("0.75rem"),
							when('&[data-size="sm"]', pis("0.5rem")),
							when('&[data-size="lg"]', pis("1rem")),
						]),
						when("&[data-glyph-end]:has(> svg:last-child)", [
							pie("0.75rem"),
							when('&[data-size="sm"]', pie("0.5rem")),
							when('&[data-size="lg"]', pie("1rem")),
						]),
						/**
						 * A toggle holding a glyph and nothing else is a target for that glyph alone, so it
						 * takes a square footprint as tall as its row, sized by the same custom properties
						 * as an icon-only button so a toolbar resizes both with one declaration.
						 */
						when("&[data-icon-only]", [
							shrink(),
							pi(0),
							pb(0),
							is("var(--ui-button-icon-size-md, 2.5rem)"),
							bs("var(--ui-button-icon-size-md, 2.5rem)"),
							minBs("var(--ui-button-icon-size-md, 2.5rem)"),
							when('&[data-size="sm"]', [
								is("var(--ui-button-icon-size-sm, 2rem)"),
								bs("var(--ui-button-icon-size-sm, 2rem)"),
								minBs("var(--ui-button-icon-size-sm, 2rem)"),
							]),
							when('&[data-size="lg"]', [
								is("var(--ui-button-icon-size-lg, 3rem)"),
								bs("var(--ui-button-icon-size-lg, 3rem)"),
								minBs("var(--ui-button-icon-size-lg, 3rem)"),
							]),
						]),
						text("sm"),
						data("size", "sm", text("xs")),
						data("size", "lg", text("base")),
						when('&[data-variant="solid"]', [
							when('&[data-color="brand"]', [
								bg("brand.bg-tint-hover"),
								fg("brand.fg"),
								hover(bg("brand.bg-tint-pressed")),
								active(bg("brand.bg-tint-pressed")),
								when('&[aria-pressed="true"]', [
									bg("brand.bg-solid"),
									fg("brand.fg-on-solid"),
									hover(bg("brand.bg-solid-hover")),
									active(bg("brand.bg-solid-pressed")),
								]),
							]),
							when('&[data-color="neutral"]', [
								bg("neutral.bg-tint-hover"),
								fg("neutral.fg"),
								hover(bg("neutral.bg-tint-pressed")),
								active(bg("neutral.bg-tint-pressed")),
								when('&[aria-pressed="true"]', [
									bg("neutral.bg-solid"),
									fg("neutral.fg-on-solid"),
									hover(bg("neutral.bg-solid-hover")),
									active(bg("neutral.bg-solid-pressed")),
								]),
							]),
							when('&[data-color="success"]', [
								bg("success.bg-tint-hover"),
								fg("success.fg"),
								hover(bg("success.bg-tint-pressed")),
								active(bg("success.bg-tint-pressed")),
								when('&[aria-pressed="true"]', [
									bg("success.bg-solid"),
									fg("success.fg-on-solid"),
									hover(bg("success.bg-solid-hover")),
									active(bg("success.bg-solid-pressed")),
								]),
							]),
							when('&[data-color="warning"]', [
								bg("warning.bg-tint-hover"),
								fg("warning.fg"),
								hover(bg("warning.bg-tint-pressed")),
								active(bg("warning.bg-tint-pressed")),
								when('&[aria-pressed="true"]', [
									bg("warning.bg-solid"),
									fg("warning.fg-on-solid"),
									hover(bg("warning.bg-solid-hover")),
									active(bg("warning.bg-solid-pressed")),
								]),
							]),
							when('&[data-color="danger"]', [
								bg("danger.bg-tint-hover"),
								fg("danger.fg"),
								hover(bg("danger.bg-tint-pressed")),
								active(bg("danger.bg-tint-pressed")),
								when('&[aria-pressed="true"]', [
									bg("danger.bg-solid"),
									fg("danger.fg-on-solid"),
									hover(bg("danger.bg-solid-hover")),
									active(bg("danger.bg-solid-pressed")),
								]),
							]),
						]),
						when('&[data-variant="outline"]', [
							border({ width: 1, noStyleDefault: true }),
							bg("transparent"),
						]),
						when('&[data-variant="ghost"]', bg("transparent")),
						when('&[data-variant="outline"]', [
							when('&[data-color="brand"]', [
								border("brand.border"),
								fg("brand.fg"),
								hover([bg("brand.bg-tint"), border("brand.border-hover")]),
								active(bg("brand.bg-tint-hover")),
							]),
							when('&[data-color="neutral"]', [
								border("neutral.border"),
								fg("neutral.fg"),
								hover([bg("neutral.bg-tint"), border("neutral.border-hover")]),
								active(bg("neutral.bg-tint-hover")),
							]),
							when('&[data-color="success"]', [
								border("success.border"),
								fg("success.fg"),
								hover([bg("success.bg-tint"), border("success.border-hover")]),
								active(bg("success.bg-tint-hover")),
							]),
							when('&[data-color="danger"]', [
								border("danger.border"),
								fg("danger.fg"),
								hover([bg("danger.bg-tint"), border("danger.border-hover")]),
								active(bg("danger.bg-tint-hover")),
							]),
							when('&[data-color="warning"]', [
								border("warning.border"),
								fg("warning.fg"),
								hover([bg("warning.bg-tint"), border("warning.border-hover")]),
								active(bg("warning.bg-tint-hover")),
							]),
						]),
						when('&[data-variant="ghost"]', [
							when('&[data-color="brand"]', [
								fg("brand.fg"),
								hover(bg("brand.bg-tint")),
								active(bg("brand.bg-tint-hover")),
							]),
							when('&[data-color="neutral"]', [
								fg("neutral.fg"),
								hover(bg("neutral.bg-tint-hover")),
								active(bg("neutral.bg-tint-pressed")),
							]),
							when('&[data-color="success"]', [
								fg("success.fg"),
								hover(bg("success.bg-tint")),
								active(bg("success.bg-tint-hover")),
							]),
							when('&[data-color="danger"]', [
								fg("danger.fg"),
								hover(bg("danger.bg-tint")),
								active(bg("danger.bg-tint-hover")),
							]),
							when('&[data-color="warning"]', [
								fg("warning.fg"),
								hover(bg("warning.bg-tint")),
								active(bg("warning.bg-tint-hover")),
							]),
						]),
						when('&[aria-pressed="true"]', [
							when(
								'&[data-variant="outline"][data-color="brand"], &[data-variant="ghost"][data-color="brand"]',
								bg("brand.bg-tint"),
							),
							when(
								'&[data-variant="outline"][data-color="neutral"], &[data-variant="ghost"][data-color="neutral"]',
								bg("neutral.bg-tint-pressed"),
							),
							when(
								'&[data-variant="outline"][data-color="success"], &[data-variant="ghost"][data-color="success"]',
								bg("success.bg-tint"),
							),
							when(
								'&[data-variant="outline"][data-color="danger"], &[data-variant="ghost"][data-color="danger"]',
								bg("danger.bg-tint"),
							),
							when(
								'&[data-variant="outline"][data-color="warning"], &[data-variant="ghost"][data-color="warning"]',
								bg("warning.bg-tint"),
							),
						]),
						when("&:disabled", opacity(50)),
						when("&:disabled", cursor("not-allowed")),
					],
					mix,
				)}
			>
				{children}
			</button>
		);
	};
}

/**
 * Prop types for {@link ToggleButtonGroup}.
 */
export namespace ToggleButtonGroup {
	/**
	 * Axis a group's toggle buttons lay out along: a single row, or a single
	 * column.
	 */
	export type Orientation = "horizontal" | "vertical";

	/**
	 * Every native `<div>` attribute, unchanged, plus `mix`. Each nested
	 * {@link ToggleButton} tracks its own `aria-pressed` and `name`/`value`
	 * independently; this host only contributes shared grouping and layout.
	 */
	export interface Props extends TagProps<"div"> {
		/** Layout axis. Defaults to {@link DEFAULT_GROUP_ORIENTATION}. */
		orientation?: Orientation;
	}
}

/**
 * Renders a `role="toolbar"` `<div>` laying a run of independently pressed
 * {@link ToggleButton} children out in a row, or a column when `orientation`
 * is `"vertical"`; each toggle button owns its own `aria-pressed` state, and this host contributes only shared layout and grouping.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the group's markup.
 * @example
 * <ToggleButtonGroup aria-label={t("editor.textStyle")}>
 * 	<ToggleButton aria-pressed={isBold} aria-label={t("editor.bold")}>
 * 		<BoldIcon />
 * 	</ToggleButton>
 * 	<ToggleButton aria-pressed={isItalic} aria-label={t("editor.italic")}>
 * 		<ItalicIcon />
 * 	</ToggleButton>
 * </ToggleButtonGroup>
 * @example
 * <ToggleButtonGroup aria-label={t("editor.alignment")} orientation="vertical">
 * 	<ToggleButton aria-pressed={align === "start"} aria-label={t("editor.alignStart")}>
 * 		<AlignStartIcon />
 * 	</ToggleButton>
 * 	<ToggleButton aria-pressed={align === "center"} aria-label={t("editor.alignCenter")}>
 * 		<AlignCenterIcon />
 * 	</ToggleButton>
 * </ToggleButtonGroup>
 */
export function ToggleButtonGroup(handle: Handle<ToggleButtonGroup.Props>) {
	return () => {
		let { orientation, mix, ...rest } = handle.props;
		let resolvedOrientation = orientation ?? DEFAULT_GROUP_ORIENTATION;

		return (
			<div
				data-orientation={resolvedOrientation}
				{...rest}
				mix={mergeMix(
					[
						attrs({ role: DEFAULT_GROUP_ROLE }),
						flex(),
						items("center"),
						gap("0.25rem"),
						when('&[data-orientation="vertical"]', [flexCol(), items("start")]),
					],
					mix,
				)}
			/>
		);
	};
}
