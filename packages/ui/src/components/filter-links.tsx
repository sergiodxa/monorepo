/**
 * A row of links that narrow one list, such as a feed filtered by post type, each with an
 * optional count and the current one marked with `aria-current="page"`. Every filter is a plain
 * address, so a filtered view is shareable and works without script.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "remix/component";

import { outline } from "@sdxc/u/color";
import { listStyle, mergeMix, raw } from "@sdxc/u/general";
import { hstack, shrink } from "@sdxc/u/layout";
import { noScrollbar } from "@sdxc/u/overflow";
import { m, p } from "@sdxc/u/size";
import { hover, when } from "@sdxc/u/state";
import { nowrap, tabularNums, textDecoration } from "@sdxc/u/typography";

import { interactiveTransition } from "../styles/interactive-transition.js";

/** Prop types for {@link FilterLinks}. */
export namespace FilterLinks {
	/** `data-*` attributes a caller adds to one filter's `<a>`, such as a `data-kind` to style it by. */
	export type LinkData = Record<`data-${string}`, string | number | boolean | undefined>;

	/** One filter: where it leads and what it shows. */
	export interface Item {
		/** What the link says; a node may lead with a mark of its own, such as a coloured dot. */
		label: RemixNode;
		href: string;
		/** How many entries the filter keeps, shown after the label. */
		count?: number;
		/** Marks the filter the page is showing, announced as the current page. */
		current?: boolean;
		/** Styles merged over this one link's own, so a caller can mark each filter apart. */
		mix?: TagProps<"a">["mix"];
		/** `data-*` attributes for this one link's `<a>`. */
		attrs?: LinkData;
	}

	/**
	 * The custom properties the row reads, set on the root through `mix` or `style`. Each one
	 * falls back to the default look, so a caller sets only what it changes.
	 */
	export interface CustomProperties {
		/** Space between links. */
		"--ui-filter-links-gap"?: string;
		/**
		 * A margin before every link but the first, 0 by default; with a 0 gap, minus the border
		 * width joins bordered links into one segmented line, the hovered or current one on top.
		 */
		"--ui-filter-links-link-overlap"?: string;
		/** A link's padding, block then inline. */
		"--ui-filter-links-link-padding"?: string;
		/** A link's corner radius; a pill by default. */
		"--ui-filter-links-link-radius"?: string;
		/** A link's border width; 0 by default. */
		"--ui-filter-links-link-border-width"?: string;
		/** A link's border style, drawn once a width is set. */
		"--ui-filter-links-link-border-style"?: string;
		/** A link's border colour. */
		"--ui-filter-links-link-border-color"?: string;
		/** A link's background. */
		"--ui-filter-links-link-bg"?: string;
		/** A link's text colour. */
		"--ui-filter-links-link-fg"?: string;
		/** A link's background under the pointer. */
		"--ui-filter-links-link-hover-bg"?: string;
		/** A link's text colour under the pointer. */
		"--ui-filter-links-link-hover-fg"?: string;
		/** A link's border colour under the pointer; its resting border colour by default. */
		"--ui-filter-links-link-hover-border-color"?: string;
		/** A link's typeface; the surrounding text's by default. */
		"--ui-filter-links-link-font-family"?: string;
		/** A link's font size. */
		"--ui-filter-links-link-font-size"?: string;
		/** A link's font weight. */
		"--ui-filter-links-link-font-weight"?: string;
		/** A link's text transform, such as `uppercase` for small-caps labels. */
		"--ui-filter-links-link-text-transform"?: string;
		/** A link's letter spacing. */
		"--ui-filter-links-link-letter-spacing"?: string;
		/** The current link's background. */
		"--ui-filter-links-current-bg"?: string;
		/** The current link's text colour. */
		"--ui-filter-links-current-fg"?: string;
		/** The current link's border colour; the other links' by default. */
		"--ui-filter-links-current-border-color"?: string;
		/** How strongly a count shows beside its label. */
		"--ui-filter-links-count-opacity"?: string;
		/** A count's typeface; the link's by default. */
		"--ui-filter-links-count-font-family"?: string;
		/** A count's font size, `0.85em` of the link's by default. */
		"--ui-filter-links-count-font-size"?: string;
		/** A count's text colour; the link's by default. */
		"--ui-filter-links-count-fg"?: string;
	}

	/** Props accepted by {@link FilterLinks}; the host is a `<nav>`. */
	export interface Props extends Omit<TagProps<"nav">, "children"> {
		/** The landmark's accessible name, such as "Filter by type". */
		label: string;
		items: Item[];
		/** Wraps the links onto more lines on a narrow screen, in place of scrolling sideways. */
		wrap?: boolean;
	}
}

/**
 * Renders a `<nav>` holding one line of filter links. On a screen too narrow for every filter
 * the line scrolls sideways with its scrollbar hidden, or wraps onto more lines with `wrap`.
 * Restyle every link at once by setting {@link FilterLinks.CustomProperties} on the root.
 *
 * @param handle Runtime handle carrying the host `<nav>`'s props.
 * @returns The render function producing the filter row's markup.
 * @example
 * <FilterLinks
 * 	label="Filter by type"
 * 	items={[
 * 		{ label: "Everything", href: "/", count: 42, current: true },
 * 		{ label: "Notes", href: "/?type=notes", count: 17 },
 * 	]}
 * />
 * @example
 * <FilterLinks label="Filter by type" items={items} mix={[raw({ "--ui-filter-links-link-radius": "0" })]} />
 */
export function FilterLinks(handle: Handle<FilterLinks.Props>) {
	return () => {
		let { label, items, wrap = false, mix, ...rest } = handle.props;

		return (
			<nav
				data-slot="filter-links"
				{...rest}
				aria-label={label}
				mix={mergeMix(
					wrap
						? []
						: [raw({ overflowX: "auto", overscrollBehaviorInline: "contain" }), noScrollbar()],
					mix,
				)}
			>
				<ul
					mix={[
						m(0),
						p(0),
						listStyle("none"),
						hstack({ align: "center" }),
						raw({ gap: "var(--ui-filter-links-gap, calc(var(--ui-spacing, 0.25rem) * 1.5))" }),
						wrap ? raw({ flexWrap: "wrap" }) : null,
					]}
				>
					{items.map((item) => (
						<li
							mix={[
								shrink(0),
								when("& + &", raw({ marginInlineStart: "var(--ui-filter-links-link-overlap, 0)" })),
							]}
						>
							<a
								data-slot="filter-links-link"
								{...item.attrs}
								href={item.href}
								aria-current={item.current ? "page" : undefined}
								mix={mergeMix(filterLink(), item.mix)}
							>
								{item.label}
								{item.count === undefined ? null : (
									<span
										data-slot="filter-links-count"
										mix={[
											tabularNums(),
											raw({
												fontFamily: "var(--ui-filter-links-count-font-family, inherit)",
												fontSize: "var(--ui-filter-links-count-font-size, 0.85em)",
												color: "var(--ui-filter-links-count-fg, inherit)",
												opacity: "var(--ui-filter-links-count-opacity, 0.7)",
											}),
										]}
									>
										{item.count}
									</span>
								)}
							</a>
						</li>
					))}
				</ul>
			</nav>
		);
	};
}

/**
 * One filter link: a pill holding its label and count. Every visible choice reads a
 * `--ui-filter-links-*` property with the default as its fallback, so a caller restyles every
 * link from the root.
 */
function filterLink() {
	return [
		interactiveTransition(),
		hstack({ gap: 1.5, align: "baseline" }),
		nowrap(),
		textDecoration("none"),
		raw({
			position: "relative",
			padding: "var(--ui-filter-links-link-padding, 0.375rem 0.875rem)",
			borderRadius: "var(--ui-filter-links-link-radius, var(--ui-radius-full, 9999px))",
			borderWidth: "var(--ui-filter-links-link-border-width, 0)",
			borderStyle: "var(--ui-filter-links-link-border-style, solid)",
			borderColor: "var(--ui-filter-links-link-border-color, transparent)",
			backgroundColor: "var(--ui-filter-links-link-bg, transparent)",
			color: "var(--ui-filter-links-link-fg, var(--ui-neutral-fg))",
			fontFamily: "var(--ui-filter-links-link-font-family, inherit)",
			fontSize: "var(--ui-filter-links-link-font-size, var(--ui-text-sm, 0.875rem))",
			lineHeight: "var(--ui-leading-sm, calc(1.25 / 0.875))",
			fontWeight: "var(--ui-filter-links-link-font-weight, 500)",
			textTransform: "var(--ui-filter-links-link-text-transform, none)",
			letterSpacing: "var(--ui-filter-links-link-letter-spacing, normal)",
		}),
		hover(
			raw({
				zIndex: "1",
				backgroundColor: "var(--ui-filter-links-link-hover-bg, var(--ui-neutral-bg-tint))",
				color: "var(--ui-filter-links-link-hover-fg, var(--ui-neutral-fg-emphasis))",
				borderColor:
					"var(--ui-filter-links-link-hover-border-color, var(--ui-filter-links-link-border-color, transparent))",
			}),
		),
		/**
		 * The row clips anything past its edges to scroll sideways, so the focus ring draws just
		 * inside the link, where the clip never cuts it.
		 */
		when("&:focus-visible", [outline({ color: "brand.ring", offset: -2 }), raw({ zIndex: "1" })]),
		when(
			'&[aria-current="page"]',
			raw({
				zIndex: "1",
				backgroundColor: "var(--ui-filter-links-current-bg, var(--ui-neutral-bg-solid))",
				color: "var(--ui-filter-links-current-fg, var(--ui-neutral-fg-on-solid))",
				borderColor:
					"var(--ui-filter-links-current-border-color, var(--ui-filter-links-link-border-color, transparent))",
			}),
		),
	];
}
