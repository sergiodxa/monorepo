/**
 * Site footer for landing and product pages as composable parts: a brand block, titled link
 * columns that never leave a short last row, a newsletter, a legal row with social links,
 * and a full-width brand wordmark that closes the page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { visuallyHidden } from "@sdxc/u/a11y";
import { combine, raw, mergeMix } from "@sdxc/u/general";
import { container } from "@sdxc/u/layout";
import { at } from "@sdxc/u/responsive";
import { when } from "@sdxc/u/state";

import type { HeadingLevel } from "../components/heading-scope.js";
import type { LinkPrefetch } from "../utils/link-prefetch.js";

import {
	HeadingScope,
	readAmbientLevel,
	resolveHeadingLevel,
	TAG_BY_LEVEL,
} from "../components/heading-scope.js";
import { landingContainer, landingHairline } from "../styles/landing.js";
import { prefetchAttribute } from "../utils/link-prefetch.js";

/** Container the footer's layout steps query: the full width of the footer host. */
const CONTAINER = "ui-site-footer";

/** Translucent rule between the footer's rows. */
const HAIRLINE = "var(--ui-landing-hairline, color-mix(in oklch, CanvasText 8%, transparent))";

/** What a part reads when it renders outside a {@link SiteFooter}, as in a test or a story. */
const DEFAULT_CONTEXT: SiteFooter.Context = { level: 2, prefetch: "none" };

/** Layout steps the link grid re-plans at, narrowest first after the phone base. */
const STEPS = ["md", "lg", "xl"] as const;

/** Largest column count the link grid plans its rows for; more columns flow two per row. */
const MAX_PLANNED_COLUMNS = 12;

/**
 * Parts are selected by a marker the footer owns, so a caller's own `data-slot` leaves the
 * layout intact.
 */
const BRAND = "[data-site-footer-part='brand']";

/** Selects the link grid, which sits beside the brand block on a wide footer. */
const COLUMNS = "[data-site-footer-part='columns']";

/** Selects one link column, which the link grid counts to plan its rows. */
const COLUMN = "[data-site-footer-part='column']";

/** Selects a column's link list, which flows in two columns when its column spans a row. */
const COLUMN_LIST = "[data-site-footer-part='column-list']";

/** Selects the wordmark, which sits flush under the row before it. */
const WORDMARK = "[data-site-footer-part='wordmark']";

/**
 * Prop types for {@link SiteFooter} and its compound parts.
 */
export namespace SiteFooter {
	/**
	 * Props accepted by {@link SiteFooter}; its children are the footer's parts.
	 */
	export interface Props extends TagProps<"footer"> {
		/**
		 * Level of the {@link SiteFooter.Label} heading; column titles render one below it.
		 * Defaults to one below the ambient `HeadingScope`, so a footer on a bare page opens
		 * with `<h2>`.
		 */
		level?: HeadingLevel;
		/** Draws the hairline along the footer's top edge. Defaults to `true`. */
		ruled?: boolean;
		/**
		 * When the column links start loading their pages. Defaults to `"none"`; `"intent"`
		 * warms a destination as the visitor hovers or focuses it.
		 */
		prefetch?: LinkPrefetch;
	}

	/** Values the footer resolves once for every part. */
	export interface Context {
		/** Level of the footer's own heading. */
		level: HeadingLevel;
		prefetch: LinkPrefetch;
	}

	/** Every native heading attribute; holds the visually hidden name of the footer. */
	export interface LabelProps extends TagProps<"h2"> {}

	/** What a {@link SiteFooter.Brand} tells the parts inside it. */
	export interface BrandContext {
		/** Where a newsletter inside the brand block draws. */
		newsletterPlacement: "column";
	}

	/** Every native `<div>` attribute; holds the mark, the tagline and a newsletter. */
	export interface BrandProps extends TagProps<"div"> {}

	/** Every native `<div>` attribute; holds the brand mark, usually a home link. */
	export interface MarkProps extends TagProps<"div"> {}

	/** Every native `<p>` attribute; holds one or two lines under the mark. */
	export interface TaglineProps extends TagProps<"p"> {}

	/** Every native `<div>` attribute; holds a newsletter form. */
	export interface NewsletterProps extends TagProps<"div"> {}

	/** Every native `<div>` attribute; holds {@link SiteFooter.Column} parts. */
	export interface ColumnsProps extends TagProps<"div"> {}

	/** Every native `<div>` attribute; holds a title and a list of links. */
	export interface ColumnProps extends TagProps<"div"> {}

	/** Every native heading attribute; holds the column's name, such as "Product". */
	export interface ColumnTitleProps extends TagProps<"h3"> {}

	/** Every native `<ul>` attribute; holds {@link SiteFooter.ColumnLink} items. */
	export interface ColumnListProps extends TagProps<"ul"> {}

	/** Every native `<a>` attribute. */
	export type ColumnLinkProps = TagProps<"a"> & {
		/** Overrides the footer's `prefetch` for this link. */
		prefetch?: LinkPrefetch;
	};

	/** Every native `<div>` attribute; holds the legal and social parts. */
	export interface BottomProps extends TagProps<"div"> {}

	/** Every native `<div>` attribute; holds the copyright line and legal links. */
	export interface LegalProps extends TagProps<"div"> {}

	/** Every native `<div>` attribute; holds icon links, each with an `aria-label`. */
	export interface SocialProps extends TagProps<"div"> {}

	/** Every native `<div>` attribute; holds a brand wordmark, usually an SVG. */
	export interface WordmarkProps extends TagProps<"div"> {}
}

/**
 * Renders the page footer as a measured column laying out the parts it is given, in the order
 * written: a band {@link SiteFooter.Newsletter}, the {@link SiteFooter.Brand} block beside or
 * above the {@link SiteFooter.Columns}, the {@link SiteFooter.Bottom} row, then the
 * {@link SiteFooter.Wordmark}. A part left out leaves no gap.
 *
 * @param handle Runtime handle carrying the host `<footer>`'s props.
 * @returns The render function producing the footer's markup.
 * @example
 * <SiteFooter>
 * 	<SiteFooter.Label>{t("footer.label")}</SiteFooter.Label>
 * 	<SiteFooter.Brand><SiteFooter.Mark><a href="/">Keel</a></SiteFooter.Mark></SiteFooter.Brand>
 * 	<SiteFooter.Bottom><SiteFooter.Legal><p>© 2026 Keel</p></SiteFooter.Legal></SiteFooter.Bottom>
 * </SiteFooter>
 */
export function SiteFooter(handle: Handle<SiteFooter.Props, SiteFooter.Context>) {
	return () => {
		let { children, level, mix, prefetch, ruled, ...rest } = handle.props;
		let resolvedLevel = level ?? (Math.min((readAmbientLevel(handle) ?? 1) + 1, 6) as HeadingLevel);

		handle.context.set({ level: resolvedLevel, prefetch: prefetch ?? "none" });

		return (
			<footer
				{...rest}
				data-slot="site-footer"
				mix={mergeMix(
					[
						container(CONTAINER),
						raw({
							inlineSize: "100%",
							paddingBlockStart:
								"var(--ui-site-footer-space, clamp(3rem, 2.32rem + 2.91cqi, 4.5rem))",
						}),
						ruled === false ? [] : landingHairline(),
					],
					mix,
				)}
			>
				<HeadingScope level={Math.min(resolvedLevel + 1, 6) as HeadingLevel}>
					<div data-slot="site-footer-content" mix={[landingContainer(), contentGrid()]}>
						{children}
					</div>
				</HeadingScope>
			</footer>
		);
	};
}

/**
 * A visually hidden heading naming the footer in the outline, at the footer's level, so
 * column titles one level below keep the outline sequential.
 *
 * @param handle Runtime handle carrying the heading's props.
 * @returns The render function producing the heading.
 * @example <SiteFooter.Label>Footer</SiteFooter.Label>
 */
SiteFooter.Label = function SiteFooterLabel(handle: Handle<SiteFooter.LabelProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let Tag = TAG_BY_LEVEL[readContext(handle).level];
		return <Tag data-slot="site-footer-label" {...rest} mix={mergeMix([visuallyHidden()], mix)} />;
	};
};

/**
 * The brand block: the mark, the tagline and a newsletter stacked at the start, beside the
 * link columns once the footer is wide enough for every column to keep a readable width.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the brand block.
 * @example
 * <SiteFooter.Brand>
 * 	<SiteFooter.Mark><a href="/" aria-label="Keel home"><KeelLogo /></a></SiteFooter.Mark>
 * 	<SiteFooter.Tagline>Usage-based billing for API companies.</SiteFooter.Tagline>
 * </SiteFooter.Brand>
 */
SiteFooter.Brand = function SiteFooterBrand(
	handle: Handle<SiteFooter.BrandProps, SiteFooter.BrandContext>,
) {
	return () => {
		handle.context.set({ newsletterPlacement: "column" });
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="site-footer-brand"
				{...rest}
				data-site-footer-part="brand"
				mix={mergeMix(
					[
						raw({
							display: "flex",
							flexDirection: "column",
							alignItems: "flex-start",
							gap: "1rem",
							minInlineSize: "0",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The brand mark in the heading ink, usually a home link wrapping the logo.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the mark.
 * @example <SiteFooter.Mark><a href="/">Keel</a></SiteFooter.Mark>
 */
SiteFooter.Mark = function SiteFooterMark(handle: Handle<SiteFooter.MarkProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="site-footer-mark"
				{...rest}
				mix={mergeMix([raw({ color: "var(--ui-neutral-fg-emphasis)" })], mix)}
			/>
		);
	};
};

/**
 * One or two lines under the mark in the muted ink.
 *
 * @param handle Runtime handle carrying the host `<p>`'s props.
 * @returns The render function producing the tagline.
 * @example <SiteFooter.Tagline>Usage-based billing for API companies.</SiteFooter.Tagline>
 */
SiteFooter.Tagline = function SiteFooterTagline(handle: Handle<SiteFooter.TaglineProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<p
				data-slot="site-footer-tagline"
				{...rest}
				mix={mergeMix(
					[
						raw({
							margin: "0",
							maxInlineSize: "22rem",
							fontSize: "0.875rem",
							lineHeight: "1.5rem",
							color: "var(--ui-neutral-fg-muted)",
							textWrap: "pretty",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * A newsletter form the page supplies. Written inside {@link SiteFooter.Brand} it sits under
 * the tagline at a form's width; written directly in the footer it is a full band ruled off
 * from what follows.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the newsletter slot.
 * @example <SiteFooter.Newsletter><NewsletterForm /></SiteFooter.Newsletter>
 */
SiteFooter.Newsletter = function SiteFooterNewsletter(handle: Handle<SiteFooter.NewsletterProps>) {
	return () => {
		let brand = handle.context.get(SiteFooter.Brand) as SiteFooter.BrandContext | undefined;
		let inBrand = brand?.newsletterPlacement === "column";
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="site-footer-newsletter"
				data-placement={inBrand ? "column" : "band"}
				{...rest}
				mix={mergeMix(
					[
						inBrand
							? raw({ inlineSize: "100%", maxInlineSize: "24rem", marginBlockStart: "0.5rem" })
							: raw({ paddingBlockEnd: "3rem", borderBlockEnd: `1px solid ${HAIRLINE}` }),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The link grid. Columns per row derive from how many {@link SiteFooter.Column} parts it
 * holds at every container step, so 3 or 5 columns never strand one alone on a row; a last
 * column left alone spans its row and flows its links in two columns.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the link grid.
 * @example <SiteFooter.Columns>{columns}</SiteFooter.Columns>
 */
SiteFooter.Columns = function SiteFooterColumns(handle: Handle<SiteFooter.ColumnsProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="site-footer-columns"
				{...rest}
				data-site-footer-part="columns"
				mix={mergeMix([linkGrid()], mix)}
			/>
		);
	};
};

/**
 * One titled link column.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the column.
 * @example
 * <SiteFooter.Column>
 * 	<SiteFooter.ColumnTitle>Product</SiteFooter.ColumnTitle>
 * 	<SiteFooter.ColumnList>…</SiteFooter.ColumnList>
 * </SiteFooter.Column>
 */
SiteFooter.Column = function SiteFooterColumn(handle: Handle<SiteFooter.ColumnProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="site-footer-column"
				{...rest}
				data-site-footer-part="column"
				mix={mergeMix([raw({ minInlineSize: "0" })], mix)}
			/>
		);
	};
};

/**
 * The column's name as a heading one level below the footer's, sized as a quiet 0.875rem
 * label so the outline stays sequential without a large type step.
 *
 * @param handle Runtime handle carrying the heading's props.
 * @returns The render function producing the title.
 * @example <SiteFooter.ColumnTitle>Product</SiteFooter.ColumnTitle>
 */
SiteFooter.ColumnTitle = function SiteFooterColumnTitle(
	handle: Handle<SiteFooter.ColumnTitleProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		let Tag = TAG_BY_LEVEL[resolveHeadingLevel(handle)];
		return (
			<Tag
				data-slot="site-footer-column-title"
				{...rest}
				mix={mergeMix(
					[
						raw({
							margin: "0 0 0.25rem",
							fontSize: "0.875rem",
							fontWeight: "600",
							lineHeight: "1.25rem",
							letterSpacing: "normal",
							color: "var(--ui-neutral-fg-emphasis)",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The column's links, as an unmarked list.
 *
 * @param handle Runtime handle carrying the host `<ul>`'s props.
 * @returns The render function producing the list.
 * @example
 * <SiteFooter.ColumnList>
 * 	<SiteFooter.ColumnLink href="/pricing">Pricing</SiteFooter.ColumnLink>
 * </SiteFooter.ColumnList>
 */
SiteFooter.ColumnList = function SiteFooterColumnList(handle: Handle<SiteFooter.ColumnListProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<ul
				data-slot="site-footer-column-list"
				{...rest}
				data-site-footer-part="column-list"
				mix={mergeMix(
					[raw({ listStyle: "none", margin: "0", padding: "0", columnGap: "1.5rem" })],
					mix,
				)}
			/>
		);
	};
};

/**
 * One destination in a column: body ink at rest with no underline, emphasis ink on hover,
 * on a 44px row on a phone and a 36px row from the `md` container.
 *
 * @param handle Runtime handle carrying the host `<a>`'s props.
 * @returns The render function producing the list item and its link.
 * @example <SiteFooter.ColumnLink href="/pricing">Pricing</SiteFooter.ColumnLink>
 */
SiteFooter.ColumnLink = function SiteFooterColumnLink(handle: Handle<SiteFooter.ColumnLinkProps>) {
	return () => {
		let { mix, prefetch, ...rest } = handle.props;
		let linkPrefetch = prefetchAttribute(prefetch ?? readContext(handle).prefetch);
		return (
			<li mix={[raw({ display: "flex", breakInside: "avoid" })]}>
				<a
					data-slot="site-footer-column-link"
					data-rmx-prefetch={linkPrefetch}
					{...rest}
					mix={mergeMix([footerLink()], mix)}
				/>
			</li>
		);
	};
};

/**
 * The ruled bottom row: the {@link SiteFooter.Legal} part at the start and the
 * {@link SiteFooter.Social} part at the inline end, wrapping on phones.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the bottom row.
 * @example
 * <SiteFooter.Bottom>
 * 	<SiteFooter.Legal><p>© 2026 Keel</p></SiteFooter.Legal>
 * </SiteFooter.Bottom>
 */
SiteFooter.Bottom = function SiteFooterBottom(handle: Handle<SiteFooter.BottomProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return <div data-slot="site-footer-bottom" {...rest} mix={mergeMix([bottomRow()], mix)} />;
	};
};

/**
 * The copyright line and legal links: its children flow in a wrapping row, and its links
 * read in the body ink without an underline, padded to a 44px target on a phone and 28px
 * from `md`.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the legal row.
 * @example
 * <SiteFooter.Legal>
 * 	<p>© 2026 Keel</p>
 * 	<a href="/privacy">Privacy</a>
 * </SiteFooter.Legal>
 */
SiteFooter.Legal = function SiteFooterLegal(handle: Handle<SiteFooter.LegalProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return <div data-slot="site-footer-legal" {...rest} mix={mergeMix([legalRow()], mix)} />;
	};
};

/**
 * Icon links with an `aria-label` each. Every direct child becomes a centered hit area (44px
 * on a phone, 36px from `md`) around a 1.25rem glyph, and the outer glyphs line up with the
 * content edges.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the social row.
 * @example
 * <SiteFooter.Social>
 * 	<a href="/rss.xml" aria-label="RSS"><RssIcon /></a>
 * </SiteFooter.Social>
 */
SiteFooter.Social = function SiteFooterSocial(handle: Handle<SiteFooter.SocialProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return <div data-slot="site-footer-social" {...rest} mix={mergeMix([socialRow()], mix)} />;
	};
};

/**
 * A brand wordmark drawn full width in the brand ink as the last thing on the page, flush
 * under the row before it and hidden from assistive technology.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the wordmark.
 * @example <SiteFooter.Wordmark><KeelWordmark /></SiteFooter.Wordmark>
 */
SiteFooter.Wordmark = function SiteFooterWordmark(handle: Handle<SiteFooter.WordmarkProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				aria-hidden="true"
				data-slot="site-footer-wordmark"
				{...rest}
				data-site-footer-part="wordmark"
				mix={mergeMix(
					[
						raw({
							display: "block",
							inlineSize: "100%",
							color: "var(--ui-brand-fg)",
							lineHeight: "0.8",
							marginBlockEnd: "-0.12em",
						}),
						when(
							"& > :is(svg, img)",
							raw({ display: "block", inlineSize: "100%", blockSize: "auto" }),
						),
					],
					mix,
				)}
			/>
		);
	};
};

/** The footer's resolved values, or the defaults when a part renders alone. */
function readContext(handle: Handle<unknown, any>): SiteFooter.Context {
	return (handle.context.get(SiteFooter) as SiteFooter.Context | undefined) ?? DEFAULT_CONTEXT;
}

/**
 * The footer's rows, 3rem apart: every part spans the measure, except that the brand block
 * and the link grid sit side by side from `xl` (or from `2xl` when five or more columns need
 * the width), the brand taking a third or a quarter. The wordmark sits flush under its row.
 */
function contentGrid() {
	let manyColumns = `:has(> ${COLUMNS} > :nth-child(5 of ${COLUMN}))`;

	return combine([
		raw({
			display: "grid",
			gridTemplateColumns: "minmax(0, 1fr)",
			rowGap: "3rem",
			columnGap: "4rem",
			"& > *": { gridColumn: "1 / -1" },
			[`& > ${WORDMARK}`]: { marginBlockStart: "-3rem" },
		}),
		at(
			"xl",
			CONTAINER,
			when(
				`&:has(> ${BRAND}):has(> ${COLUMNS}):not(${manyColumns})`,
				sideBySide("minmax(0, 1fr) minmax(0, 2fr)"),
			),
		),
		at(
			"2xl",
			CONTAINER,
			when(`&:has(> ${BRAND})${manyColumns}`, sideBySide("minmax(0, 1fr) minmax(0, 3fr)")),
		),
	]);
}

/** Puts the brand block and the link grid side by side on `columns`. */
function sideBySide(columns: string) {
	return raw({
		gridTemplateColumns: columns,
		[`& > ${BRAND}`]: { gridColumn: "1" },
		[`& > ${COLUMNS}`]: { gridColumn: "2" },
	});
}

/**
 * A footer link: body ink at rest with no underline, emphasis ink on hover, and block
 * padding that makes a 44px row on a phone and a 36px row from the `md` container.
 */
function footerLink() {
	return combine([
		raw({
			paddingBlock: "0.75rem",
			fontSize: "0.875rem",
			lineHeight: "1.25rem",
			color: "var(--ui-neutral-fg)",
			textDecoration: "none",
			overflowWrap: "anywhere",
			transition: "color 150ms",
		}),
		when("&:hover", raw({ color: "var(--ui-neutral-fg-emphasis)" })),
		at("md", CONTAINER, raw({ paddingBlock: "0.5rem" })),
	]);
}

/**
 * How many link columns share a row at each step. A count that splits evenly keeps its
 * own row width; an odd count on a two-up row is the only remainder, and
 * {@link lastColumnSpan} widens that last column across the row.
 */
function columnPlan(count: number): Record<"base" | (typeof STEPS)[number], number> {
	return {
		base: count <= 2 ? count : 2,
		md: count <= 4 ? count : evenSplit(count, [3]),
		lg: count <= 5 ? count : evenSplit(count, [3]),
		xl: count <= 6 ? count : evenSplit(count, [4, 3]),
	};
}

/** The first candidate that divides `count`, else two per row. */
function evenSplit(count: number, candidates: number[]) {
	return candidates.find((candidate) => count % candidate === 0) ?? 2;
}

/** Matches a link grid holding exactly `count` columns: its `count`-th column is its last. */
function holding(count: number) {
	return `&:has(> :nth-child(${count} of ${COLUMN}):nth-last-child(1 of ${COLUMN}))`;
}

/** The planned counts, from one column to {@link MAX_PLANNED_COLUMNS}. */
function plannedCounts() {
	return Array.from({ length: MAX_PLANNED_COLUMNS }, (_, index) => index + 1);
}

/**
 * The link columns' grid: tracks per step from {@link columnPlan} for the number of columns
 * it holds, with wider gaps once the footer reaches the `md` container.
 */
function linkGrid() {
	return combine([
		raw({
			display: "grid",
			gridTemplateColumns: tracks(2),
			columnGap: "1.5rem",
			rowGap: "2rem",
			minInlineSize: "0",
		}),
		...plannedCounts().map((count) =>
			when(holding(count), [
				raw({ gridTemplateColumns: tracks(columnPlan(count).base) }),
				lastColumnSpan(count, columnPlan(count).base),
			]),
		),
		...STEPS.map((step) =>
			at(step, CONTAINER, [
				raw({ columnGap: "2rem" }),
				...plannedCounts().map((count) =>
					when(holding(count), [
						raw({ gridTemplateColumns: tracks(columnPlan(count)[step]) }),
						lastColumnSpan(count, columnPlan(count)[step]),
					]),
				),
			]),
		),
	]);
}

/** `count` equal tracks that shrink below their content instead of overflowing. */
function tracks(count: number) {
	return `repeat(${Math.max(count, 1)}, minmax(0, 1fr))`;
}

/**
 * Stretches the last column across its row when `perRow` leaves it alone there, and
 * flows its links in two columns so the row reads as full.
 */
function lastColumnSpan(count: number, perRow: number) {
	let spans = count % perRow !== 0;

	return when(`& > :nth-last-child(1 of ${COLUMN})`, [
		raw({ gridColumn: spans ? "1 / -1" : "auto" }),
		when(`& > ${COLUMN_LIST}`, raw({ columns: spans ? "2" : "auto" })),
	]);
}

/** The ruled bottom row: legal at the start, social at the inline end, wrapping on phones. */
function bottomRow() {
	return raw({
		display: "flex",
		flexWrap: "wrap",
		alignItems: "center",
		justifyContent: "space-between",
		gap: "1rem 2rem",
		paddingBlock: "2rem",
		borderBlockStart: `1px solid ${HAIRLINE}`,
		fontSize: "0.875rem",
		lineHeight: "1.25rem",
		color: "var(--ui-neutral-fg-muted)",
	});
}

/**
 * The legal row: its children flow in a wrapping row, and its links read in the body ink
 * without an underline, padded to a 44px target on a phone and 28px from `md`.
 */
function legalRow() {
	return combine([
		raw({
			display: "flex",
			flexWrap: "wrap",
			alignItems: "center",
			gap: "0 1.5rem",
			minInlineSize: "0",
		}),
		when("& > *", raw({ margin: "0" })),
		when(
			"& a",
			raw({
				display: "inline-block",
				paddingBlock: "0.75rem",
				color: "var(--ui-neutral-fg)",
				textDecoration: "none",
				transition: "color 150ms",
			}),
		),
		when("& a:hover", raw({ color: "var(--ui-neutral-fg-emphasis)" })),
		at("md", CONTAINER, when("& a", raw({ paddingBlock: "0.25rem" }))),
	]);
}

/**
 * The social row: each direct child becomes a centered hit area (44px on a phone, 36px
 * from `md`) around a 1.25rem glyph, with negative inline margins so the outer glyphs line
 * up with the content edges.
 */
function socialRow() {
	return combine([
		raw({ display: "flex", flexWrap: "wrap", alignItems: "center", marginInline: "-0.75rem" }),
		when(
			"& > *",
			raw({
				display: "inline-flex",
				alignItems: "center",
				justifyContent: "center",
				inlineSize: "2.75rem",
				blockSize: "2.75rem",
				color: "var(--ui-neutral-fg)",
				textDecoration: "none",
				transition: "color 150ms",
			}),
		),
		when("& > *:hover", raw({ color: "var(--ui-neutral-fg-emphasis)" })),
		when("& > * > :is(svg, img)", raw({ inlineSize: "1.25rem", blockSize: "1.25rem" })),
		at("md", CONTAINER, [
			raw({ marginInline: "-0.5rem" }),
			when("& > *", raw({ inlineSize: "2.25rem", blockSize: "2.25rem" })),
		]),
	]);
}
