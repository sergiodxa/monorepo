/**
 * A two-link pager for a feed paged in time or a sequence read in order: "Newer" and "Older",
 * or "Previous" and "Next", at the two ends of one row with an arrow pointing each way, stacked
 * when the pager is narrow. A missing side leaves the other link at its own end.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "remix/component";

import { ArrowLeftIcon, ArrowRightIcon } from "@sdxc/icons";
import { outline } from "@sdxc/u/color";
import { mergeMix, raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { hover, when } from "@sdxc/u/state";
import { overflowWrap, text, textAlign, textDecoration } from "@sdxc/u/typography";

import { interactiveTransition } from "../styles/interactive-transition.js";

/** The landmark name {@link Pager} announces when `label` is omitted. */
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

/** Prop types for {@link Pager}. */
export namespace Pager {
	/** One end of the pager: where it leads and what it says. */
	export interface Link {
		href: string;
		/** What the link says, such as "Older" or the title of the post it leads to. */
		label: RemixNode;
		/** A small line over the label naming the direction, such as "Previous" over a post title. */
		caption?: RemixNode;
		/**
		 * The link's relation to this page. Defaults to `"prev"` for `previous` and `"next"` for
		 * `next`; a feed that puts older posts first passes the relation its order means.
		 */
		rel?: string;
	}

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

	/** Props accepted by {@link Pager}; the host is a `<nav>`. */
	export interface Props extends Omit<TagProps<"nav">, "children"> {
		/** The link at the row's start, drawn with an arrow pointing back. */
		previous?: Link;
		/** The link at the row's end, drawn with an arrow pointing forward. */
		next?: Link;
		/**
		 * The landmark's accessible name.
		 *
		 * @default "Pagination"
		 */
		label?: string;
		/**
		 * How the links sit. `"auto"` makes the root a size container, so give it a width
		 * of its own inside a shrink-to-fit parent.
		 *
		 * @default "auto"
		 */
		layout?: Layout;
		/** Where the reader is, centred between the links, such as "Page 2 of 5". */
		children?: RemixNode;
	}
}

/**
 * Renders a `<nav>` laid out as three columns, so each link stays at its own end whether or not
 * the other exists, with `children` centred between them; under 30rem wide the links stack, each
 * full width. A link's `caption` stacks over its label; restyle both through {@link Pager.CustomProperties}.
 *
 * @param handle Runtime handle carrying the host `<nav>`'s props.
 * @returns The render function producing the pager's markup.
 * @example
 * <Pager previous={{ href: "/?page=1", label: "Newer" }} next={{ href: "/?page=3", label: "Older" }}>
 * 	Page 2 of 5
 * </Pager>
 * @example
 * <Pager next={{ href: "/?page=2", label: "Older posts" }} />
 * @example
 * <Pager layout="stack" previous={{ href: "/posts/one", caption: "Previous", label: "The first post" }} />
 */
export function Pager(handle: Handle<Pager.Props>) {
	return () => {
		let { previous, next, label, layout = DEFAULT_LAYOUT, children, mix, ...rest } = handle.props;

		return (
			<nav
				data-slot="pager"
				{...rest}
				data-pager-layout={layout}
				aria-label={label ?? DEFAULT_LABEL}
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
						raw({ display: "grid", alignItems: "center" }),
						...placed(
							layout,
							{ gridTemplateColumns: "minmax(0, 1fr) auto minmax(0, 1fr)", gap: "1rem" },
							{ gridTemplateColumns: "minmax(0, 1fr)", gap: "0.5rem" },
						),
					]}
				>
					{previous ? (
						<a
							href={previous.href}
							rel={previous.rel ?? "prev"}
							data-slot="pager-previous"
							mix={[
								...pagerLink(),
								...placed(
									layout,
									{ ...ROW_LINK, gridColumn: "1", justifySelf: "start" },
									STACKED_LINK,
								),
							]}
						>
							<ArrowLeftIcon size={16} mix={mirrored()} />
							<PagerText link={previous} align="start" />
						</a>
					) : null}
					{children === undefined ? null : (
						<span
							data-slot="pager-status"
							mix={[
								raw({ color: "var(--ui-pager-status-fg, var(--ui-neutral-fg-muted))" }),
								text("sm"),
								textAlign("center"),
								...placed(layout, { gridColumn: "2" }, { gridColumn: "1 / -1" }),
							]}
						>
							{children}
						</span>
					)}
					{next ? (
						<a
							href={next.href}
							rel={next.rel ?? "next"}
							data-slot="pager-next"
							mix={[
								...pagerLink(),
								raw({ justifyContent: "flex-end" }),
								textAlign("end"),
								...placed(
									layout,
									{ ...ROW_LINK, gridColumn: "3", justifySelf: "end" },
									STACKED_LINK,
								),
							]}
						>
							<PagerText link={next} align="end" />
							<ArrowRightIcon size={16} mix={mirrored()} />
						</a>
					) : null}
				</div>
			</nav>
		);
	};
}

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

namespace PagerText {
	export interface Props {
		link: Pager.Link;
		align: "start" | "end";
	}
}

/** A link's words: its caption, when it has one, stacked over its label at the link's own end. */
function PagerText(handle: Handle<PagerText.Props>) {
	return () => {
		let { link, align } = handle.props;
		return (
			<span data-slot="pager-text" mix={[vstack({ align }), raw({ minInlineSize: "0" })]}>
				{link.caption === undefined ? null : (
					<span
						data-slot="pager-caption"
						mix={[
							raw({
								color: "var(--ui-pager-caption-fg, var(--ui-neutral-fg-muted))",
								fontSize: "var(--ui-pager-caption-font-size, var(--ui-text-xs, 0.75rem))",
								lineHeight: "var(--ui-leading-xs, calc(1 / 0.75))",
								fontWeight: "400",
							}),
						]}
					>
						{link.caption}
					</span>
				)}
				<span data-slot="pager-label">{link.label}</span>
			</span>
		);
	};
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
