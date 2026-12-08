/**
 * A two-link pager for a feed paged in time or a sequence read in order, built from parts:
 * "Newer" and "Older", or "Previous" and "Next", at the two ends of one row with an arrow
 * pointing each way, stacked when narrow. A missing side leaves the other link at its own end.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { ArrowLeftIcon, ArrowRightIcon } from "@sdxc/icons";
import { outline } from "@sdxc/u/color";
import { mergeMix, raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { hover, when } from "@sdxc/u/state";
import { overflowWrap, text, textAlign, textDecoration } from "@sdxc/u/typography";

import { interactiveTransition } from "../styles/interactive-transition.js";

/** The landmark name {@link Pager} announces when `aria-label` is omitted. */
const DEFAULT_LABEL = "Pagination";

/** How {@link Pager} lays out its links when `layout` is omitted. */
const DEFAULT_LAYOUT: Pager.Layout = "auto";

/** The container an `"auto"` pager names on its root, so it answers its own width. */
const CONTAINER = "ui-pager";

/** The pager's own width below which an `"auto"` pager stacks its links. */
const STACK_BELOW = "30rem";

/** A link's width while the links share one row. */
const ROW_LINK = { inlineSize: "var(--ui-pager-link-inline-size, auto)" };

/** A link's place in a stacked pager: its own full-width line, previous above next. */
const STACKED_LINK = { gridColumn: "1 / -1", justifySelf: "stretch", inlineSize: "100%" };

/** Prop types for {@link Pager} and its parts. */
export namespace Pager {
	/** What the pager shares with its parts. */
	export interface Context {
		layout: Layout;
	}

	/**
	 * Every native `<a>` attribute; `rel` defaults to `"prev"` on {@link Pager.Previous} and
	 * `"next"` on {@link Pager.Next}, and a feed that puts older posts first passes the
	 * relation its order means.
	 */
	export type LinkProps = TagProps<"a"> & { href: string };

	/** Every native `<span>` attribute. */
	export interface SpanProps extends TagProps<"span"> {}

	/**
	 * The custom properties the pager reads, set on the root through `mix` or `style`. Each one
	 * falls back to the default look, so a caller sets only what it changes.
	 */
	export interface CustomProperties {
		/** A link's padding, block then inline. */
		"--ui-pager-link-padding"?: string;
		/** A link's corner radius. */
		"--ui-pager-link-radius"?: string;
		/** A link's border colour. */
		"--ui-pager-link-border-color"?: string;
		/** A link's background. */
		"--ui-pager-link-bg"?: string;
		/** A link's text colour. */
		"--ui-pager-link-fg"?: string;
		/** A link's font weight. */
		"--ui-pager-link-font-weight"?: string;
		/** A link's background under the pointer. */
		"--ui-pager-link-hover-bg"?: string;
		/** A link's text colour under the pointer; its resting colour by default. */
		"--ui-pager-link-hover-fg"?: string;
		/** A link's border colour under the pointer. */
		"--ui-pager-link-hover-border-color"?: string;
		/** A link's width in a row, where `100%` fills its half; stacked links are always full width. */
		"--ui-pager-link-inline-size"?: string;
		/** The caption's text colour. */
		"--ui-pager-caption-fg"?: string;
		/** The caption's font size. */
		"--ui-pager-caption-font-size"?: string;
		/** The status line's text colour. */
		"--ui-pager-status-fg"?: string;
	}

	/**
	 * How the links sit: `"row"` at the two ends of one line, `"stack"` previous above next,
	 * each full width, and `"auto"` a row that stacks when the pager itself is under 30rem.
	 */
	export type Layout = "row" | "stack" | "auto";

	/**
	 * Every native `<nav>` attribute; the landmark is named "Pagination" unless the caller
	 * passes its own `aria-label`.
	 */
	export interface Props extends TagProps<"nav"> {
		/**
		 * How the links sit. `"auto"` makes the root a size container, so give it a width
		 * of its own inside a shrink-to-fit parent.
		 *
		 * @default "auto"
		 */
		layout?: Layout;
	}
}

/**
 * Renders a `<nav>` laid out as three columns, so {@link Pager.Previous} and {@link Pager.Next}
 * each stay at their own end whether or not the other exists, with a {@link Pager.Status} centred
 * between them; under 30rem wide the links stack. Restyle through {@link Pager.CustomProperties}.
 *
 * @param handle Runtime handle carrying the host `<nav>`'s props.
 * @returns The render function producing the pager's markup.
 * @example
 * <Pager>
 * 	<Pager.Previous href="/?page=1">Newer</Pager.Previous>
 * 	<Pager.Status>Page 2 of 5</Pager.Status>
 * 	<Pager.Next href="/?page=3">Older</Pager.Next>
 * </Pager>
 * @example
 * <Pager layout="stack">
 * 	<Pager.Previous href="/posts/one"><Pager.Caption>Previous</Pager.Caption><Pager.Label>The first post</Pager.Label></Pager.Previous>
 * </Pager>
 */
export function Pager(handle: Handle<Pager.Props, Pager.Context>) {
	return () => {
		let { layout = DEFAULT_LAYOUT, children, mix, ...rest } = handle.props;
		handle.context.set({ layout });

		return (
			<nav
				data-slot="pager"
				aria-label={DEFAULT_LABEL}
				{...rest}
				data-pager-layout={layout}
				mix={mergeMix(
					layout === "auto"
						? [raw({ containerType: "inline-size", containerName: CONTAINER })]
						: [],
					mix,
				)}
			>
				<div
					data-slot="pager-row"
					mix={[
						raw({ display: "grid", alignItems: "stretch" }),
						...placed(
							layout,
							{ gridTemplateColumns: "minmax(0, 1fr) auto minmax(0, 1fr)", gap: "1rem" },
							{ gridTemplateColumns: "minmax(0, 1fr)", gap: "0.5rem" },
						),
					]}
				>
					{children}
				</div>
			</nav>
		);
	};
}

/**
 * The link at the row's start, with an arrow pointing back; its words stack at its start.
 *
 * @param handle Runtime handle carrying the link's props.
 * @returns The render function producing the link.
 */
Pager.Previous = function PagerPrevious(handle: Handle<Pager.LinkProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let layout = (handle.context.get(Pager) as Pager.Context | undefined)?.layout ?? DEFAULT_LAYOUT;
		return (
			<a
				rel="prev"
				data-slot="pager-previous"
				{...rest}
				mix={mergeMix(
					[
						...pagerLink(),
						...placed(layout, { ...ROW_LINK, gridColumn: "1", justifySelf: "start" }, STACKED_LINK),
					],
					mix,
				)}
			>
				<ArrowLeftIcon size={16} mix={mirrored()} />
				<span
					data-slot="pager-text"
					mix={[vstack({ align: "start" }), raw({ minInlineSize: "0", textWrap: "balance" })]}
				>
					{children}
				</span>
			</a>
		);
	};
};

/**
 * The link at the row's end, with an arrow pointing forward; its words stack at its end.
 *
 * @param handle Runtime handle carrying the link's props.
 * @returns The render function producing the link.
 */
Pager.Next = function PagerNext(handle: Handle<Pager.LinkProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let layout = (handle.context.get(Pager) as Pager.Context | undefined)?.layout ?? DEFAULT_LAYOUT;
		return (
			<a
				rel="next"
				data-slot="pager-next"
				{...rest}
				mix={mergeMix(
					[
						...pagerLink(),
						raw({ justifyContent: "flex-end" }),
						textAlign("end"),
						...placed(layout, { ...ROW_LINK, gridColumn: "3", justifySelf: "end" }, STACKED_LINK),
					],
					mix,
				)}
			>
				<span
					data-slot="pager-text"
					mix={[vstack({ align: "end" }), raw({ minInlineSize: "0", textWrap: "balance" })]}
				>
					{children}
				</span>
				<ArrowRightIcon size={16} mix={mirrored()} />
			</a>
		);
	};
};

/**
 * A small line over a link's label naming the direction, such as "Previous" over a post title.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the caption.
 */
Pager.Caption = function PagerCaption(handle: Handle<Pager.SpanProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="pager-caption"
				{...rest}
				mix={mergeMix(
					[
						raw({
							color: "var(--ui-pager-caption-fg, var(--ui-neutral-fg-muted))",
							fontSize: "var(--ui-pager-caption-font-size, var(--ui-text-xs, 0.75rem))",
							lineHeight: "var(--ui-leading-xs, calc(1 / 0.75))",
							fontWeight: "400",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * What a link says under its caption, such as "Older" or the title of the post it leads to.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the label.
 */
Pager.Label = function PagerLabel(handle: Handle<Pager.SpanProps>) {
	return () => <span data-slot="pager-label" {...handle.props} />;
};

/**
 * Where the reader is, centred between the links, such as "Page 2 of 5".
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the status line.
 */
Pager.Status = function PagerStatus(handle: Handle<Pager.SpanProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let layout = (handle.context.get(Pager) as Pager.Context | undefined)?.layout ?? DEFAULT_LAYOUT;
		return (
			<span
				data-slot="pager-status"
				{...rest}
				mix={mergeMix(
					[
						raw({
							color: "var(--ui-pager-status-fg, var(--ui-neutral-fg-muted))",
							alignSelf: "center",
						}),
						text("sm"),
						textAlign("center"),
						...placed(layout, { gridColumn: "2" }, { gridColumn: "1 / -1" }),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * An element's place in the row or in the stack, picked by `layout`; `"auto"` holds both
 * under mutually exclusive queries on the pager's own width, so neither overrides the other.
 *
 * @param layout The pager's layout.
 * @param row The styles while the links share one row.
 * @param stack The styles while the links stack.
 */
function placed(layout: Pager.Layout, row: Record<string, string>, stack: Record<string, string>) {
	if (layout === "row") return [raw(row)];
	if (layout === "stack") return [raw(stack)];
	return [
		raw({
			[`@container ${CONTAINER} (width >= ${STACK_BELOW})`]: row,
			[`@container ${CONTAINER} (width < ${STACK_BELOW})`]: stack,
		}),
	];
}

/**
 * A pager link: a bordered target holding its label and arrow, tinted on hover. Every visible
 * choice reads a `--ui-pager-*` property with the default as its fallback.
 */
function pagerLink() {
	return [
		interactiveTransition(),
		hstack({ gap: 2, align: "center" }),
		textDecoration("none"),
		overflowWrap("anywhere"),
		raw({
			boxSizing: "border-box",
			maxInlineSize: "100%",
			padding: "var(--ui-pager-link-padding, 0.5rem 0.875rem)",
			borderRadius: "var(--ui-pager-link-radius, var(--ui-radius-md, 0.375rem))",
			borderWidth: "1px",
			borderStyle: "solid",
			borderColor: "var(--ui-pager-link-border-color, var(--ui-neutral-border))",
			backgroundColor: "var(--ui-pager-link-bg, transparent)",
			color: "var(--ui-pager-link-fg, var(--ui-neutral-fg-emphasis))",
			fontWeight: "var(--ui-pager-link-font-weight, 500)",
		}),
		hover(
			raw({
				backgroundColor: "var(--ui-pager-link-hover-bg, var(--ui-neutral-bg-tint))",
				color:
					"var(--ui-pager-link-hover-fg, var(--ui-pager-link-fg, var(--ui-neutral-fg-emphasis)))",
				borderColor:
					"var(--ui-pager-link-hover-border-color, var(--ui-pager-link-border-color, var(--ui-neutral-border)))",
			}),
		),
		when("&:focus-visible", outline({ color: "brand.ring", offset: 2 })),
	];
}

/**
 * Keeps an arrow at full size beside a long label, and flips it in a right-to-left page, so
 * "back" always points toward the row's start.
 */
function mirrored() {
	return [raw({ flexShrink: "0" }), when("&:dir(rtl)", raw({ transform: "scaleX(-1)" }))];
}
