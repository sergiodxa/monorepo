/**
 * A navigation action styled to read as a button rather than inline text —
 * "View project", "Download", a dialog's "Cancel" that also navigates away.
 * Its host renders as a native `<a>`, sharing {@link Button}'s semantic
 * color role, visual weight variant, and size so a link and a button placed
 * side by side render pixel-identical.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { bg, border, fg, outline } from "@sdxc/u/color";
import { opacity } from "@sdxc/u/effects";
import { cursor, pointerEvents, raw, userSelect, mergeMix } from "@sdxc/u/general";
import { gap, inlineFlex, items, justify, shrink } from "@sdxc/u/layout";
import { bs, is, maxIs, minBs, pb, pi, pie, pis } from "@sdxc/u/size";
import { active, data, hover, when } from "@sdxc/u/state";
import { text } from "@sdxc/u/typography";

import type { LinkPrefetch } from "../utils/link-prefetch.js";
import type { SemanticColor } from "../utils/semantic-color.js";

import { hitArea } from "../styles/hit-area.js";
import { interactiveTransition } from "../styles/interactive-transition.js";
import { surfaceControl } from "../styles/surface-control.js";
import { glyphEdges } from "../utils/glyph-edges.js";
import { prefetchAttribute, rendersPrefetchHint } from "../utils/link-prefetch.js";

import { CtaGroup } from "./cta-group.js";

/** Semantic color role {@link LinkButton} falls back to when `color` is omitted. */
const DEFAULT_COLOR: LinkButton.Color = "neutral";

/** Visual weight {@link LinkButton} falls back to when `variant` is omitted. */
const DEFAULT_VARIANT: LinkButton.Variant = "solid";

/** Size variant {@link LinkButton} falls back to when `size` is omitted. */
const DEFAULT_SIZE: LinkButton.Size = "md";

/** Prefetch mode {@link LinkButton} falls back to when `prefetch` is omitted. */
const DEFAULT_PREFETCH: LinkButton.Prefetch = "none";

/**
 * Prop types for {@link LinkButton}.
 */
export namespace LinkButton {
	/**
	 * Semantic color role, each mapped to its matching `--ui-*` variables.
	 */
	export type Color = SemanticColor;

	/**
	 * Visual weight the link renders with: a solid fill with an on-solid
	 * foreground, a transparent fill with a strong colored border, a fully
	 * transparent fill with just a colored label, or a raised `surface` fill with
	 * the emphasis ink and a tactile edge — a secondary that reads as a control
	 * beside a solid primary, and turns translucent inside inverse and brand bands.
	 */
	export type Variant = "solid" | "outline" | "ghost" | "surface";

	/**
	 * Size variant controlling the link's padding and font size.
	 * Inside a {@link CtaGroup} an omitted size takes the group's, so a hero row
	 * sizes every action at once; `"md"` is the 40px landing CTA.
	 */
	export type Size = "sm" | "md" | "lg";

	/**
	 * When the destination starts loading: on intent, once in the viewport, on
	 * render through a `<link rel="prefetch">` that also serves full-document
	 * navigations, or only on navigation (`"none"`).
	 */
	export type Prefetch = LinkPrefetch;

	/**
	 * Props accepted by {@link LinkButton}. A type alias rather than an
	 * interface, since the native anchor props resolve to an intersection
	 * type that TypeScript can't use in an `extends` clause.
	 */
	export type Props = TagProps<"a"> & {
		/** Semantic color role. Defaults to {@link DEFAULT_COLOR}. */
		color?: Color;
		/** Visual weight. Defaults to {@link DEFAULT_VARIANT}. */
		variant?: Variant;
		/** Size variant. Defaults to {@link DEFAULT_SIZE}. */
		size?: Size;
		/**
		 * Prefetch mode, for links whose GET is safe to repeat. `"render"` suits
		 * multi-page navigations; a list keeps it to its first few items, since each
		 * hint is a request on page load. Defaults to {@link DEFAULT_PREFETCH}.
		 */
		prefetch?: Prefetch;
	};
}

/**
 * Renders a native `<a>` host, colored and shaped through the same color,
 * variant, and size data attributes as {@link Button}. `aria-disabled="true"`
 * keeps it focusable while dimmed, so drop `href` too for full inertness.
 *
 * @param handle Runtime handle carrying the host `<a>`'s props.
 * @returns The render function producing the link's markup.
 * @example
 * <LinkButton href="/projects/new" prefetch="intent">{t("actions.createProject")}</LinkButton>
 * @example
 * <LinkButton href="/projects" color="neutral" variant="outline" size="sm">{t("actions.cancel")}</LinkButton>
 * @example
 * <LinkButton href="/export/report.csv" download aria-disabled={!hasReport || undefined}>{t("actions.download")}</LinkButton>
 */
export function LinkButton(handle: Handle<LinkButton.Props>) {
	return () => {
		let { color, variant, size, prefetch, children, mix, ...rest } = handle.props;
		let resolvedColor = color ?? DEFAULT_COLOR;
		let resolvedVariant = variant ?? DEFAULT_VARIANT;
		let group = handle.context.get(CtaGroup) as CtaGroup.Context | undefined;
		let resolvedSize = size ?? group?.size ?? DEFAULT_SIZE;
		let resolvedPrefetch = prefetch ?? DEFAULT_PREFETCH;
		let edges = glyphEdges(children);

		return (
			<>
				<a
					{...rest}
					data-color={resolvedColor}
					data-variant={resolvedVariant}
					data-size={resolvedSize}
					data-rmx-prefetch={prefetchAttribute(resolvedPrefetch)}
					data-glyph-start={edges.start || undefined}
					data-glyph-end={edges.end || undefined}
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
							justify("center"),
							gap(2),
							/**
							 * A glyph inside a link button is measured and held at size by the same rules
							 * `Button` states, for the same reasons: it is sized against the label beside
							 * it so the row keeps the height its text and padding ask for, and it never
							 * shrinks, since the default `flex-shrink: 1` would compress the glyph rather
							 * than the words and a squashed icon reads as a rendering fault. The page reset caps
							 * an svg at 100% of its container, which WebKit resolves to zero where the button
							 * is squeezed to its smallest width, so the glyph lifts that cap.
							 */
							when("& > svg", [shrink(), is(4), bs(4), maxIs("none")]),
							raw({
								borderRadius: "var(--ui-button-radius, var(--ui-radius-md, 0.375rem))",
								fontWeight: "var(--ui-button-weight, 500)",
							}),
							/** A small control reaches `--ui-target-size` however a consumer positions it. */
							hitArea({ anchor: "flex-center" }),
							pi(4),
							pb(2),
							/**
							 * Every variant carries the same border width, colored to match its
							 * own fill (transparent for ghost), so solid, outline, and ghost
							 * render at the same footprint.
							 */
							border({ width: 1 }),
							/**
							 * The row measure is stated, so the control lines up with a field of the same size when
							 * a Group fuses the two, and still grows when a long label wraps.
							 */
							minBs("2.5rem"),

							data("size", "sm", [pi(3), pb(1.5), minBs("2rem"), when("& > svg", [is(3), bs(3)])]),
							data("size", "lg", [
								pi(5),
								pb(2.5),
								text("base"),
								minBs("3rem"),
								when("& > svg", [is(5), bs(5)]),
							]),
							/**
							 * A glyph beside a label carries its own side bearing, so the padding on that
							 * side drops one step and the glyph and the words read as evenly inset.
							 */
							when("&[data-glyph-start]:has(> svg:first-child)", [
								pis(3),
								data("size", "sm", pis(2)),
								data("size", "lg", pis(4)),
							]),
							when("&[data-glyph-end]:has(> svg:last-child)", [
								pie(3),
								data("size", "sm", pie(2)),
								data("size", "lg", pie(4)),
							]),

							data("variant", "solid", [
								data("color", "brand", [
									bg("brand.solid"),
									border("brand.solid"),
									fg("brand.onSolid"),
									hover([bg("brand.bg-solid-hover"), border("brand.bg-solid-hover")]),
									active([bg("brand.bg-solid-pressed"), border("brand.bg-solid-pressed")]),
								]),
								data("color", "neutral", [
									bg("neutral.solid"),
									border("neutral.solid"),
									fg("neutral.onSolid"),
									hover([bg("neutral.bg-solid-hover"), border("neutral.bg-solid-hover")]),
									active([bg("neutral.bg-solid-pressed"), border("neutral.bg-solid-pressed")]),
								]),
								data("color", "success", [
									bg("success.solid"),
									border("success.solid"),
									fg("success.onSolid"),
									hover([bg("success.bg-solid-hover"), border("success.bg-solid-hover")]),
									active([bg("success.bg-solid-pressed"), border("success.bg-solid-pressed")]),
								]),
								data("color", "warning", [
									bg("warning.solid"),
									border("warning.solid"),
									fg("warning.onSolid"),
									hover([bg("warning.bg-solid-hover"), border("warning.bg-solid-hover")]),
									active([bg("warning.bg-solid-pressed"), border("warning.bg-solid-pressed")]),
								]),
								data("color", "danger", [
									bg("danger.solid"),
									border("danger.solid"),
									fg("danger.onSolid"),
									hover([bg("danger.bg-solid-hover"), border("danger.bg-solid-hover")]),
									active([bg("danger.bg-solid-pressed"), border("danger.bg-solid-pressed")]),
								]),
							]),

							/**
							 * Each variant's resting fill sits in the same block as its hover and active
							 * fills, so the state rules win on specificity and keep winning whatever order
							 * a page first uses the classes in.
							 */
							data("variant", "outline", [
								bg("transparent"),
								data("color", "brand", [
									border("brand"),
									fg("brand"),
									hover([bg("brand.tint"), border("brand.border-hover")]),
									active(bg("brand.bg-tint-hover")),
								]),
								data("color", "neutral", [
									border("neutral"),
									fg("neutral.emphasis"),
									hover([bg("neutral.tint"), border("neutral.border-hover")]),
									active(bg("neutral.bg-tint-hover")),
								]),
								data("color", "success", [
									border("success"),
									fg("success"),
									hover([bg("success.tint"), border("success.border-hover")]),
									active(bg("success.bg-tint-hover")),
								]),
								data("color", "warning", [
									border("warning"),
									fg("warning"),
									hover([bg("warning.tint"), border("warning.border-hover")]),
									active(bg("warning.bg-tint-hover")),
								]),
								data("color", "danger", [
									border("danger"),
									fg("danger"),
									hover([bg("danger.tint"), border("danger.border-hover")]),
									active(bg("danger.bg-tint-hover")),
								]),
							]),

							data("variant", "ghost", [
								bg("transparent"),
								border("transparent"),
								data("color", "brand", [
									fg("brand"),
									hover(bg("brand.tint")),
									active(bg("brand.bg-tint-hover")),
								]),
								data("color", "neutral", [
									fg("neutral.emphasis"),
									hover(bg("neutral.bg-tint-hover")),
									active(bg("neutral.bg-tint-pressed")),
								]),
								data("color", "success", [
									fg("success"),
									hover(bg("success.tint")),
									active(bg("success.bg-tint-hover")),
								]),
								data("color", "warning", [
									fg("warning"),
									hover(bg("warning.tint")),
									active(bg("warning.bg-tint-hover")),
								]),
								data("color", "danger", [
									fg("danger"),
									hover(bg("danger.tint")),
									active(bg("danger.bg-tint-hover")),
								]),
							]),

							data("variant", "surface", surfaceControl()),

							when('&[aria-disabled="true"]', opacity(50)),
							when('&[aria-disabled="true"]', [cursor("not-allowed"), pointerEvents()]),

							cursor("default"),
							userSelect(),

							text("sm"),

							data("size", "sm", text("xs")),
						],
						mix,
					)}
				>
					{children}
				</a>
				{rendersPrefetchHint(resolvedPrefetch, rest.href) && (
					<link rel="prefetch" href={rest.href} />
				)}
			</>
		);
	};
}
