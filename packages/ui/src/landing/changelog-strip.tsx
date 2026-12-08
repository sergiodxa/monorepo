/**
 * A "what's new" strip assembled from parts: recent releases as dated entries on one
 * continuous hairline, each marked by a dot on the rule. It shows a product's shipping
 * cadence in a single row, and on a phone the row scrolls sideways, one entry per snap.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { fg, outline } from "@sdxc/u/color";
import { combine, raw, mergeMix } from "@sdxc/u/general";
import { container } from "@sdxc/u/layout";
import { at } from "@sdxc/u/responsive";
import { focusVisible, when } from "@sdxc/u/state";
import { font, lineClamp, pretty, weight } from "@sdxc/u/typography";

import { Heading } from "../components/heading.js";

/** Container the strip queries to pick its column count. */
const STRIP_CONTAINER = "ui-changelog-strip";

/** Translucent ink the rule draws with. */
const HAIRLINE = "var(--ui-landing-hairline, color-mix(in oklch, CanvasText 8%, transparent))";

/** Room above the row for the dots, which rise 3px over the rule. */
const DOT_ROOM = "4px";

/**
 * Prop types for {@link ChangelogStrip} and its entries.
 */
export namespace ChangelogStrip {
	/**
	 * Column count at each container step; a missing step keeps the one below it, and a row
	 * with no count yet scrolls sideways.
	 */
	export interface ColumnPlan {
		/** Columns at every width, for a strip too short to scroll. */
		base?: number;
		/** Columns from the `md` container. */
		md?: number;
		/** Columns from the `lg` container. */
		lg?: number;
		/** Columns from the `xl` container. */
		xl?: number;
	}

	/** Every native `<div>` attribute of the strip. */
	export interface Props extends TagProps<"div"> {}

	/** Every native `<div>` attribute of the row over the list. */
	export interface HeaderProps extends TagProps<"div"> {}

	/** Every native heading attribute of the strip's title. */
	export interface TitleProps extends TagProps<"h2"> {}

	/** Every native `<ol>` attribute; name it with `aria-label` when the strip has no title. */
	export interface ListProps extends TagProps<"ol"> {}

	/** Every native `<li>` attribute of one release. */
	export interface EntryProps extends TagProps<"li"> {}

	/** Every native `<a>` attribute of the link that makes a whole entry one target. */
	export type LinkProps = TagProps<"a"> & {
		/** The release page. */
		href: string;
	};

	/** Every native `<div>` attribute of an unlinked entry's content. */
	export interface BodyProps extends TagProps<"div"> {}

	/** Every native `<time>` attribute of the release date. */
	export interface DateProps extends TagProps<"time"> {
		/** Machine-readable release date (`YYYY-MM-DD`). */
		dateTime: string;
	}

	/** Every native `<span>` attribute of an entry's title or summary. */
	export interface TextProps extends TagProps<"span"> {}
}

/**
 * Counts the elements among the strip's children, flattening mapped arrays, so the column
 * plan follows the number of entries a page actually renders.
 *
 * @param children The strip's `children` value.
 * @returns How many entries the strip holds.
 */
function countEntries(children: unknown): number {
	if (Array.isArray(children)) {
		return children.reduce<number>((total, child) => total + countEntries(child), 0);
	}
	return typeof children === "object" && children !== null ? 1 : 0;
}

/**
 * Columns an odd or even count takes from the `md` container: pairs when even, threes when
 * a multiple of three, and none (the row keeps scrolling) when either would orphan one.
 *
 * @param count How many entries the strip holds.
 * @returns The `md` column count, if any.
 */
function mdColumns(count: number): number | undefined {
	if (count % 2 === 0) return 2;
	if (count % 3 === 0) return 3;
	return undefined;
}

/**
 * Picks the columns for each container step so no row ends with a single orphaned entry:
 * an even count pairs up at `md`, four or three across at `lg`, and a count no grid divides
 * cleanly (five) keeps scrolling until five fit across at `xl`.
 *
 * @param count How many entries the strip holds.
 * @returns The columns to apply at each step.
 */
function changelogColumns(count: number): ChangelogStrip.ColumnPlan {
	if (count <= 1) return { base: 1 };
	if (count <= 3) return { md: count };
	if (count === 5) return { xl: 5 };

	let md = mdColumns(count);
	if (count % 4 === 0) return { md, lg: 4 };
	if (count % 3 === 0) return { md, lg: 3 };
	if (count % 4 !== 1) return { md, lg: 4 };
	if (count % 3 !== 1) return { md, lg: 3 };
	return { md };
}

/**
 * Turns the scrolling row into a grid of `columns` equal tracks, with the same rule line
 * running unbroken across each row.
 */
function gridAt(step: "md" | "lg" | "xl", columns: number | undefined) {
	if (!columns) return [];
	return at(step, STRIP_CONTAINER, raw(gridStyles(columns)));
}

/**
 * Grid declarations for `columns` equal tracks, replacing the scrolling row's flex,
 * overflow and snapping.
 */
function gridStyles(columns: number) {
	return {
		display: "grid",
		gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
		rowGap: "2.5rem",
		overflowX: "visible",
		scrollSnapType: "none",
	} as const;
}

/**
 * Renders the strip: a named container a {@link ChangelogStrip.Header} and a
 * {@link ChangelogStrip.List} stack in, the list picking its columns from the strip's width.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the strip.
 * @example
 * <ChangelogStrip>
 * 	<ChangelogStrip.Header>
 * 		<ChangelogStrip.Title>{t("changelog.title")}</ChangelogStrip.Title>
 * 		<a href="/changelog">{t("changelog.all")}</a>
 * 	</ChangelogStrip.Header>
 * 	<ChangelogStrip.List>
 * 		<ChangelogStrip.Entry>
 * 			<ChangelogStrip.Link href="/changelog/status">
 * 				<ChangelogStrip.Date dateTime="2026-10-28">Oct 28</ChangelogStrip.Date>
 * 				<ChangelogStrip.EntryTitle>{t("cl.status")}</ChangelogStrip.EntryTitle>
 * 				<ChangelogStrip.Summary>{t("cl.status.body")}</ChangelogStrip.Summary>
 * 			</ChangelogStrip.Link>
 * 		</ChangelogStrip.Entry>
 * 	</ChangelogStrip.List>
 * </ChangelogStrip>
 */
export function ChangelogStrip(handle: Handle<ChangelogStrip.Props>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="changelog-strip"
				{...rest}
				mix={mergeMix([container(STRIP_CONTAINER), raw({ minInlineSize: "0" })], mix)}
			/>
		);
	};
}

/**
 * The row over the list: a {@link ChangelogStrip.Title} and a link such as "View all →" on a
 * shared baseline at the row's ends, the link alone keeping to the inline end.
 *
 * @param handle Runtime handle carrying the row's props.
 * @returns The render function producing the header.
 */
ChangelogStrip.Header = function ChangelogStripHeader(handle: Handle<ChangelogStrip.HeaderProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="changelog-strip-header"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "flex",
							flexWrap: "wrap",
							alignItems: "baseline",
							justifyContent: "space-between",
							gap: "0.5rem 1.5rem",
							marginBlockEnd: "2rem",
						}),
						when("& > :only-child:not(h1, h2, h3, h4, h5, h6)", raw({ marginInlineStart: "auto" })),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The strip's heading, at the level of the surrounding heading scope.
 *
 * @param handle Runtime handle carrying the heading's props.
 * @returns The render function producing the title.
 */
ChangelogStrip.Title = function ChangelogStripTitle(handle: Handle<ChangelogStrip.TitleProps>) {
	return () => <Heading data-slot="changelog-strip-title" {...handle.props} />;
};

/**
 * Releases, newest first, as an ordered list on one hairline. The column count comes from the
 * entry count (see {@link changelogColumns}); below the first grid step the list is a
 * snapping sideways row of ~80% wide entries that scrolls inside its own box.
 *
 * @param handle Runtime handle carrying the list's props.
 * @returns The render function producing the list.
 */
ChangelogStrip.List = function ChangelogStripList(handle: Handle<ChangelogStrip.ListProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let plan = changelogColumns(countEntries(children));

		return (
			<ol
				data-slot="changelog-strip-list"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "flex",
							margin: "0",
							padding: "0",
							paddingBlockStart: DOT_ROOM,
							marginBlockStart: `-${DOT_ROOM}`,
							listStyle: "none",
							overflowX: "auto",
							overscrollBehaviorInline: "contain",
							scrollSnapType: "x mandatory",
							scrollbarWidth: "thin",
							...(plan.base ? gridStyles(plan.base) : {}),
						}),
						gridAt("md", plan.md),
						gridAt("lg", plan.lg),
						gridAt("xl", plan.xl),
					],
					mix,
				)}
			>
				{children}
			</ol>
		);
	};
};

/**
 * One release: a dot on the rule over its content, a {@link ChangelogStrip.Link} that makes
 * the whole entry one target or a {@link ChangelogStrip.Body} when it links nowhere. The dot
 * turns brand while the link is hovered or focused.
 *
 * @param handle Runtime handle carrying the `<li>`'s props.
 * @returns The render function producing the entry.
 */
ChangelogStrip.Entry = function ChangelogStripEntry(handle: Handle<ChangelogStrip.EntryProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<li
				data-slot="changelog-strip-entry"
				{...rest}
				mix={mergeMix(
					combine([
						raw({
							position: "relative",
							flex: "0 0 min(80%, 20rem)",
							minInlineSize: "0",
							borderBlockStart: `1px solid ${HAIRLINE}`,
							scrollSnapAlign: "start",
						}),
						when(
							"&::before",
							raw({
								content: '""',
								position: "absolute",
								insetBlockStart: "-4px",
								insetInlineStart: "0",
								inlineSize: "7px",
								blockSize: "7px",
								borderRadius: "9999px",
								backgroundColor: "var(--ui-neutral-fg-muted)",
							}),
						),
						when(
							"&:has(a:hover, a:focus-visible)::before",
							raw({ backgroundColor: "var(--ui-brand-bg-solid)" }),
						),
					]),
					mix,
				)}
			/>
		);
	};
};

/**
 * The entry's content as one link to the release page, its focus ring inside the entry so
 * the scrolling row never clips it, and its title underlined on hover.
 *
 * @param handle Runtime handle carrying the anchor's props.
 * @returns The render function producing the link.
 */
ChangelogStrip.Link = function ChangelogStripLink(handle: Handle<ChangelogStrip.LinkProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<a
				data-slot="changelog-strip-link"
				{...rest}
				mix={mergeMix(
					[
						entryPadding(),
						raw({
							display: "block",
							blockSize: "100%",
							color: "inherit",
							textDecoration: "none",
							borderRadius: "0.25rem",
						}),
						when(
							"&:hover [data-changelog-strip-part=title]",
							raw({ textDecoration: "underline", textUnderlineOffset: "0.2em" }),
						),
						focusVisible(outline({ color: "brand.ring", offset: -2 })),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The content of an entry that links nowhere, padded like a {@link ChangelogStrip.Link}.
 *
 * @param handle Runtime handle carrying the block's props.
 * @returns The render function producing the body.
 */
ChangelogStrip.Body = function ChangelogStripBody(handle: Handle<ChangelogStrip.BodyProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return <div data-slot="changelog-strip-body" {...rest} mix={mergeMix([entryPadding()], mix)} />;
	};
};

/**
 * The release date as the reader sees it, such as "Oct 28, 2026", in small mono.
 *
 * @param handle Runtime handle carrying the `<time>`'s props.
 * @returns The render function producing the date.
 */
ChangelogStrip.Date = function ChangelogStripDate(handle: Handle<ChangelogStrip.DateProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<time
				data-slot="changelog-strip-date"
				{...rest}
				mix={mergeMix(
					[
						font("mono"),
						raw({ display: "block", fontSize: "0.75rem", lineHeight: "1rem" }),
						fg("neutral.muted"),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The release's title, in the heading ink 0.5rem under the date.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the title.
 */
ChangelogStrip.EntryTitle = function ChangelogStripEntryTitle(
	handle: Handle<ChangelogStrip.TextProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="changelog-strip-entry-title"
				{...rest}
				data-changelog-strip-part="title"
				mix={mergeMix(
					[
						raw({
							display: "block",
							marginBlockStart: "0.5rem",
							fontSize: "0.9375rem",
							lineHeight: "1.5rem",
						}),
						weight("medium"),
						fg("neutral.emphasis"),
						pretty(),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The release's summary, clamped to two lines.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the summary.
 */
ChangelogStrip.Summary = function ChangelogStripSummary(handle: Handle<ChangelogStrip.TextProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="changelog-strip-summary"
				{...rest}
				mix={mergeMix(
					[
						raw({ marginBlockStart: "0.25rem", fontSize: "0.9375rem", lineHeight: "1.5rem" }),
						fg("neutral"),
						lineClamp(2),
					],
					mix,
				)}
			/>
		);
	};
};

/** The room around an entry's content, under the rule and before the next entry. */
function entryPadding() {
	return raw({ paddingBlock: "1.25rem 0.25rem", paddingInlineEnd: "1.5rem" });
}
