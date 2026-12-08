/**
 * The page a post reads in, as pieces a caller arranges: a header, the body at a reading
 * measure, a footer, the outline as a sticky bar on a narrow layout and a rail beside the body
 * on a wide one. Widths are the layout's own, so it fits any page column.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { bg } from "@sdxc/u/color";
import { mergeMix, raw } from "@sdxc/u/general";
import { container, insBs, sticky } from "@sdxc/u/layout";
import { overflowY } from "@sdxc/u/overflow";
import { at } from "@sdxc/u/responsive";
import { minIs } from "@sdxc/u/size";
import { z } from "@sdxc/u/stacking";
import { when } from "@sdxc/u/state";
import { spacing } from "@sdxc/u/tokens";
import { overflowWrap } from "@sdxc/u/typography";

import { TOC_MIN_ITEMS, TableOfContents } from "../components/table-of-contents.js";

/** Container the layout names, so its columns follow its own width rather than the page's. */
const CONTAINER_NAME = "ui-article-layout";

/**
 * Layout width the rail is drawn from: a reading measure, the gap and a rail fit side by side.
 * Narrower, the rail is hidden and the bar carries the outline.
 */
const RAIL_WIDTH = "60rem";

/** The sticky bar's height, which a jumped-to heading also clears below the rail width. */
const BAR_HEIGHT = "2.75rem";

/** The marker attribute the layout selects its parts by. */
const PART = "data-article-layout-part";

/** The marker the reading column's parts carry, spaced apart in the order written. */
const FLOW = "data-article-layout-flow";

/**
 * Rows the rail spans, more than the reading column ever fills, so the rail runs beside the
 * whole column; the unused rows are empty and take no room.
 */
const RAIL_ROWS = 99;

/** Every heading a jump can land on. */
const HEADINGS = ":is(h2, h3, h4, h5, h6)[id]";

/** The label the outline's list and bar carry unless the caller writes another. */
const DEFAULT_LABEL = "On this page";

/** Prop types for {@link ArticleLayout} and its parts. */
export namespace ArticleLayout {
	/** What the layout resolves once for the bar and the rail outline. */
	export interface Context {
		outline: TableOfContents.Item[];
		outlineMinItems: number;
	}

	/** Every native `<div>` attribute, plus the outline's data and the layout's widths. */
	export interface Props extends TagProps<"div"> {
		/** The body's own headings, which `.Bar` and `.Outline` list. */
		outline?: TableOfContents.Item[];
		/** Fewest headings that earn an outline; below it `.Bar` and `.Outline` draw nothing. @default 2 */
		outlineMinItems?: number;
		/** The reading column's widest extent. @default "42rem" */
		measure?: string;
		/**
		 * The height of a site header kept on screen above the layout, so the bar, the rail and
		 * jumped-to headings sit below it.
		 * @default "0px"
		 */
		stickyTop?: string;
	}

	/** Every native `<header>` attribute, plus how wide it spans. */
	export interface HeaderProps extends TagProps<"header"> {
		/**
		 * `column` sets the header in the reading column, level with the rail; `full` spans it
		 * across the column and the rail, for a display headline wider than the measure.
		 * @default "column"
		 */
		span?: "column" | "full";
	}

	/** Every native `<div>` attribute, with the outline's label as the children. */
	export interface OutlineProps extends Omit<TagProps<"div">, "children"> {
		/** The outline's visible heading and accessible name. @default "On this page" */
		children?: string;
	}

	/** Every native `<div>` attribute. */
	export interface BodyProps extends TagProps<"div"> {}

	/** Every native `<div>` attribute. */
	export interface RailProps extends TagProps<"div"> {}

	/** Every native `<footer>` attribute. */
	export interface FooterProps extends TagProps<"footer"> {}
}

/** The values a part reads when no layout surrounds it. */
const DEFAULT_CONTEXT: ArticleLayout.Context = { outline: [], outlineMinItems: TOC_MIN_ITEMS };

/**
 * Renders the post as an `<article>` grid: the reading column holds `.Header`, `.Bar`,
 * `.Body` and `.Footer` in the order written, 2rem apart; a `.Rail` takes a sticky column
 * beside it from a 60rem layout and hides below that, where `.Bar` shows instead. Load
 * `@sdxc/ui/table-of-contents` in the browser entry for the outline's marker.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props and providing the context.
 * @returns The render function producing the layout.
 * @example
 * <ArticleLayout outline={headings}>
 * 	<ArticleLayout.Header><h1>Making the build remember</h1></ArticleLayout.Header>
 * 	<ArticleLayout.Bar>Contents</ArticleLayout.Bar>
 * 	<ArticleLayout.Body><Typeset preset="reading">{body}</Typeset></ArticleLayout.Body>
 * 	<ArticleLayout.Rail><ArticleLayout.Outline /></ArticleLayout.Rail>
 * </ArticleLayout>
 */
export function ArticleLayout(handle: Handle<ArticleLayout.Props, ArticleLayout.Context>) {
	return () => {
		let {
			children,
			outline = [],
			outlineMinItems = TOC_MIN_ITEMS,
			measure = "42rem",
			stickyTop = "0px",
			mix,
			...rest
		} = handle.props;
		handle.context.set({ outline, outlineMinItems });
		let rail = `[${PART}=rail]:not(:empty)`;

		return (
			<div
				data-slot="article-layout"
				{...rest}
				mix={mergeMix(
					[
						container(CONTAINER_NAME, "inline-size"),
						raw({ inlineSize: "100%", "--ui-article-sticky-top": stickyTop }),
					],
					mix,
				)}
			>
				<article
					data-slot="article-layout-article"
					mix={[
						raw({
							display: "grid",
							gridTemplateColumns: `minmax(0, ${measure})`,
							justifyContent: "center",
							columnGap: "4rem",
						}),
						overflowWrap("break-word"),
						when(`& > [${FLOW}] ~ [${FLOW}]`, raw({ marginBlockStart: spacing(8) })),
						when(
							`&:has(> [${PART}=header][data-span=full])`,
							raw({ "--ui-article-layout-rail-row": "2" }),
						),
						when(`& ${HEADINGS}`, raw({ scrollMarginBlockStart: `calc(${stickyTop} + 1rem)` })),
						when(
							`&:has(> [${PART}=bar]) ${HEADINGS}`,
							raw({ scrollMarginBlockStart: `calc(${stickyTop} + ${BAR_HEIGHT} + 1rem)` }),
						),
						at(RAIL_WIDTH, CONTAINER_NAME, [
							when(
								`&:has(> ${rail})`,
								raw({
									gridTemplateColumns: `minmax(0, ${measure}) minmax(12rem, 16rem)`,
									"--ui-article-layout-bar-display": "none",
									"--ui-article-layout-rail-display": "flex",
								}),
							),
							when(
								`&:has(> ${rail}) ${HEADINGS}`,
								raw({ scrollMarginBlockStart: `calc(${stickyTop} + 1.5rem)` }),
							),
						]),
					]}
				>
					{children}
				</article>
			</div>
		);
	};
}

/**
 * The post's title block (kind, title, lead, byline) in a `<header>`, in the reading column or
 * spanning the rail too with `span="full"`, where it always sits first, 2.5rem above the rest.
 *
 * @param handle Runtime handle carrying the host `<header>`'s props.
 * @returns The render function producing the header.
 * @example <ArticleLayout.Header span="full"><h1>A wide headline</h1></ArticleLayout.Header>
 */
ArticleLayout.Header = function ArticleLayoutHeader(handle: Handle<ArticleLayout.HeaderProps>) {
	return () => {
		let { mix, span = "column", ...rest } = handle.props;
		let full = span === "full";
		return (
			<header
				data-slot="article-layout-header"
				{...rest}
				data-article-layout-part="header"
				data-span={span}
				data-article-layout-flow={full ? undefined : ""}
				mix={mergeMix(
					[
						minIs(0),
						full
							? raw({ gridColumn: "1 / -1", gridRow: "1", marginBlockEnd: "2.5rem" })
							: raw({ gridColumn: "1" }),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The outline as a sticky bar in the reading column, shown below the rail width or wherever
 * the layout has no rail; it draws nothing when the outline is under its minimum. The
 * children name it, "On this page" by default.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the bar.
 * @example <ArticleLayout.Bar>Contents</ArticleLayout.Bar>
 */
ArticleLayout.Bar = function ArticleLayoutBar(handle: Handle<ArticleLayout.OutlineProps>) {
	return () => {
		let { children = DEFAULT_LABEL, mix, ...rest } = handle.props;
		let { outline, outlineMinItems } =
			(handle.context.get(ArticleLayout) as ArticleLayout.Context | undefined) ?? DEFAULT_CONTEXT;
		if (outline.length < outlineMinItems) return null;
		return (
			<div
				data-slot="article-layout-bar"
				{...rest}
				data-article-layout-part="bar"
				data-article-layout-flow=""
				mix={mergeMix(
					[
						raw({
							display: "var(--ui-article-layout-bar-display, flex)",
							alignItems: "center",
							gridColumn: "1",
						}),
						sticky(),
						insBs("var(--ui-article-sticky-top)"),
						z(2),
						bg(),
						raw({ borderBlock: "1px solid var(--ui-neutral-border)" }),
					],
					mix,
				)}
			>
				<TableOfContents items={outline} label={children} layout="bar" minItems={outlineMinItems} />
			</div>
		);
	};
};

/**
 * The post's body in the reading column.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the body.
 */
ArticleLayout.Body = function ArticleLayoutBody(handle: Handle<ArticleLayout.BodyProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="article-layout-body"
				{...rest}
				data-article-layout-part="body"
				data-article-layout-flow=""
				mix={mergeMix([minIs(0), raw({ gridColumn: "1" })], mix)}
			/>
		);
	};
};

/**
 * What closes the post, such as tags, the author and its neighbours, in a `<footer>` in the
 * reading column.
 *
 * @param handle Runtime handle carrying the host `<footer>`'s props.
 * @returns The render function producing the footer.
 */
ArticleLayout.Footer = function ArticleLayoutFooter(handle: Handle<ArticleLayout.FooterProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<footer
				data-slot="article-layout-footer"
				{...rest}
				data-article-layout-part="footer"
				data-article-layout-flow=""
				mix={mergeMix([minIs(0), raw({ gridColumn: "1" })], mix)}
			/>
		);
	};
};

/**
 * The sticky column beside the reading column from the rail width, stacking what it holds
 * (an `.Outline`, the terms a post uses) 2rem apart and scrolling on its own when taller than
 * the screen. Hidden below the rail width, and wherever it holds nothing that renders.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the rail.
 * @example <ArticleLayout.Rail><ArticleLayout.Outline /></ArticleLayout.Rail>
 */
ArticleLayout.Rail = function ArticleLayoutRail(handle: Handle<ArticleLayout.RailProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="article-layout-rail"
				{...rest}
				data-article-layout-part="rail"
				mix={mergeMix(
					[
						raw({
							display: "var(--ui-article-layout-rail-display, none)",
							flexDirection: "column",
						}),
						at(RAIL_WIDTH, CONTAINER_NAME, [
							raw({
								gap: spacing(8),
								gridColumn: "2",
								gridRow: `var(--ui-article-layout-rail-row, 1) / span ${RAIL_ROWS}`,
								alignSelf: "start",
							}),
							sticky(),
							insBs("calc(var(--ui-article-sticky-top) + 1.5rem)"),
							raw({
								maxBlockSize: "calc(100dvh - var(--ui-article-sticky-top) - 3rem)",
								overscrollBehavior: "contain",
								scrollbarWidth: "thin",
							}),
							overflowY("auto"),
						]),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The outline as a list of the body's headings with a marker on the one being read, for the
 * rail; it draws nothing when the outline is under its minimum. The children name it, "On
 * this page" by default.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the outline.
 * @example <ArticleLayout.Outline>In this essay</ArticleLayout.Outline>
 */
ArticleLayout.Outline = function ArticleLayoutOutline(handle: Handle<ArticleLayout.OutlineProps>) {
	return () => {
		let { children = DEFAULT_LABEL, ...rest } = handle.props;
		let { outline, outlineMinItems } =
			(handle.context.get(ArticleLayout) as ArticleLayout.Context | undefined) ?? DEFAULT_CONTEXT;
		if (outline.length < outlineMinItems) return null;
		return (
			<div data-slot="article-layout-outline" {...rest}>
				<TableOfContents items={outline} label={children} minItems={outlineMinItems} />
			</div>
		);
	};
};
