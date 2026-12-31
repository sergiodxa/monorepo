/**
 * The shell a docs page composes into, as pieces: the sidebar pinned on the left from the
 * header to the viewport's foot, the article and its footer beside it, and the page's own
 * headings in a rail. Narrower screens fold the sidebar into a drawer and the headings into a
 * sticky bar.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { MenuIcon, XIcon } from "@sdxc/icons";
import { bg, borderEdge, fg } from "@sdxc/u/color";
import { mergeMix, raw } from "@sdxc/u/general";
import { hidden, hstack, inlineFlex, insBs, shrink, sticky, vstack } from "@sdxc/u/layout";
import { overflowY } from "@sdxc/u/overflow";
import { media } from "@sdxc/u/responsive";
import { bs, maxBs, mis, minIs, pb, pbe, pbs } from "@sdxc/u/size";
import { z } from "@sdxc/u/stacking";
import { when } from "@sdxc/u/state";
import { overflowWrap, text, weight } from "@sdxc/u/typography";

import { Button } from "../components/button.js";
import { DialogDismiss } from "../components/dialog-dismiss.js";
import { Sidebar } from "../components/sidebar.js";
import { TOC_MIN_ITEMS, TableOfContents } from "../components/table-of-contents.js";

/** Width each `dock` value docks the sidebar from; narrower, it opens in the drawer. */
const DOCK_QUERY = { md: "(min-width: 48rem)", lg: "(min-width: 64rem)" } as const;

/** Every width under each `dock` value, where the drawer and its button take over. */
const UNDOCK_QUERY = { md: "(max-width: 47.9375rem)", lg: "(max-width: 63.9375rem)" } as const;

/**
 * Width the heading rail is drawn from. Narrower, a third column would squeeze the prose
 * under a readable measure, so the headings fold into the sticky bar instead.
 */
const RAIL_QUERY = "(min-width: 75rem)";

/** The sticky bar's height, which a jumped-to heading also clears below the rail width. */
const BAR_HEIGHT = "2.75rem";

/**
 * Room the docked sidebar keeps beside its links for a focus ring (3px wide, 2px out),
 * which its scroll box would otherwise clip; a matching negative margin keeps it aligned.
 */
const RING_CLEARANCE = "0.375rem";

/** The marker attribute the shell lays its columns out by. */
const PART = "data-docs-layout-part";

/** Prop types for {@link DocsLayout} and its parts. */
export namespace DocsLayout {
	/** Which breakpoint docks the sidebar: `md` at 48rem, `lg` at 64rem. */
	export type Dock = keyof typeof DOCK_QUERY;

	/** What the layout resolves once for its parts. */
	export interface Context {
		toc: TableOfContents.Item[];
		tocMinItems: number;
		/** Whether the page has enough headings to earn the rail and the bar's list. */
		outlined: boolean;
		dock: Dock;
		drawerId: string;
		measure: string;
		proseMeasure: string;
		maxWidth: string;
	}

	/** Native `<div>` attributes plus the page's headings and the shell's widths. */
	export interface Props extends TagProps<"div"> {
		/** The page's own headings; fewer than `tocMinItems` draw neither rail nor bar list. */
		toc?: TableOfContents.Item[];
		/** @default 2 */
		tocMinItems?: number;
		/**
		 * The height of everything kept on screen above the shell (`.Header`, or a site header
		 * the app draws around the layout), so sticky columns and jumped-to headings sit below it.
		 * @default "0px"
		 */
		stickyTop?: string;
		/** @default "lg" */
		dock?: Dock;
		/**
		 * The article column's widest extent, which code, images, tables and charts may fill.
		 * @default "64rem"
		 */
		measure?: string;
		/**
		 * The widest line of running text: paragraphs, lists, headings, quotes and callouts stop
		 * here while wider blocks keep growing to `measure`. Readable prose sits at 60–75ch.
		 * @default "66ch"
		 */
		proseMeasure?: string;
		/** The whole shell's widest extent. @default "88rem" */
		maxWidth?: string;
		/** Shared by `.Drawer` and the buttons that open and close it. @default "docs-drawer" */
		drawerId?: string;
	}

	/** Native `<div>` attributes, with the site header as children. */
	export interface HeaderProps extends TagProps<"div"> {}

	/** Native `<div>` attributes, with `.Sidebar`, `.Content`, `.Rail` and `.Footer` as children. */
	export interface ShellProps extends TagProps<"div"> {}

	/** Native `<div>` attributes, with the tree to read through, usually a `DocsNav`. */
	export interface SidebarProps extends TagProps<"div"> {}

	/** Native `<div>` attributes, with `.Bar` and `.Article` as children. */
	export interface ContentProps extends TagProps<"div"> {}

	/** Native `<div>` attributes, with `.Menu` and `.BarOutline` as children. */
	export interface BarProps extends TagProps<"div"> {}

	/** Native `<button>` attributes, with the button's label ("Menu") as children. */
	export interface MenuProps extends Button.Props {}

	/** The outline's label as the children. */
	export interface OutlineProps {
		/** The outline's visible heading and accessible name, such as "On this page". */
		children: string;
	}

	/** Native `<main>` attributes plus which landmark the article is. */
	export interface ArticleProps extends TagProps<"main"> {
		/**
		 * Whether the article is the page's `<main>` landmark; pass `false` when the app's own
		 * layout already draws one around the shell.
		 * @default true
		 */
		main?: boolean;
	}

	/** Native `<div>` attributes, with an `.Outline` and anything drawn under it. */
	export interface RailProps extends TagProps<"div"> {}

	/** Native `<div>` attributes, with what closes the page, usually a `DocsFooter`. */
	export interface FooterProps extends TagProps<"div"> {}

	/** Native `<dialog>` attributes; `aria-label` names the drawer ("Documentation"). */
	export interface DrawerProps extends Sidebar.MobileNavProps {}

	/** Native `<div>` attributes, with a `.DrawerTitle` and a `.DrawerClose` as children. */
	export interface DrawerHeaderProps extends Sidebar.HeaderProps {}

	/** Native `<span>` attributes, with the drawer's heading as children. */
	export interface DrawerTitleProps extends TagProps<"span"> {}

	/** Native `<button>` attributes; `aria-label` names it ("Close menu"). */
	export interface DrawerCloseProps extends Omit<Button.Props, "children"> {}

	/** Native `<div>` attributes, with the tree drawn again for the drawer. */
	export interface DrawerContentProps extends Sidebar.ContentProps {}
}

/** The values a part reads when no layout surrounds it. */
const DEFAULT_CONTEXT: DocsLayout.Context = {
	toc: [],
	tocMinItems: TOC_MIN_ITEMS,
	outlined: false,
	dock: "lg",
	drawerId: "docs-drawer",
	measure: "64rem",
	proseMeasure: "66ch",
	maxWidth: "88rem",
};

/**
 * Reads the layout's context, falling back to the defaults the layout uses so a part drawn
 * alone still renders.
 *
 * @param handle The part's handle.
 * @returns The resolved layout values.
 */
function readContext<P>(handle: Handle<P>): DocsLayout.Context {
	return (handle.context.get(DocsLayout) as DocsLayout.Context | undefined) ?? DEFAULT_CONTEXT;
}

/**
 * Renders the shell's outer box and the offset a jumped-to element clears, and shares the
 * headings, the dock and the widths with its parts. Write `.Header`, `.Shell` and `.Drawer`
 * inside it. Load `@sdxc/ui/table-of-contents` and `@sdxc/ui/dialog-dismiss` in the browser
 * entry. `--ui-docs-scroll-margin` carries the offset for anything jumped to.
 *
 * @param handle Runtime handle carrying the shell's props and providing the context.
 * @returns The render function producing the shell's outer box.
 * @example
 * <DocsLayout toc={anchors}>
 * 	<DocsLayout.Shell>
 * 		<DocsLayout.Sidebar><DocsNav tree={tree} activePath={path} /></DocsLayout.Sidebar>
 * 		<DocsLayout.Content>
 * 			<DocsLayout.Bar><DocsLayout.Menu>Menu</DocsLayout.Menu><DocsLayout.BarOutline>On this page</DocsLayout.BarOutline></DocsLayout.Bar>
 * 			<DocsLayout.Article>{page}</DocsLayout.Article>
 * 		</DocsLayout.Content>
 * 		<DocsLayout.Rail><DocsLayout.Outline>On this page</DocsLayout.Outline></DocsLayout.Rail>
 * 	</DocsLayout.Shell>
 * 	<DocsLayout.Drawer aria-label="Documentation">…</DocsLayout.Drawer>
 * </DocsLayout>
 */
export function DocsLayout(handle: Handle<DocsLayout.Props, DocsLayout.Context>) {
	return () => {
		let {
			toc = [],
			tocMinItems = TOC_MIN_ITEMS,
			stickyTop = "0px",
			dock = "lg",
			measure = "64rem",
			proseMeasure = "66ch",
			maxWidth = "88rem",
			drawerId = "docs-drawer",
			mix,
			...rest
		} = handle.props;
		let outlined = toc.length >= tocMinItems;
		handle.context.set({
			toc,
			tocMinItems,
			outlined,
			dock,
			drawerId,
			measure,
			proseMeasure,
			maxWidth,
		});

		return (
			<div
				{...rest}
				data-slot="docs-layout"
				mix={mergeMix(
					[
						raw({
							inlineSize: "100%",
							"--docs-sticky-top": stickyTop,
							"--ui-docs-scroll-margin": outlined
								? `calc(${stickyTop} + ${BAR_HEIGHT} + 1rem)`
								: `calc(${stickyTop} + 1rem)`,
						}),
						media(
							UNDOCK_QUERY[dock],
							raw({ "--ui-docs-scroll-margin": `calc(${stickyTop} + ${BAR_HEIGHT} + 1rem)` }),
						),
						media(RAIL_QUERY, raw({ "--ui-docs-scroll-margin": `calc(${stickyTop} + 1.5rem)` })),
					],
					mix,
				)}
			/>
		);
	};
}

/**
 * A site header drawn above the shell, kept on screen as the page scrolls; pass its height
 * as the layout's `stickyTop`.
 *
 * @param handle Runtime handle carrying the header box's props.
 * @returns The render function producing the header box.
 */
DocsLayout.Header = function DocsLayoutHeader(handle: Handle<DocsLayout.HeaderProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				{...rest}
				data-slot="docs-header"
				mix={mergeMix([sticky(), insBs(0), z(3), bg()], mix)}
			/>
		);
	};
};

/**
 * The centred grid of columns: a 15rem `.Sidebar` docked from the dock width, the
 * `.Content` column, a 13rem `.Rail` from 75rem when the page has enough headings, and a
 * `.Footer` closing the article and rail columns, never under the sidebar, so the docked
 * sidebar runs to the viewport's foot. A column left out takes no room.
 *
 * @param handle Runtime handle carrying the grid's props.
 * @returns The render function producing the grid.
 */
DocsLayout.Shell = function DocsLayoutShell(handle: Handle<DocsLayout.ShellProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let { dock, maxWidth } = readContext(handle);
		let docked = DOCK_QUERY[dock];
		let sidebar = `[${PART}=sidebar]`;
		let rail = `[${PART}=rail]`;

		return (
			<div
				{...rest}
				data-slot="docs-shell"
				mix={mergeMix(
					[
						raw({
							"--docs-gutter": "1rem",
							display: "grid",
							gridTemplateColumns: "minmax(0, 1fr)",
							columnGap: "2.5rem",
							alignItems: "start",
							maxInlineSize: maxWidth,
							marginInline: "auto",
							paddingInline: "var(--docs-gutter)",
						}),
						when(`&:has(> [${PART}=footer])`, raw({ "--docs-article-end": "3rem" })),
						media("(min-width: 48rem)", raw({ "--docs-gutter": "1.5rem" })),
						media("(min-width: 64rem)", raw({ "--docs-gutter": "2rem" })),
						media(docked, [
							when(`&:has(> ${sidebar})`, raw({ gridTemplateColumns: "15rem minmax(0, 1fr)" })),
							when(
								`&:has(> ${sidebar}) > [${PART}=footer]`,
								raw({ gridColumn: "2 / -1", gridRow: "2" }),
							),
						]),
						media(RAIL_QUERY, [
							when(`&:has(> ${rail})`, raw({ gridTemplateColumns: "minmax(0, 1fr) 13rem" })),
							when(
								`&:has(> ${sidebar}):has(> ${rail})`,
								raw({ gridTemplateColumns: "15rem minmax(0, 1fr) 13rem" }),
							),
							when(`&:not(:has(> ${sidebar})) > [${PART}=footer]`, raw({ gridColumn: "1 / -1" })),
						]),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The docked sidebar: hidden below the dock width, where `.Drawer` takes over, and from it
 * pinned from below the sticky chrome to the viewport's foot, scrolling on its own.
 *
 * @param handle Runtime handle carrying the column's props.
 * @returns The render function producing the column.
 */
DocsLayout.Sidebar = function DocsLayoutSidebar(handle: Handle<DocsLayout.SidebarProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let { dock } = readContext(handle);

		return (
			<div
				{...rest}
				data-slot="docs-sidebar"
				data-docs-layout-part="sidebar"
				mix={mergeMix(
					[
						hidden(),
						media(DOCK_QUERY[dock], [
							raw({
								display: "block",
								gridRow: "1 / span 2",
								alignSelf: "start",
								boxSizing: "border-box",
							}),
							sticky(),
							insBs("var(--docs-sticky-top)"),
							bs("calc(100dvh - var(--docs-sticky-top))"),
							overflowY("auto"),
							raw({
								overscrollBehavior: "contain",
								scrollbarWidth: "thin",
								paddingInline: RING_CLEARANCE,
								marginInline: `-${RING_CLEARANCE}`,
							}),
							pbs("2rem"),
							pbe("3rem"),
						]),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The column holding the sticky `.Bar` and the `.Article`, so the bar stays on screen for the
 * whole article.
 *
 * @param handle Runtime handle carrying the column's props.
 * @returns The render function producing the column.
 */
DocsLayout.Content = function DocsLayoutContent(handle: Handle<DocsLayout.ContentProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let { dock } = readContext(handle);

		return (
			<div
				{...rest}
				data-slot="docs-content"
				data-docs-layout-part="content"
				mix={mergeMix([minIs(0), media(DOCK_QUERY[dock], raw({ gridRow: "1" }))], mix)}
			/>
		);
	};
};

/**
 * The sticky bar over the article on a narrow screen, bleeding to the screen's edges: the
 * `.Menu` button below the dock width and the `.BarOutline` below 75rem. Docked on a page
 * without enough headings it has nothing to show and hides.
 *
 * @param handle Runtime handle carrying the bar's props.
 * @returns The render function producing the bar.
 */
DocsLayout.Bar = function DocsLayoutBar(handle: Handle<DocsLayout.BarProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let { dock, outlined } = readContext(handle);

		return (
			<div
				{...rest}
				data-slot="docs-bar"
				mix={mergeMix(
					[
						hstack({ gap: 1, align: "center" }),
						sticky(),
						insBs("var(--docs-sticky-top)"),
						z(2),
						raw({
							minBlockSize: BAR_HEIGHT,
							marginInline: "calc(-1 * var(--docs-gutter))",
							paddingInline: "calc(var(--docs-gutter) - 0.5rem) var(--docs-gutter)",
						}),
						bg(),
						borderEdge("block-end", { color: "neutral.border", width: 1, style: "solid" }),
						media(DOCK_QUERY[dock], [
							raw({ marginInline: 0, paddingInline: 0 }),
							outlined ? [] : hidden(),
						]),
						media(RAIL_QUERY, hidden()),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The bar's button that opens `.Drawer` below the dock width, ruled off from the headings
 * after it when the page has them. Its children are the label ("Menu").
 *
 * @param handle Runtime handle carrying the button's props.
 * @returns The render function producing the button.
 * @example <DocsLayout.Menu>Menu</DocsLayout.Menu>
 */
DocsLayout.Menu = function DocsLayoutMenu(handle: Handle<DocsLayout.MenuProps>) {
	return () => {
		let { children, ...rest } = handle.props;
		let { dock, drawerId, outlined } = readContext(handle);

		return (
			<span
				data-slot="docs-menu"
				mix={[
					inlineFlex(),
					shrink(0),
					outlined
						? raw({
								borderInlineEnd: "1px solid var(--ui-neutral-border)",
								paddingInlineEnd: "0.25rem",
							})
						: [],
					media(DOCK_QUERY[dock], hidden()),
				]}
			>
				<Button
					type="button"
					variant="ghost"
					color="neutral"
					size="sm"
					commandfor={drawerId}
					command="show-modal"
					{...rest}
				>
					<MenuIcon size={16} aria-hidden="true" />
					{children}
				</Button>
			</span>
		);
	};
};

/**
 * The page's headings as the bar's jump list, marking the one being read; it draws nothing
 * when the page has too few headings. The children name it, such as "On this page".
 *
 * @param handle Runtime handle carrying the list's props.
 * @returns The render function producing the list.
 */
DocsLayout.BarOutline = function DocsLayoutBarOutline(handle: Handle<DocsLayout.OutlineProps>) {
	return () => {
		let { children } = handle.props;
		let { outlined, toc, tocMinItems } = readContext(handle);
		if (!outlined) return null;
		return <TableOfContents items={toc} label={children} layout="bar" minItems={tocMinItems} />;
	};
};

/**
 * The article: running text at the prose measure while code, images, tables and charts fill
 * the column, long words broken, wide code or tables scrolled inside their own box, and
 * headings with an `id` stopping clear of the sticky chrome.
 *
 * @param handle Runtime handle carrying the article's props.
 * @returns The render function producing the article.
 */
DocsLayout.Article = function DocsLayoutArticle(handle: Handle<DocsLayout.ArticleProps>) {
	return () => {
		let { main = true, mix, ...rest } = handle.props;
		let { measure, proseMeasure } = readContext(handle);
		let mixins = mergeMix(articleMixins(measure, proseMeasure), mix);

		return main ? (
			<main {...rest} data-slot="docs-article" mix={mixins} />
		) : (
			<div {...(rest as TagProps<"div">)} data-slot="docs-article" mix={mixins} />
		);
	};
};

/**
 * The heading rail beside the article from 75rem, sticky below the chrome and scrolling on
 * its own, stacking what it holds 1.5rem apart. It sticks within the article's row, so at the
 * page's end it rises with the article and leaves the footer clear. It draws nothing on a
 * page with too few headings, so the shell keeps two columns.
 *
 * @param handle Runtime handle carrying the rail's props.
 * @returns The render function producing the rail.
 */
DocsLayout.Rail = function DocsLayoutRail(handle: Handle<DocsLayout.RailProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let { outlined } = readContext(handle);
		if (!outlined) return null;

		return (
			<div
				data-docs-layout-part="rail"
				mix={[
					hidden(),
					media(RAIL_QUERY, raw({ display: "block", gridRow: "1", alignSelf: "stretch" })),
				]}
			>
				<div
					{...rest}
					data-slot="docs-rail"
					mix={mergeMix(
						[
							vstack({ gap: 6 }),
							sticky(),
							insBs("var(--docs-sticky-top)"),
							maxBs("calc(100dvh - var(--docs-sticky-top))"),
							overflowY("auto"),
							raw({ scrollbarWidth: "thin" }),
							pb("2.5rem"),
						],
						mix,
					)}
				/>
			</div>
		);
	};
};

/**
 * The page's headings as the rail's list, marking the one being read. The children name it,
 * such as "On this page".
 *
 * @param handle Runtime handle carrying the list's props.
 * @returns The render function producing the list.
 */
DocsLayout.Outline = function DocsLayoutOutline(handle: Handle<DocsLayout.OutlineProps>) {
	return () => {
		let { children } = handle.props;
		let { outlined, toc, tocMinItems } = readContext(handle);
		if (!outlined) return null;
		return <TableOfContents items={toc} label={children} minItems={tocMinItems} />;
	};
};

/**
 * What closes the page, usually a `DocsFooter`, across the article and rail columns and
 * never under the docked sidebar.
 *
 * @param handle Runtime handle carrying the area's props.
 * @returns The render function producing the area.
 */
DocsLayout.Footer = function DocsLayoutFooter(handle: Handle<DocsLayout.FooterProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				{...rest}
				data-slot="docs-footer-area"
				data-docs-layout-part="footer"
				mix={mergeMix([minIs(0)], mix)}
			/>
		);
	};
};

/**
 * The drawer the sidebar opens in below the dock width, a modal that closes on a click
 * outside it. Write the tree again inside its `.DrawerContent`.
 *
 * @param handle Runtime handle carrying the drawer's props.
 * @returns The render function producing the drawer.
 */
DocsLayout.Drawer = function DocsLayoutDrawer(handle: Handle<DocsLayout.DrawerProps>) {
	return () => {
		let { children, id, ...rest } = handle.props;
		let { drawerId } = readContext(handle);
		return (
			<Sidebar.MobileNav {...rest} id={id ?? drawerId} data-slot="docs-drawer">
				{children}
				<DialogDismiss />
			</Sidebar.MobileNav>
		);
	};
};

/**
 * The drawer's top row: its title, then its close button pushed to the end.
 *
 * @param handle Runtime handle carrying the row's props.
 * @returns The render function producing the row.
 */
DocsLayout.DrawerHeader = function DocsLayoutDrawerHeader(
	handle: Handle<DocsLayout.DrawerHeaderProps>,
) {
	return () => <Sidebar.Header {...handle.props} data-slot="docs-drawer-header" />;
};

/**
 * The drawer's heading, matching its accessible name ("Documentation").
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the heading.
 */
DocsLayout.DrawerTitle = function DocsLayoutDrawerTitle(
	handle: Handle<DocsLayout.DrawerTitleProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				{...rest}
				data-slot="docs-drawer-title"
				mix={mergeMix([text("base"), weight("semibold"), fg("neutral.emphasis")], mix)}
			/>
		);
	};
};

/**
 * The button that closes the drawer, at the end of its top row.
 *
 * @param handle Runtime handle carrying the button's props.
 * @returns The render function producing the button.
 * @example <DocsLayout.DrawerClose aria-label="Close menu" />
 */
DocsLayout.DrawerClose = function DocsLayoutDrawerClose(
	handle: Handle<DocsLayout.DrawerCloseProps>,
) {
	return () => {
		let { drawerId } = readContext(handle);
		return (
			<span data-slot="docs-drawer-close" mix={[mis("auto")]}>
				<Button
					type="button"
					variant="ghost"
					color="neutral"
					size="sm"
					commandfor={drawerId}
					command="close"
					{...handle.props}
				>
					<XIcon size={16} aria-hidden="true" />
				</Button>
			</span>
		);
	};
};

/**
 * The drawer's scrolling body, holding the tree.
 *
 * @param handle Runtime handle carrying the body's props.
 * @returns The render function producing the body.
 */
DocsLayout.DrawerContent = function DocsLayoutDrawerContent(
	handle: Handle<DocsLayout.DrawerContentProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<Sidebar.Content
				{...rest}
				data-slot="docs-drawer-content"
				mix={mergeMix([vstack({ gap: 0 }), pb("1rem")], mix)}
			/>
		);
	};
};

/**
 * Running text in the article that stops at the prose measure. Elements a component draws
 * (`data-slot`) keep their own width unless listed, so a code block, file tree or props
 * table inside a list or a step still grows to the column. What a figure draws fills the figure,
 * lists and text included, and its caption is read, so it keeps the measure.
 */
const PROSE_SELECTOR = [
	"& :where(p, ul, ol, dl, blockquote, h1, h2, h3, h4, h5, h6, hr):not([data-slot])",
	'& :where([data-slot="anchor-heading"], [data-slot="callout"], [data-slot="docs-page-header"])',
].join(", ");

/**
 * The article column's mixins. Its end padding is 3rem when the shell has a footer after it
 * and 5rem otherwise, read from the shell's `--docs-article-end`.
 */
function articleMixins(measure: string, proseMeasure: string) {
	return [
		raw({ maxInlineSize: measure, "--ui-docs-prose-measure": proseMeasure }),
		when(PROSE_SELECTOR, raw({ maxInlineSize: "var(--ui-docs-prose-measure)" })),
		when("& :where(figure)", raw({ "--ui-docs-prose-measure": "none" })),
		when(
			"& :where(figcaption):not([data-slot])",
			raw({ "--ui-docs-prose-measure": proseMeasure, maxInlineSize: proseMeasure }),
		),
		overflowWrap("break-word"),
		pbs("2rem"),
		pbe("var(--docs-article-end, 5rem)"),
		media("(min-width: 48rem)", pbs("2.5rem")),
		when(
			"& :is(h2, h3, h4, h5, h6)[id]",
			raw({ scrollMarginBlockStart: "var(--ui-docs-scroll-margin)" }),
		),
		when("& :is(pre, table)", raw({ maxInlineSize: "100%", overflowX: "auto" })),
		when("& table", raw({ display: "block" })),
	];
}
