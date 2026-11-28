/**
 * The page a post reads in: its header, the body at a reading measure and its footer, with
 * the post's outline in a rail beside the body when the layout is wide enough and in a sticky
 * bar above the body when it is not. Widths are the layout's own, so it fits any page column.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "remix/component";

import { bg } from "@sdxc/u/color";
import { mergeMix, raw } from "@sdxc/u/general";
import { container, hidden, hstack, insBs, sticky, vstack } from "@sdxc/u/layout";
import { overflowY } from "@sdxc/u/overflow";
import { at } from "@sdxc/u/responsive";
import { minIs } from "@sdxc/u/size";
import { z } from "@sdxc/u/stacking";
import { when } from "@sdxc/u/state";
import { overflowWrap } from "@sdxc/u/typography";

import { TOC_MIN_ITEMS, TableOfContents } from "../components/table-of-contents.js";

/** Container the layout names, so its columns follow its own width rather than the page's. */
const CONTAINER_NAME = "ui-article-layout";

/**
 * Layout width the rail is drawn from: a reading measure, the gap and a rail fit side by side.
 * Narrower, the outline folds into the sticky bar above the body.
 */
const RAIL_WIDTH = "60rem";

/** The sticky bar's height, which a jumped-to heading also clears below the rail width. */
const BAR_HEIGHT = "2.75rem";

/** Prop types for {@link ArticleLayout}. */
export namespace ArticleLayout {
	/** Every native `<div>` attribute, plus the article's parts and outline. */
	export interface Props extends Omit<TagProps<"div">, "children"> {
		/** The post's title block: kind, title, lead, byline; drawn inside a `<header>`. */
		header: RemixNode;
		/** The post's body. */
		children: RemixNode;
		/** The body's own headings; fewer than `outlineMinItems` draw neither rail nor bar. */
		outline?: TableOfContents.Item[];
		/** The outline's heading and accessible name. @default "On this page" */
		outlineLabel?: string;
		/** What the narrow sticky bar calls the outline, such as "Contents"; `outlineLabel` by default. */
		barLabel?: string;
		/** @default 2 */
		outlineMinItems?: number;
		/** What closes the post, such as tags, the author and its neighbours; drawn inside a `<footer>`. */
		footer?: RemixNode;
		/**
		 * More for the rail under the outline, such as the terms a post uses. The rail and
		 * everything in it is drawn from the rail width up.
		 */
		rail?: RemixNode;
		/**
		 * `column` sets the header in the reading column, level with the rail; `full` spans it
		 * across the column and the rail, for a display headline wider than the measure.
		 * @default "column"
		 */
		headerSpan?: "column" | "full";
		/** The reading column's widest extent. @default "42rem" */
		measure?: string;
		/**
		 * The height of a site header kept on screen above the layout, so the bar, the rail and
		 * jumped-to headings sit below it.
		 * @default "0px"
		 */
		stickyTop?: string;
	}
}

/**
 * Renders the post as an `<article>`: with an outline, a sticky rail beside the body from a
 * 60rem layout and a sticky bar above it below that; without one, a single centred column.
 * Load `@sdxc/ui/table-of-contents` in the browser entry for the outline's marker.
 *
 * @example
 * <ArticleLayout header={<PostHeader />} outline={headings} footer={<AuthorCard name="Ada Byron" />}>
 * 	<Typeset preset="reading">{body}</Typeset>
 * </ArticleLayout>
 */
export function ArticleLayout(handle: Handle<ArticleLayout.Props>) {
	return () => {
		let {
			header,
			children,
			outline = [],
			outlineLabel = "On this page",
			barLabel = outlineLabel,
			outlineMinItems = TOC_MIN_ITEMS,
			footer,
			rail,
			headerSpan = "column",
			measure = "42rem",
			stickyTop = "0px",
			mix,
			...rest
		} = handle.props;
		let outlined = outline.length >= outlineMinItems;
		let railed = outlined || rail !== undefined;
		let full = headerSpan === "full";
		let headerNode = (
			<header
				data-slot="article-layout-header"
				mix={full ? [raw({ gridColumn: "1 / -1" }), minIs(0)] : []}
			>
				{header}
			</header>
		);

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
							rowGap: "2.5rem",
							columnGap: "4rem",
						}),
						railed
							? at(
									RAIL_WIDTH,
									CONTAINER_NAME,
									raw({ gridTemplateColumns: `minmax(0, ${measure}) minmax(12rem, 16rem)` }),
								)
							: [],
						overflowWrap("break-word"),
						when(
							"& :is(h2, h3, h4, h5, h6)[id]",
							raw({
								scrollMarginBlockStart: outlined
									? `calc(${stickyTop} + ${BAR_HEIGHT} + 1rem)`
									: `calc(${stickyTop} + 1rem)`,
							}),
						),
						railed
							? at(
									RAIL_WIDTH,
									CONTAINER_NAME,
									when(
										"& :is(h2, h3, h4, h5, h6)[id]",
										raw({ scrollMarginBlockStart: `calc(${stickyTop} + 1.5rem)` }),
									),
								)
							: [],
					]}
				>
					{full ? headerNode : null}

					<div
						data-slot="article-layout-main"
						mix={[vstack({ gap: 8, align: "stretch" }), minIs(0), raw({ gridColumn: "1" })]}
					>
						{full ? null : headerNode}

						{outlined ? (
							<div
								data-slot="article-layout-bar"
								mix={[
									hstack({ gap: 0, align: "center" }),
									sticky(),
									insBs("var(--ui-article-sticky-top)"),
									z(2),
									bg(),
									raw({ borderBlock: "1px solid var(--ui-neutral-border)" }),
									at(RAIL_WIDTH, CONTAINER_NAME, hidden()),
								]}
							>
								<TableOfContents
									items={outline}
									label={barLabel}
									layout="bar"
									minItems={outlineMinItems}
								/>
							</div>
						) : null}

						<div data-slot="article-layout-body" mix={[minIs(0)]}>
							{children}
						</div>

						{footer === undefined ? null : (
							<footer data-slot="article-layout-footer">{footer}</footer>
						)}
					</div>

					{railed ? (
						<div
							data-slot="article-layout-rail"
							mix={[
								hidden(),
								at(RAIL_WIDTH, CONTAINER_NAME, [
									vstack({ gap: 8, align: "stretch" }),
									raw({ gridColumn: "2", gridRow: full ? "2" : "1", alignSelf: "start" }),
									sticky(),
									insBs("calc(var(--ui-article-sticky-top) + 1.5rem)"),
									raw({
										maxBlockSize: "calc(100dvh - var(--ui-article-sticky-top) - 3rem)",
										overscrollBehavior: "contain",
										scrollbarWidth: "thin",
									}),
									overflowY("auto"),
								]),
							]}
						>
							{outlined ? (
								<TableOfContents items={outline} label={outlineLabel} minItems={outlineMinItems} />
							) : null}
							{rail}
						</div>
					) : null}
				</article>
			</div>
		);
	};
}
