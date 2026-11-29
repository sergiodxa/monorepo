/**
 * Overtone's app shell: a viewport-tall split view with a tinted sidebar of sections, a list
 * column and a detail pane, each scrolling on its own under a translucent title bar. Below
 * 64rem the sidebar is a popover sheet; below 48rem each address shows one pane.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "remix/component";

import {
	ArchiveIcon,
	ArrowLeftIcon,
	BookAIcon,
	BookmarkIcon,
	BookOpenIcon,
	CircleUserIcon,
	HashIcon,
	LayersIcon,
	LinkIcon,
	MailIcon,
	PenLineIcon,
	RssIcon,
	SearchIcon,
	StickyNoteIcon,
} from "@sdxc/icons";
import { keyframes } from "@sdxc/u/animation";
import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { media, supports } from "@sdxc/u/responsive";
import { m } from "@sdxc/u/size";
import { focusVisible, hover, when } from "@sdxc/u/state";
import { text, truncate, weight } from "@sdxc/u/typography";
import { Sidebar } from "@sdxc/ui";
import { readSplitViewLayout, SplitView, SplitViewToggle } from "@sdxc/ui/app/split-view";
import { Frame } from "remix/component";

import type { DemoBlogContext } from "~/resources/views/demo-blogs";

import DemoTheme from "~/resources/components/demo-theme";
import {
	ABOUT_PAGE,
	ARCHIVE_PAGE,
	FEED_PAGE,
	SEARCH_PAGE,
	SUBSCRIBE_PAGE,
	TAGS_PAGE,
} from "~/resources/views/demo-blogs";
import { OvertoneDetailSync } from "~/resources/views/demo-blogs/overtone/detail-sync";
import routes from "~/routes/web";

/** The split view's id; its panes take `overtone-sidebar`, `overtone-list` and `overtone-detail`. */
const VIEW_ID = "overtone";

/** Below this view width the sidebar is a sheet a title bar's button opens. */
const SHEET_QUERY = "@container ui-split-view (width < 64rem)";

/** Below this view width the view shows one pane per address. */
const SINGLE_QUERY = "@container ui-split-view (width < 48rem)";

/**
 * The frame the detail pane is mounted as: opening a post the list holds reloads only this
 * frame, so the sidebar and the list keep their scroll, width and selection.
 */
export const DETAIL_FRAME = "overtone-detail";

/** The cookie the split view keeps its pane widths in, which every page renders from. */
export const SPLIT_COOKIE = "overtone-split";

/** The sidebar's surface: the page a few percent toward the ink, quiet enough to recede. */
export const SIDEBAR_SURFACE =
	"color-mix(in oklch, var(--ui-neutral-fg-emphasis) 5%, var(--ui-bg))";

/** The list column's surface, one step lighter than the sidebar's. */
export const LIST_SURFACE = "color-mix(in oklch, var(--ui-neutral-fg-emphasis) 2%, var(--ui-bg))";

/** The detail pane's surface, the page itself, so reading happens on the brightest sheet. */
export const DETAIL_SURFACE = "var(--ui-bg)";

/** The title bars' height, which the article's own sticky outline bar sits below. */
export const BAR_HEIGHT = "3rem";

/** The icon each kind of post is listed with, in the sidebar and beside every row. */
export const KIND_ICONS: Record<string, typeof PenLineIcon> = {
	articles: PenLineIcon,
	tutorials: BookOpenIcon,
	notes: StickyNoteIcon,
	links: BookmarkIcon,
	glossary: BookAIcon,
};

/** A section of the sidebar a page belongs to, which the sidebar marks as current. */
export type ShellSection =
	| "all"
	| `kind:${string}`
	| "archive"
	| "topics"
	| "search"
	| "about"
	| "subscribe";

export namespace OvertoneShell {
	export interface Props {
		context: DemoBlogContext;
		/** The sidebar row the page belongs to; none marks nothing current. */
		section?: ShellSection;
		/** The list column; `null` folds it away, so the detail pane takes its width. */
		list: ListPane.Props | null;
		detail: DetailPane.Props;
		/** The pane a phone shows at this address. */
		active: "list" | "detail";
	}
}

/**
 * Renders the themed shell filling the viewport, its detail pane mounted as the
 * {@link DETAIL_FRAME} frame of the page's own address, which the server inlines; a request
 * for that frame gets the pane alone. The layout comes from the address, so every page
 * draws whole with script off.
 */
export function OvertoneShell(handle: Handle<OvertoneShell.Props>) {
	return () => {
		let { active, context, detail, list, section } = handle.props;
		let { site } = context;
		let pane = (
			<DetailPane
				{...detail}
				listShown={list !== null}
				documentTitle={detail.title === site.name ? site.name : `${detail.title} — ${site.name}`}
			/>
		);
		if (context.request.headers.get("X-Remix-Target") === DETAIL_FRAME) return pane;
		let url = new URL(context.request.url);
		let remembered = readSplitViewLayout(context.request.headers.get("Cookie"), SPLIT_COOKIE);
		let collapsed = (remembered?.collapsed ?? []).filter((pane) => pane !== "list");
		let layout = {
			...remembered,
			collapsed: list === null ? [...collapsed, "list" as const] : collapsed,
		};
		return (
			<DemoTheme brand={site.theme.brand} neutral={site.theme.neutral} tokens={site.theme.tokens}>
				<div
					data-slot="overtone-shell"
					mix={[
						raw({
							blockSize: "100dvh",
							display: "flex",
							flexDirection: "column",
							backgroundColor: DETAIL_SURFACE,
							"--ui-app-sidebar-width": "14.5rem",
							"--ui-app-list-width": "21rem",
							"--ui-app-sheet-width": "17rem",
						}),
						when(
							"& :where(h1, h2, h3)",
							raw({
								fontFamily: "var(--demo-blog-heading-font, inherit)",
								fontWeight: "var(--demo-blog-heading-weight, 650)",
							}),
						),
					]}
				>
					<SplitView
						id={VIEW_ID}
						active={active}
						layout={layout}
						cookie={SPLIT_COOKIE}
						scrollKey={section ?? "none"}
						cookiePath={context.href()}
						keys="page"
						mix={[raw({ flex: "1 1 auto", minBlockSize: 0 })]}
					>
						<SplitView.Sidebar resizeLabel="Resize sections">
							<SectionNav context={context} section={section} />
						</SplitView.Sidebar>
						<SplitView.List resizeLabel="Resize posts">
							{list === null ? null : <ListPane {...list} />}
						</SplitView.List>
						<SplitView.Detail>
							<Frame name={DETAIL_FRAME} src={`${url.pathname}${url.search}`} />
						</SplitView.Detail>
					</SplitView>
				</div>
			</DemoTheme>
		);
	};
}

namespace SectionNav {
	export interface Props {
		context: DemoBlogContext;
		section?: ShellSection;
	}
}

/**
 * The sidebar: the blog's name, every section with its count, then the ways to browse and the
 * author's own pages, outbound links last and marked as leaving the blog.
 */
function SectionNav(handle: Handle<SectionNav.Props>) {
	return () => {
		let { context, section } = handle.props;
		let { posts, site } = context;
		let href = context.href;
		return (
			<nav
				aria-label={`${site.name} sections`}
				data-slot="overtone-sidebar"
				mix={[
					vstack({ gap: 0, align: "stretch" }),
					raw({
						minBlockSize: "100%",
						backgroundColor: SIDEBAR_SURFACE,
						"--ui-sidebar-link-block-size": "2rem",
						"--ui-sidebar-link-font-size": "0.8125rem",
						"--ui-sidebar-link-current-bg": "var(--ui-brand-bg-solid)",
						"--ui-sidebar-link-current-fg": "var(--ui-brand-fg-on-solid)",
						"--ui-sidebar-badge-bg": "transparent",
						"--ui-sidebar-badge-current-bg":
							"color-mix(in oklch, var(--ui-brand-fg-on-solid) 22%, transparent)",
						"--ui-sidebar-badge-current-fg": "var(--ui-brand-fg-on-solid)",
					}),
				]}
			>
				<div
					mix={[
						hstack({ gap: 2, align: "center" }),
						raw({
							position: "sticky",
							insetBlockStart: 0,
							zIndex: 1,
							minBlockSize: BAR_HEIGHT,
							paddingInline: "0.75rem",
							backgroundColor: `color-mix(in oklch, ${SIDEBAR_SURFACE} 82%, transparent)`,
							backdropFilter: "saturate(1.5) blur(14px)",
						}),
					]}
				>
					<a
						href={href()}
						mix={[
							hstack({ gap: 2, align: "center" }),
							raw({ textDecoration: "none", fontSize: "0.9375rem", letterSpacing: "-0.01em" }),
							fg("neutral.emphasis"),
							weight("semibold"),
							focusVisible(
								raw({ outline: "2px solid var(--ui-brand-ring)", outlineOffset: "2px" }),
							),
						]}
					>
						{site.mark()}
						<span>{site.name}</span>
					</a>
				</div>
				<div mix={[vstack({ gap: 0, align: "stretch" }), raw({ padding: "0.25rem 0.5rem 1rem" })]}>
					<Sidebar.Group>
						<Sidebar.Menu>
							<NavRow
								href={href()}
								icon={<LayersIcon size={16} aria-hidden="true" />}
								label="All"
								count={posts.length}
								current={section === "all"}
							/>
							{Object.entries(site.kinds).map(([kind, entry]) => {
								let Icon = KIND_ICONS[kind] ?? LayersIcon;
								return (
									<NavRow
										key={kind}
										href={`${href()}?type=${kind}`}
										icon={<Icon size={16} aria-hidden="true" />}
										label={entry.label}
										count={posts.filter((post) => post.kind === kind).length}
										current={section === `kind:${kind}`}
									/>
								);
							})}
						</Sidebar.Menu>
					</Sidebar.Group>
					<Sidebar.Group>
						<Sidebar.GroupLabel>Browse</Sidebar.GroupLabel>
						<Sidebar.Menu>
							<NavRow
								href={href(ARCHIVE_PAGE)}
								icon={<ArchiveIcon size={16} aria-hidden="true" />}
								label="Archive"
								current={section === "archive"}
							/>
							<NavRow
								href={href(TAGS_PAGE)}
								icon={<HashIcon size={16} aria-hidden="true" />}
								label="Topics"
								current={section === "topics"}
							/>
							<NavRow
								href={href(SEARCH_PAGE)}
								icon={<SearchIcon size={16} aria-hidden="true" />}
								label="Search"
								current={section === "search"}
							/>
						</Sidebar.Menu>
					</Sidebar.Group>
					<Sidebar.Group>
						<Sidebar.GroupLabel>{site.author.name}</Sidebar.GroupLabel>
						<Sidebar.Menu>
							<NavRow
								href={href(ABOUT_PAGE)}
								icon={<CircleUserIcon size={16} aria-hidden="true" />}
								label="About"
								current={section === "about"}
							/>
							<NavRow
								href={href(SUBSCRIBE_PAGE)}
								icon={<MailIcon size={16} aria-hidden="true" />}
								label="Subscribe"
								current={section === "subscribe"}
							/>
							<NavRow
								href={href(FEED_PAGE)}
								icon={<RssIcon size={16} aria-hidden="true" />}
								label="RSS feed"
							/>
							{site.author.links.map((link) => (
								<NavRow
									key={link.href}
									href={link.href}
									icon={<LinkIcon size={16} aria-hidden="true" />}
									label={link.label}
									external
								/>
							))}
						</Sidebar.Menu>
					</Sidebar.Group>
				</div>
				<p
					mix={[
						m(0),
						raw({ marginBlockStart: "auto", padding: "0.75rem 1rem 1rem", lineHeight: 1.4 }),
						text("xs"),
						fg("neutral.muted"),
					]}
				>
					An invented blog,{" "}
					<a
						href={routes.showcase.show.href({ slug: context.slug })}
						mix={[fg("inherit"), media("(hover: hover)", hover(fg("neutral.emphasis")))]}
					>
						a demo built with @sdxc/ui
					</a>
					.
				</p>
			</nav>
		);
	};
}

namespace NavRow {
	export interface Props {
		href: string;
		/** A 16px glyph naming the section. */
		icon: RemixNode;
		label: string;
		/** How many posts the section holds, shown at the row's end. */
		count?: number;
		current?: boolean;
		/** Marks a link that leaves the blog with an arrow out and `rel="me"`. */
		external?: boolean;
	}
}

/** One sidebar row; the current one is the brand's solid pill the sidebar's properties name. */
function NavRow(handle: Handle<NavRow.Props>) {
	return () => {
		let { count, current = false, external = false, href, icon, label } = handle.props;
		return (
			<Sidebar.MenuItem>
				<Sidebar.MenuLink
					href={href}
					active={current}
					rel={external ? "me noreferrer" : undefined}
					data-slot="overtone-nav-row"
				>
					<span
						data-slot="icon"
						mix={[hstack({ align: "center", justify: "center" }), raw({ flexShrink: 0 })]}
					>
						{icon}
					</span>
					<span mix={[truncate()]}>{label}</span>
					{count === undefined ? null : <Sidebar.MenuBadge>{count}</Sidebar.MenuBadge>}
					{external ? (
						<span
							aria-hidden="true"
							mix={[raw({ marginInlineStart: "auto" }), fg("neutral.muted")]}
						>
							↗
						</span>
					) : null}
				</Sidebar.MenuLink>
			</Sidebar.MenuItem>
		);
	};
}

namespace TitleBar {
	export interface Props {
		/** The pane's surface, which the bar lets show through behind its blur. */
		surface: string;
		children: RemixNode;
		/** Controls before the title, such as the sheet button or a back link. */
		leading?: RemixNode;
		/** Controls after the title. */
		trailing?: RemixNode;
		/**
		 * Fades the title and the bar's edge in as the pane scrolls past its own heading, where
		 * scroll timelines run; elsewhere both are shown from the start.
		 */
		magic?: boolean;
	}
}

/** A pane's sticky, translucent title bar, its content blurred as it scrolls underneath. */
export function TitleBar(handle: Handle<TitleBar.Props>) {
	return () => {
		let { children, leading, magic = false, surface, trailing } = handle.props;
		return (
			<div
				data-slot="overtone-title-bar"
				mix={[
					hstack({ gap: 1, align: "center" }),
					raw({
						position: "sticky",
						insetBlockStart: 0,
						zIndex: 3,
						flexShrink: 0,
						minBlockSize: BAR_HEIGHT,
						paddingInline: "0.5rem",
						backgroundColor: `color-mix(in oklch, ${surface} 80%, transparent)`,
						backdropFilter: "saturate(1.5) blur(14px)",
						borderBlockEnd:
							"1px solid color-mix(in oklch, var(--ui-neutral-border) 80%, transparent)",
					}),
					magic ? magicEdge() : [],
				]}
			>
				{leading}
				<div
					mix={[
						hstack({ gap: 2, align: "baseline" }),
						raw({ flex: "1 1 0%", minInlineSize: 0, paddingInline: "0.375rem" }),
						magic ? magicTitle() : [],
					]}
				>
					{children}
				</div>
				{trailing}
			</div>
		);
	};
}

/** Fades a title bar's hairline in over the first few rows of scroll. */
function magicEdge() {
	return [
		keyframes("overtone-bar-edge", {
			from: { borderBlockEndColor: "transparent" },
			to: { borderBlockEndColor: "color-mix(in oklch, var(--ui-neutral-border) 80%, transparent)" },
		}),
		supports(
			"(animation-timeline: scroll())",
			raw({
				animationName: "overtone-bar-edge",
				animationDuration: "auto",
				animationTimingFunction: "linear",
				animationFillMode: "both",
				animationTimeline: "scroll(nearest block)",
				animationRange: "0 1.5rem",
			}),
		),
	];
}

/**
 * Brings a title bar's title in once the page's own heading has scrolled under the bar, the
 * way a large title collapses into a native app's navigation bar.
 */
function magicTitle() {
	return [
		keyframes("overtone-bar-title", {
			from: { opacity: 0, translate: "0 0.375rem" },
			to: { opacity: 1, translate: "0 0" },
		}),
		supports(
			"(animation-timeline: scroll())",
			media(
				"(prefers-reduced-motion: no-preference)",
				raw({
					animationName: "overtone-bar-title",
					animationDuration: "auto",
					animationTimingFunction: "linear",
					animationFillMode: "both",
					animationTimeline: "scroll(nearest block)",
					animationRange: "4.5rem 7rem",
				}),
			),
		),
	];
}

/** A title bar's title, one line, in the chrome's size. */
export function barTitle() {
	return [
		m(0),
		raw({ fontSize: "0.875rem", minInlineSize: 0 }),
		truncate(),
		weight("semibold"),
		fg("neutral.emphasis"),
	];
}

/** A title bar's count or caption beside its title. */
export function barCaption() {
	return [m(0), raw({ fontSize: "0.75rem", flexShrink: 0 }), fg("neutral.muted")];
}

/** A square, 2rem button-sized link around one icon, for a title bar's controls. */
export function barIconLink() {
	return [
		hstack({ align: "center", justify: "center" }),
		raw({
			flexShrink: 0,
			inlineSize: "2rem",
			blockSize: "2rem",
			borderRadius: "var(--ui-radius-md, 0.375rem)",
			textDecoration: "none",
		}),
		fg("neutral.muted"),
		media(
			"(hover: hover)",
			hover([fg("neutral.emphasis"), raw({ backgroundColor: "var(--ui-neutral-bg-tint-hover)" })]),
		),
		focusVisible(raw({ outline: "2px solid var(--ui-brand-ring)", outlineOffset: "-2px" })),
		when('&[aria-disabled="true"]', raw({ opacity: 0.35, pointerEvents: "none" })),
	];
}

namespace SheetButton {
	export interface Props {
		/** The view width below which the button shows: while the sidebar is a sheet, or on a phone. */
		below: "sheet" | "single";
	}
}

/** The button opening the sidebar sheet, shown only while the sidebar is one. */
function SheetButton(handle: Handle<SheetButton.Props>) {
	return () => (
		<span
			mix={[
				raw(
					handle.props.below === "sheet"
						? { display: "none", flexShrink: 0, [SHEET_QUERY]: { display: "inline-flex" } }
						: { display: "none", flexShrink: 0, [SINGLE_QUERY]: { display: "inline-flex" } },
				),
			]}
		>
			<SplitViewToggle viewId={VIEW_ID} pane="sidebar" label="Show sections" />
		</span>
	);
}

export namespace ListPane {
	export interface Props {
		/** The list's name in its title bar, such as the section it shows. */
		title: string;
		/** How many entries the list holds, beside its title. */
		count?: number;
		/** Controls at the bar's end. */
		actions?: RemixNode;
		/** Shown under the bar while the sidebar is a sheet, such as the section filter. */
		narrow?: RemixNode;
		children: RemixNode;
	}
}

/** The list column: its title bar, the filter a phone needs, and the rows. */
function ListPane(handle: Handle<ListPane.Props>) {
	return () => {
		let { actions, children, count, narrow, title } = handle.props;
		return (
			<section
				aria-labelledby="overtone-list-title"
				data-slot="overtone-list"
				mix={[
					vstack({ gap: 0, align: "stretch" }),
					raw({ minBlockSize: "100%", backgroundColor: LIST_SURFACE }),
				]}
			>
				<TitleBar surface={LIST_SURFACE} leading={<SheetButton below="sheet" />} trailing={actions}>
					<h2 id="overtone-list-title" mix={[barTitle()]}>
						{title}
					</h2>
					{count === undefined ? null : (
						<span mix={[barCaption()]}>
							{count} {count === 1 ? "post" : "posts"}
						</span>
					)}
				</TitleBar>
				{narrow === undefined ? null : (
					<div
						mix={[
							raw({
								display: "none",
								padding: "0.5rem 0.75rem 0",
								[SHEET_QUERY]: { display: "block" },
							}),
						]}
					>
						{narrow}
					</div>
				)}
				<div mix={[raw({ padding: "0.375rem 0.5rem 1.5rem" })]}>{children}</div>
			</section>
		);
	};
}

export namespace DetailPane {
	export interface Props {
		/** The page's name, which the title bar brings in once the page's heading scrolls away. */
		title: string;
		/** On a phone, the list this page was opened from, linked from the bar. */
		back?: { href: string; label: string };
		/** Controls at the bar's end. */
		actions?: RemixNode;
		/** The address of the post the pane shows, whose list row is drawn selected. */
		selected?: string;
		children: RemixNode;
	}
}

/** What the shell hands the detail pane beyond the page's own props. */
interface ShellDetailProps extends DetailPane.Props {
	/** The document title the page sets once the frame swaps it in. */
	documentTitle: string;
	/** Whether the list column is on screen, which decides when the bar offers the sheet. */
	listShown: boolean;
}

/** The detail pane: its title bar, then the page. */
function DetailPane(handle: Handle<ShellDetailProps>) {
	return () => {
		let { actions, back, children, documentTitle, listShown, selected, title } = handle.props;
		return (
			<div
				data-slot="overtone-detail"
				mix={[
					vstack({ gap: 0, align: "stretch" }),
					raw({ flex: "1 0 auto", backgroundColor: DETAIL_SURFACE }),
				]}
			>
				<TitleBar
					surface={DETAIL_SURFACE}
					magic
					leading={
						back === undefined ? (
							<SheetButton below={listShown ? "single" : "sheet"} />
						) : (
							<BackLink href={back.href} label={back.label} />
						)
					}
					trailing={actions}
				>
					<p aria-hidden="true" mix={[barTitle()]}>
						{title}
					</p>
				</TitleBar>
				<div mix={[raw({ flex: "1 0 auto" })]}>{children}</div>
				<OvertoneDetailSync frame={DETAIL_FRAME} selected={selected} title={documentTitle} />
			</div>
		);
	};
}

namespace BackLink {
	export interface Props {
		href: string;
		label: string;
	}
}

/** The way back to the list a post was opened from, shown on a phone, where the list is hidden. */
function BackLink(handle: Handle<BackLink.Props>) {
	return () => (
		<a
			href={handle.props.href}
			data-slot="overtone-back"
			mix={[
				raw({
					display: "none",
					alignItems: "center",
					gap: "0.25rem",
					flexShrink: 0,
					blockSize: "2rem",
					paddingInline: "0.375rem 0.625rem",
					borderRadius: "var(--ui-radius-md, 0.375rem)",
					fontSize: "0.875rem",
					textDecoration: "none",
					[SINGLE_QUERY]: { display: "inline-flex" },
				}),
				fg("brand"),
				weight("medium"),
				focusVisible(raw({ outline: "2px solid var(--ui-brand-ring)", outlineOffset: "-2px" })),
			]}
		>
			<ArrowLeftIcon size={16} aria-hidden="true" />
			{handle.props.label}
		</a>
	);
}
