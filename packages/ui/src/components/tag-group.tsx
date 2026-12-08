/**
 * A labeled set of pill-shaped tags with an optional dismiss control per tag,
 * composing a grouping host, a wrapped list, and each tag's own pill and
 * remove button. A tag reads its color and size through the same `data-*`
 * contract as {@link Badge}, and its remove control renders through
 * {@link Button} as a native form submit, so removing a tag is an ordinary
 * server round-trip through whatever form the group sits inside, driven
 * entirely by the submitted control's `name`/`value` pair.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as ElementProps } from "@remix-run/component";

import { attrs } from "@remix-run/component";
import { XIcon } from "@sdxc/icons";
import { bg, fg, outline, outlineColor } from "@sdxc/u/color";
import { opacity, rounded } from "@sdxc/u/effects";
import { cursor, listStyle, vars, mergeMix } from "@sdxc/u/general";
import { flex, flexWrap, gap, inlineFlex, items, vstack } from "@sdxc/u/layout";
import { bs, is, m, mie, p, pb, pi } from "@sdxc/u/size";
import { active, data, hover, when } from "@sdxc/u/state";
import { text, weight } from "@sdxc/u/typography";

import type { SemanticColor } from "../utils/semantic-color.js";

import { interactiveTransition } from "../styles/interactive-transition.js";
import { warnIfNoAccessibleLabel } from "../utils/warn-if-no-accessible-name.js";

import { Button } from "./button.js";

/** `role="group"` applied to {@link TagGroup} through {@link attrs} unless a consumer supplies its own `role`. */
const DEFAULT_ROLE = "group";

/** Semantic color role {@link TagGroup.Tag} falls back to when `color` is omitted. */
const DEFAULT_COLOR: TagGroup.Color = "neutral";

/** Size variant {@link TagGroup.Tag} falls back to when `size` is omitted. */
const DEFAULT_SIZE: TagGroup.Size = "md";

/** Visible edge of {@link TagGroup.Remove}'s round glyph, small enough to sit inside a pill's line. */
const REMOVE_SIZE = "var(--ui-tag-remove-size, 1rem)";

/**
 * Prop types for {@link TagGroup} and its compound parts.
 */
export namespace TagGroup {
	/**
	 * Semantic color role, each mapped to its matching `--ui-*` variables —
	 * the same set {@link Badge} and {@link Button} use.
	 */
	export type Color = SemanticColor;

	/**
	 * Size variant controlling a tag's padding and font size.
	 */
	export type Size = "sm" | "md";

	/**
	 * Props accepted by {@link TagGroup}.
	 */
	export interface Props extends ElementProps<"div"> {}

	/**
	 * Props accepted by {@link TagGroup.List}.
	 */
	export interface ListProps extends ElementProps<"ul"> {}

	/**
	 * Props accepted by {@link TagGroup.Tag}. Set `aria-selected="true"` to
	 * mark a tag as the active member of a selectable set, and
	 * `aria-disabled="true"` to mute one, both read from native ARIA state.
	 */
	export interface TagProps extends ElementProps<"li"> {
		/** Semantic color role. Defaults to {@link DEFAULT_COLOR}. */
		color?: Color;
		/** Size variant. Defaults to {@link DEFAULT_SIZE}. */
		size?: Size;
	}

	/**
	 * Props accepted by {@link TagGroup.Remove}: every {@link Button.Props}
	 * field except the ones this component fixes, plus every native
	 * `<button>` attribute — `name`/`value` tell the form which tag to remove.
	 */
	export interface RemoveProps extends Omit<
		Button.Props,
		"children" | "variant" | "color" | "size" | "type" | "aria-label"
	> {
		/**
		 * Accessible label for the icon-only control — required, since the
		 * button carries no visible text for assistive technology to read.
		 */
		"aria-label": string;
	}
}

/**
 * Renders the group's `<div>` host, laying its {@link TagGroup.List} child
 * (and any preceding `Label`) out in a column with a small gap. Dev mode
 * warns when it lacks an accessible name for assistive technology.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the group's markup.
 * @example
 * <TagGroup aria-label={t("skills.label")}>
 * 	<TagGroup.List>
 * 		<TagGroup.Tag color="brand">{t("skills.design")}</TagGroup.Tag>
 * 		<TagGroup.Tag color="success">{t("skills.shipped")}</TagGroup.Tag>
 * 	</TagGroup.List>
 * </TagGroup>
 */
export function TagGroup(handle: Handle<TagGroup.Props>) {
	return () => {
		let { mix, ...rest } = handle.props;

		warnIfNoAccessibleLabel(
			handle.props,
			'TagGroup: a group with no "aria-label" or "aria-labelledby" needs one describing the set of tags — assistive technology has no accessible name to announce otherwise.',
		);

		return (
			<div
				{...rest}
				data-slot="tag-group"
				mix={mergeMix([attrs({ role: DEFAULT_ROLE }), vstack({ gap: 1 })], mix)}
			/>
		);
	};
}

/**
 * Renders the group's `<ul>` list, resetting native list markers and spacing
 * and laying {@link TagGroup.Tag} children out as a wrapped row with a small
 * gap between them.
 *
 * @param handle Runtime handle carrying the host `<ul>`'s props.
 * @returns The render function producing the list's markup.
 * @example
 * <TagGroup.List>
 * 	<TagGroup.Tag color="neutral">{t("filters.active")}</TagGroup.Tag>
 * 	<TagGroup.Tag color="neutral" size="sm">{t("filters.archived")}</TagGroup.Tag>
 * </TagGroup.List>
 */
TagGroup.List = function TagGroupList(handle: Handle<TagGroup.ListProps>) {
	return () => {
		let { mix, ...rest } = handle.props;

		return (
			<ul
				{...rest}
				data-slot="list"
				mix={mergeMix([flex(), flexWrap("wrap"), gap(2), m(0), p(0), listStyle()], mix)}
			/>
		);
	};
};

/**
 * Renders a single pill-shaped `<li>`, colored through the `data-color`
 * attribute contract shared with {@link Badge} and sized through
 * `data-size`. Compose {@link TagGroup.Remove} inside it for a dismissible tag.
 *
 * @param handle Runtime handle carrying the host `<li>`'s props.
 * @returns The render function producing the pill's markup.
 * @example
 * <TagGroup.Tag color="success">{t("status.shipped")}</TagGroup.Tag>
 * @example
 * <TagGroup.Tag color="danger" size="sm" aria-selected="true">
 * 	{t("status.blocked")}
 * </TagGroup.Tag>
 */
TagGroup.Tag = function TagGroupTag(handle: Handle<TagGroup.TagProps>) {
	return () => {
		let { color, size, mix, ...rest } = handle.props;
		let resolvedColor = color ?? DEFAULT_COLOR;
		let resolvedSize = size ?? DEFAULT_SIZE;

		return (
			<li
				{...rest}
				data-color={resolvedColor}
				data-size={resolvedSize}
				data-slot="tag"
				mix={mergeMix(
					[
						when("&:focus-visible", [
							outline({ color: "brand.ring", offset: 2 }),
							data("color", "neutral", outline("neutral.ring")),
							data("color", "success", outline("success.ring")),
							data("color", "warning", outline("warning.ring")),
							data("color", "danger", outline("danger.ring")),
						]),
						interactiveTransition(),
						inlineFlex(),
						items("center"),
						gap(1),
						rounded("full"),
						pi(3),
						pb(1),
						data("size", "sm", [pi(2), pb(0.5)]),
						data("color", "brand", [bg("brand.tint"), fg("brand")]),
						data("color", "success", [bg("success.tint"), fg("success")]),
						data("color", "warning", [bg("warning.tint"), fg("warning")]),
						data("color", "danger", [bg("danger.tint"), fg("danger")]),
						when('&[aria-selected="true"]', [bg("brand.solid"), fg("brand.onSolid"), weight(600)]),
						when('&[aria-disabled="true"]', opacity(50)),
						cursor("default"),
						text("sm"),
						data("size", "sm", text("xs")),
						data("color", "neutral", [bg("neutral.bg-tint-hover"), fg("neutral")]),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Renders a dismiss control for the tag it's composed inside: a small,
 * ghost-styled {@link Button} with an "X" glyph submitting as
 * `type="submit"`, colored from the ambient {@link TagGroup.Tag}'s `data-color`.
 *
 * @param handle Runtime handle carrying the host button's props.
 * @returns The render function producing the dismiss control's markup.
 * @example
 * <form method="post">
 * 	<TagGroup aria-label={t("filters.label")}>
 * 		<TagGroup.List>
 * 			<TagGroup.Tag color="brand">
 * 				{t("filters.remote")}
 * 				<TagGroup.Remove name="remove" value="remote" aria-label={t("filters.removeRemote")} />
 * 			</TagGroup.Tag>
 * 		</TagGroup.List>
 * 	</TagGroup>
 * </form>
 */
TagGroup.Remove = function TagGroupRemove(handle: Handle<TagGroup.RemoveProps>) {
	return () => {
		let { mix, ...rest } = handle.props;

		return (
			<Button
				{...rest}
				type="submit"
				variant="ghost"
				data-slot="remove"
				mix={mergeMix(
					[
						/**
						 * The control shrinks through Button's own icon-only measure, so it sits inside
						 * the pill's line instead of stretching the tag to a full button row, while
						 * Button's own hit area keeps its pointer target at `--ui-target-size`.
						 */
						vars({ "ui-button-icon-size-md": REMOVE_SIZE }),
						mie(-1),
						when('&[data-slot="remove"] > svg', [is(3), bs(3)]),
						fg("currentColor"),
						hover(bg("brand.bg-tint-hover")),
						when('[data-color="neutral"] &:hover', bg("neutral.bg-tint-hover")),
						when('[data-color="success"] &:hover', bg("success.bg-tint-hover")),
						when('[data-color="danger"] &:hover', bg("danger.bg-tint-hover")),
						when('[data-color="warning"] &:hover', bg("warning.bg-tint-hover")),
						active(bg("brand.bg-tint-pressed")),
						when('[data-color="neutral"] &:active', bg("neutral.bg-tint-pressed")),
						when('[data-color="success"] &:active', bg("success.bg-tint-pressed")),
						when('[data-color="danger"] &:active', bg("danger.bg-tint-pressed")),
						when('[data-color="warning"] &:active', bg("warning.bg-tint-pressed")),
						when("&:focus-visible", outlineColor("brand")),
						when('[data-color="neutral"] &:focus-visible', outlineColor("neutral")),
						when('[data-color="success"] &:focus-visible', outlineColor("success")),
						when('[data-color="danger"] &:focus-visible', outlineColor("danger")),
						when('[data-color="warning"] &:focus-visible', outlineColor("warning")),
					],
					mix,
				)}
			>
				<XIcon size={12} />
			</Button>
		);
	};
};
