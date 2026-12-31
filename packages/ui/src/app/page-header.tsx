/**
 * The top of an app screen as composable parts: where it sits (a breadcrumb, or a parent link
 * on a narrow pane), the `<h1>` with its status and one-line description, the actions, and a
 * row of tabs that folds into "More ▾" on a narrow pane. The sticky variant compacts once stuck.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { Fragment } from "@remix-run/component";
import { ChevronDownIcon, ChevronLeftIcon } from "@sdxc/icons";
import { bg, fg, outline } from "@sdxc/u/color";
import { mergeMix, raw } from "@sdxc/u/general";
import { focusVisible, hover, when } from "@sdxc/u/state";
import { tabularNums, text, weight } from "@sdxc/u/typography";
import { generateUUID } from "@sdxc/uuid/v4";

import { Breadcrumbs } from "../components/breadcrumbs.js";
import { Menu } from "../components/menu.js";
import { mirrorInRtl } from "../styles/mirror-in-rtl.js";

/** The container the header measures and, when sticky, the one whose stuck state it reads. */
const CONTAINER = "ui-page-header";

/** The header's width from which the breadcrumb shows; narrower, the parent link does. */
const WIDE = `@container ${CONTAINER} (min-width: 40rem)`;

/** Every header width under {@link WIDE}. */
const NARROW = `@container ${CONTAINER} (max-width: 39.9375rem)`;

/** A header too narrow for the actions beside the title, which then follow the description. */
const STACKED = `@container ${CONTAINER} (max-width: 24.9375rem)`;

/**
 * Browsers that take a scroll-state container. Every other browser keeps a plain inline-size
 * container, so the width queries that pick the trail or the parent link apply everywhere.
 */
const SCROLL_STATE_SUPPORT = "@supports (container-type: scroll-state)";

/** The sticky header once it is held at the top while motion is welcome, which is when it compacts. */
const STUCK = `@container ${CONTAINER} scroll-state(stuck: top)`;

/** How many tabs a narrow header shows before the rest fold into "More". */
const DEFAULT_NARROW_TABS = 2;

/** The overflow menu's label when `more` is omitted. */
const DEFAULT_MORE_LABEL = "More";

/** Whether the header sticks and compacts when `sticky` is omitted. */
const DEFAULT_STICKY = false;

/** Motion for the compacting rows; reduced motion keeps the header full size. */
const EASE = "200ms cubic-bezier(0.2, 0, 0, 1)";

/** Selects the trail by the marker the header owns, so a caller's own `data-slot` keeps the layout. */
const CRUMBS = '[data-page-header-part="crumbs"]';

/** Selects the narrow pane's parent link. */
const PARENT = '[data-page-header-part="parent"]';

/** Selects the title, which takes the first column of its row. */
const TITLE = '[data-page-header-part="title"]';

/** Selects the status, right after the title. */
const STATUS = '[data-page-header-part="status"]';

/** Selects the description, which runs under the title's row. */
const DESCRIPTION = '[data-page-header-part="description"]';

/** Selects the actions, which end the title's row. */
const ACTIONS = '[data-page-header-part="actions"]';

/** Selects the tabs, the header's last row. */
const TABS = '[data-page-header-part="tabs"]';

/**
 * The title's row on a narrow header with nothing at its end: the status sits beside a title it
 * fits next to and moves under one it does not, so a long badge never takes the title's width.
 */
const WRAPPING_ROW = {
	display: "flex",
	flexWrap: "wrap",
	columnGap: "0.5rem",
	[`& > :not(${TITLE}, ${STATUS})`]: { flex: "1 0 100%" },
	[`& > ${TITLE}`]: { flex: "0 1 auto" },
	[`& > ${STATUS}`]: { flex: "0 1 auto", minInlineSize: "0", marginInlineStart: "0" },
};

/**
 * The status on a narrow header whose actions share the title's row, where it takes a line of
 * its own under the title rather than what little width the two leave.
 */
const STATUS_BELOW = { gridColumn: "1 / -2", minInlineSize: "0", marginInlineStart: "0" };

/** Prop types for {@link PageHeader} and its parts. */
export namespace PageHeader {
	/** Props accepted by {@link PageHeader}; its children are the header's parts. */
	export interface Props extends TagProps<"header"> {
		/**
		 * Sticks the header at `--ui-app-sticky-top` and compacts it once stuck: the trail, the
		 * parent link and the description fold away and the title shrinks. Reduced motion keeps
		 * it full size.
		 * @default false
		 */
		sticky?: boolean;
	}

	/** What the header shares with its parts. */
	export interface Context {
		/** Whether the header is the sticky variant, the only one that folds rows away. */
		sticky: boolean;
	}

	/** Every {@link Breadcrumbs} prop; `aria-label` names the landmark, such as "Breadcrumb". */
	export interface CrumbsProps extends Breadcrumbs.Props {}

	/** Props accepted by {@link PageHeader.Crumb}. */
	export type CrumbProps = Breadcrumbs.LinkProps & {
		/** This step is the screen shown: it links nowhere and sets `aria-current="page"`. */
		current?: boolean;
	};

	/** Every native `<a>` attribute; `href` is the screen above this one, its text that screen's name. */
	export type ParentProps = TagProps<"a">;

	/** Every native `<h1>` attribute; holds the screen's title. */
	export interface TitleProps extends TagProps<"h1"> {}

	/** Every native `<span>` attribute; holds a badge after the title, such as a record's status. */
	export interface StatusProps extends TagProps<"span"> {}

	/** Every native `<p>` attribute; holds one line under the title. */
	export interface DescriptionProps extends TagProps<"p"> {}

	/**
	 * Every native `<div>` attribute; holds the actions in the order drawn: secondary actions,
	 * the one primary action, then an overflow menu, so a destructive item in it comes last.
	 */
	export interface ActionsProps extends TagProps<"div"> {}

	/** Props accepted by {@link PageHeader.Tabs}; `aria-label` names the landmark, such as "Monitor views". */
	export interface TabsProps extends TagProps<"nav"> {
		/**
		 * How many tabs stay in the row under 40rem of header width; the rest move into a
		 * "More ▾" menu, the current tab always stays in the row, and the row folds only when
		 * two or more tabs would move.
		 * @default 2
		 */
		narrow?: number;
		/**
		 * The "More ▾" button's text and its menu's accessible name, in the app's own language.
		 * @default "More"
		 */
		more?: string;
	}

	/** Props accepted by {@link PageHeader.Tab}; its text is the tab's label. */
	export type TabProps = TagProps<"a"> & {
		href: string;
		/** A count after the label, such as open incidents. */
		count?: number;
		/** This tab is the view shown; sets `aria-current="page"`. */
		current?: boolean;
	};
}

/** Where a {@link PageHeader.Tab} draws itself: in the row, folded on a narrow header, or in "More". */
interface TabPlace {
	folded: boolean;
	menu: boolean;
}

/**
 * Renders the header as a `<header>` that measures its own width, laying out the parts it is
 * given: the trail or parent link on a row of their own, the title with its status and the
 * actions at the row's end, the description under both, and the tabs last. Narrower than 40rem
 * the actions sit beside the title and description; under 25rem they follow the description.
 *
 * @param handle Runtime handle carrying the header's props.
 * @returns The render function producing the header's markup.
 * @example
 * <PageHeader>
 * 	<PageHeader.Crumbs aria-label="Breadcrumb">
 * 		<PageHeader.Crumb href="/monitors">Monitors</PageHeader.Crumb>
 * 		<PageHeader.Crumb current>api.acme.dev</PageHeader.Crumb>
 * 	</PageHeader.Crumbs>
 * 	<PageHeader.Parent href="/monitors">Monitors</PageHeader.Parent>
 * 	<PageHeader.Title>api.acme.dev</PageHeader.Title>
 * 	<PageHeader.Status><Badge color="success">Up</Badge></PageHeader.Status>
 * 	<PageHeader.Actions><Button>Edit monitor</Button></PageHeader.Actions>
 * </PageHeader>
 */
export function PageHeader(handle: Handle<PageHeader.Props, PageHeader.Context>) {
	return () => {
		let { sticky = DEFAULT_STICKY, children, mix, ...rest } = handle.props;
		handle.context.set({ sticky });

		return (
			<header
				data-slot="page-header"
				{...rest}
				data-sticky={sticky ? "" : undefined}
				mix={mergeMix(
					[
						raw({
							display: "block",
							inlineSize: "100%",
							minInlineSize: "0",
							containerType: "inline-size",
							containerName: CONTAINER,
							...(sticky
								? { [SCROLL_STATE_SUPPORT]: { containerType: "inline-size scroll-state" } }
								: {}),
							overflowWrap: "anywhere",
						}),
						sticky
							? [
									raw({
										position: "sticky",
										insetBlockStart: "var(--ui-app-sticky-top, 0px)",
										zIndex: "2",
										boxSizing: "border-box",
										inlineSize: "calc(100% + 2 * var(--ui-app-gutter, 0px))",
										marginInline: "calc(-1 * var(--ui-app-gutter, 0px))",
										paddingInline: "var(--ui-app-gutter, 0px)",
									}),
									bg(),
								]
							: [],
					],
					mix,
				)}
			>
				<div
					data-slot="page-header-body"
					mix={[
						raw({
							display: "grid",
							gridTemplateColumns: "minmax(0, max-content) auto minmax(0, 1fr) auto",
							gridAutoFlow: "row dense",
							alignItems: "center",
							rowGap: "0.5rem",
							paddingBlock: "0 1rem",
							borderBlockEnd: "1px solid transparent",
							transition: `padding ${EASE}, border-color ${EASE}`,
							[`&:has(> ${TABS})`]: { paddingBlockEnd: "0" },
							[`& > :is(${CRUMBS}, ${PARENT}, ${DESCRIPTION}, ${TABS})`]: { gridColumn: "1 / -1" },
							[`& > ${TITLE}`]: { gridColumn: "1" },
							[`& > ${STATUS}`]: { gridColumn: "2" },
							[`& > ${ACTIONS}`]: { gridColumn: "4" },
						}),
						when(
							NARROW,
							raw({
								[`& > ${ACTIONS}`]: { alignSelf: "start" },
								[`&:has(> ${DESCRIPTION}) > ${ACTIONS}`]: { gridRow: "span 2" },
								[`&:has(> ${ACTIONS}) > ${DESCRIPTION}`]: { gridColumn: "1 / -2" },
								[`&:has(> ${ACTIONS}) > ${STATUS}`]: STATUS_BELOW,
								[`&:has(> ${STATUS}):not(:has(> ${ACTIONS}))`]: WRAPPING_ROW,
							}),
						),
						when(
							STACKED,
							raw({
								[`& > ${ACTIONS}, &:has(> ${DESCRIPTION}) > ${ACTIONS}`]: {
									gridColumn: "1 / -1",
									gridRow: "auto",
									order: "1",
								},
								[`&:has(> ${ACTIONS}) > ${DESCRIPTION}`]: { gridColumn: "1 / -1" },
								[`& > ${TABS}`]: { order: "2" },
								[`&:has(> ${STATUS})`]: WRAPPING_ROW,
							}),
						),
						sticky ? [] : when(WIDE, raw({ [`& > ${ACTIONS}`]: { marginBlock: "-0.5rem" } })),
						sticky
							? when(
									"@media (prefers-reduced-motion: no-preference)",
									when(STUCK, [
										raw({
											paddingBlock: "0.5rem",
											borderBlockEndColor: "var(--ui-neutral-border)",
										}),
										when(
											`&:has(> ${TABS})`,
											raw({ paddingBlockEnd: "0", borderBlockEndColor: "transparent" }),
										),
									]),
								)
							: [],
						when("@media (prefers-reduced-motion: reduce)", raw({ transition: "none" })),
					]}
				>
					{children}
				</div>
			</header>
		);
	};
}

/**
 * The header's trail from the app's root to this screen, shown from 40rem of header width,
 * as a {@link Breadcrumbs} of {@link PageHeader.Crumb}s that wraps onto a second line.
 *
 * @param handle Runtime handle carrying the trail's props.
 * @returns The render function producing the trail.
 * @example
 * <PageHeader.Crumbs aria-label="Breadcrumb">
 * 	<PageHeader.Crumb href="/monitors">Monitors</PageHeader.Crumb>
 * 	<PageHeader.Crumb current>api.acme.dev</PageHeader.Crumb>
 * </PageHeader.Crumbs>
 */
PageHeader.Crumbs = function PageHeaderCrumbs(handle: Handle<PageHeader.CrumbsProps>) {
	return () => {
		let { children, ...rest } = handle.props;
		return (
			<Fold
				name="crumbs"
				slot="page-header-crumbs"
				mix={[when(NARROW, raw({ display: "none" })), when(WIDE, raw({ display: "block" }))]}
			>
				<Breadcrumbs {...rest}>
					<Breadcrumbs.List mix={[raw({ flexWrap: "wrap", rowGap: "0.25rem" })]}>
						{children}
					</Breadcrumbs.List>
				</Breadcrumbs>
			</Fold>
		);
	};
};

/**
 * One step of the trail. The last one is the screen shown, marked `current`.
 *
 * @param handle Runtime handle carrying the step's props.
 * @returns The render function producing the step.
 * @example <PageHeader.Crumb href="/monitors">Monitors</PageHeader.Crumb>
 */
PageHeader.Crumb = function PageHeaderCrumb(handle: Handle<PageHeader.CrumbProps>) {
	return () => {
		let { current = false, ...rest } = handle.props;
		/** The current step links nowhere, so the link drops its `href` and names the page. */
		let link = (
			current ? { ...rest, href: undefined, "aria-current": "page" } : rest
		) as Breadcrumbs.LinkProps;
		return (
			<Breadcrumbs.Item>
				<Breadcrumbs.Link {...link} />
			</Breadcrumbs.Item>
		);
	};
};

/**
 * The screen above this one as a chevron link, shown under 40rem of header width where the
 * trail does not fit.
 *
 * @param handle Runtime handle carrying the link's props.
 * @returns The render function producing the link.
 * @example <PageHeader.Parent href="/monitors">Monitors</PageHeader.Parent>
 */
PageHeader.Parent = function PageHeaderParent(handle: Handle<PageHeader.ParentProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<Fold name="parent" mix={[when(WIDE, raw({ display: "none" }))]}>
				<a
					data-slot="page-header-parent"
					{...rest}
					mix={mergeMix(
						[
							raw({
								display: "inline-flex",
								alignItems: "center",
								gap: "0.25rem",
								maxInlineSize: "100%",
								textDecoration: "none",
								borderRadius: "0.25rem",
							}),
							text("sm"),
							fg("neutral.muted"),
							hover(fg("neutral.emphasis")),
							focusVisible(outline({ color: "brand.ring", offset: 2 })),
						],
						mix,
					)}
				>
					<ChevronLeftIcon size={16} aria-hidden="true" mix={[mirrorInRtl()]} />
					{children}
				</a>
			</Fold>
		);
	};
};

/**
 * The screen's `<h1>`: 20px, 24px from 40rem of header width, and 16px while a sticky header
 * is stuck.
 *
 * @param handle Runtime handle carrying the heading's props.
 * @returns The render function producing the heading.
 * @example <PageHeader.Title>api.acme.dev</PageHeader.Title>
 */
PageHeader.Title = function PageHeaderTitle(handle: Handle<PageHeader.TitleProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<h1
				data-slot="page-header-title"
				{...rest}
				data-page-header-part="title"
				mix={mergeMix(
					[
						raw({
							margin: "0",
							minInlineSize: "0",
							fontSize: "1.25rem",
							lineHeight: "1.25",
							letterSpacing: "-0.01em",
							textWrap: "balance",
							transition: `font-size ${EASE}`,
						}),
						weight("semibold"),
						fg("neutral.emphasis"),
						when(WIDE, raw({ fontSize: "1.5rem" })),
						when(
							"@media (prefers-reduced-motion: no-preference)",
							when(STUCK, raw({ fontSize: "1rem" })),
						),
						when("@media (prefers-reduced-motion: reduce)", raw({ transition: "none" })),
					],
					mix,
				)}
			>
				{children}
			</h1>
		);
	};
};

/**
 * A badge right after the title, such as the record's status.
 *
 * @param handle Runtime handle carrying the wrapper's props.
 * @returns The render function producing the status.
 * @example <PageHeader.Status><Badge color="success">Up</Badge></PageHeader.Status>
 */
PageHeader.Status = function PageHeaderStatus(handle: Handle<PageHeader.StatusProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="page-header-status"
				{...rest}
				data-page-header-part="status"
				mix={mergeMix([raw({ display: "inline-flex", marginInlineStart: "0.5rem" })], mix)}
			/>
		);
	};
};

/**
 * One line under the title, held to 75ch, which a sticky header folds away once stuck.
 *
 * @param handle Runtime handle carrying the paragraph's props.
 * @returns The render function producing the description.
 * @example <PageHeader.Description>HTTPS check every 30 seconds.</PageHeader.Description>
 */
PageHeader.Description = function PageHeaderDescription(
	handle: Handle<PageHeader.DescriptionProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<Fold name="description" mix={[raw({ minInlineSize: "0", marginBlockStart: "0.25rem" })]}>
				<p
					data-slot="page-header-description"
					{...rest}
					mix={mergeMix(
						[raw({ margin: "0", maxInlineSize: "75ch" }), text("sm"), fg("neutral.muted")],
						mix,
					)}
				/>
			</Fold>
		);
	};
};

/**
 * The actions at the end of the title's row, wrapping and aligned to the end when they run
 * out of room. Wide, they add no height to that row, so what follows starts at the same place
 * on a page with actions and one without. Under 25rem they follow the description.
 *
 * @param handle Runtime handle carrying the group's props.
 * @returns The render function producing the actions.
 * @example
 * <PageHeader.Actions>
 * 	<Button variant="outline">Pause</Button>
 * 	<Button>Edit monitor</Button>
 * </PageHeader.Actions>
 */
PageHeader.Actions = function PageHeaderActions(handle: Handle<PageHeader.ActionsProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="page-header-actions"
				{...rest}
				data-page-header-part="actions"
				mix={mergeMix(
					[
						raw({
							display: "flex",
							flexWrap: "wrap",
							alignItems: "center",
							justifyContent: "flex-end",
							gap: "0.5rem",
							marginInlineStart: "1rem",
							maxInlineSize: "100%",
						}),
						when(
							STACKED,
							raw({
								marginInlineStart: "0",
								marginBlockStart: "0.5rem",
								justifyContent: "flex-start",
							}),
						),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The views of one record as a row of {@link PageHeader.Tab} links under the title. Under 40rem
 * of header width the tabs past `narrow` fold into a popover "More ▾" menu that opens with no
 * script, keeping the current tab in the row.
 *
 * @param handle Runtime handle carrying the nav's props.
 * @returns The render function producing the tabs.
 * @example
 * <PageHeader.Tabs aria-label="Monitor views" more="More">
 * 	<PageHeader.Tab href="/overview" current>Overview</PageHeader.Tab>
 * 	<PageHeader.Tab href="/incidents" count={3}>Incidents</PageHeader.Tab>
 * </PageHeader.Tabs>
 */
PageHeader.Tabs = function PageHeaderTabs(handle: Handle<PageHeader.TabsProps>) {
	let moreId = `page-header-more-${generateUUID()}`;

	return () => {
		let {
			narrow = DEFAULT_NARROW_TABS,
			more = DEFAULT_MORE_LABEL,
			children,
			mix,
			...rest
		} = handle.props;
		let nodes = flattenParts(children);
		let tabs = nodes.filter((node) => isElementOf(node, PageHeader.Tab));
		let folded = foldedTabs(
			tabs.map((tab) => Boolean(tab.props.current)),
			narrow,
		);

		return (
			<nav
				data-slot="page-header-tabs"
				{...rest}
				data-page-header-part="tabs"
				mix={mergeMix(
					[
						raw({
							marginBlockStart: "0.25rem",
							overflowX: "auto",
							scrollbarWidth: "none",
							boxShadow: "inset 0 -1px 0 var(--ui-neutral-border)",
						}),
					],
					mix,
				)}
			>
				<ul
					mix={[
						raw({
							display: "flex",
							gap: "1rem",
							margin: "0",
							padding: "0",
							listStyle: "none",
							inlineSize: "max-content",
						}),
					]}
				>
					{nodes.map((node) => {
						if (!isElementOf(node, PageHeader.Tab)) return node;
						return <TabSlot folded={folded.has(tabs.indexOf(node))}>{node}</TabSlot>;
					})}
					{folded.size > 0 ? (
						<li data-slot="page-header-tabs-more" mix={[when(WIDE, raw({ display: "none" }))]}>
							<button
								type="button"
								commandfor={moreId}
								command="toggle-popover"
								aria-haspopup="menu"
								mix={[
									...tabMix(),
									raw({
										border: "none",
										background: "none",
										padding: "0",
										fontFamily: "inherit",
										cursor: "pointer",
									}),
								]}
							>
								{more}
								<ChevronDownIcon size={14} aria-hidden="true" />
							</button>
						</li>
					) : null}
				</ul>
				{folded.size > 0 ? (
					<Menu id={moreId} placement="bottom-end" aria-label={more}>
						{tabs.map((tab, index) =>
							folded.has(index) ? (
								<TabSlot folded menu>
									{tab}
								</TabSlot>
							) : null,
						)}
					</Menu>
				) : null}
			</nav>
		);
	};
};

/**
 * One tab under the title; each tab is a URL. In the row it is a 40px link with an accent
 * underline when current; folded on a narrow header it moves into the "More" menu.
 *
 * @param handle Runtime handle carrying the link's props.
 * @returns The render function producing the tab.
 * @example <PageHeader.Tab href="/incidents" count={3}>Incidents</PageHeader.Tab>
 */
PageHeader.Tab = function PageHeaderTab(handle: Handle<PageHeader.TabProps>) {
	return () => {
		let { href, count, current = false, children, mix, ...rest } = handle.props;
		let place = (handle.context.get(TabSlot) as TabPlace | undefined) ?? {
			folded: false,
			menu: false,
		};

		if (place.menu) {
			return (
				<Menu.Item href={href}>
					{children}
					{count !== undefined ? (
						<TabCount count={count} mix={[raw({ marginInlineStart: "auto" })]} />
					) : null}
				</Menu.Item>
			);
		}

		return (
			<li
				data-folded={place.folded ? "" : undefined}
				mix={[place.folded ? when(NARROW, raw({ display: "none" })) : []]}
			>
				<a
					{...rest}
					href={href}
					aria-current={current ? "page" : rest["aria-current"]}
					mix={mergeMix(tabMix(), mix)}
				>
					{children}
					{count !== undefined ? <TabCount count={count} /> : null}
				</a>
			</li>
		);
	};
};

/** Props accepted by {@link TabSlot}. */
interface TabSlotProps extends Partial<TabPlace> {
	children?: RemixNode;
}

/** Tells the {@link PageHeader.Tab} inside it where it draws: folded, or as a "More" menu item. */
function TabSlot(handle: Handle<TabSlotProps, TabPlace>) {
	return () => {
		let { folded = false, menu = false, children } = handle.props;
		handle.context.set({ folded, menu });
		return <>{children}</>;
	};
}

/** Props accepted by {@link Fold}. */
interface FoldProps {
	/** The part this row holds, which places it in the header's grid. */
	name: string;
	/** The row's `data-slot`. @default "page-header-fold" */
	slot?: string;
	/** Places or hides the row in the layout around it. */
	mix?: TagProps<"div">["mix"];
	children?: RemixNode;
}

/**
 * A row the sticky header folds away once stuck, by collapsing a one-row grid to zero height,
 * which animates without measuring the row. A static header draws the row as is.
 */
function Fold(handle: Handle<FoldProps>) {
	return () => {
		let { name, slot = "page-header-fold", mix, children } = handle.props;
		let sticky =
			(handle.context.get(PageHeader) as PageHeader.Context | undefined)?.sticky ?? DEFAULT_STICKY;
		if (!sticky) {
			return (
				<div data-slot={slot} data-page-header-part={name} mix={mix}>
					{children}
				</div>
			);
		}
		return (
			<div
				data-slot={slot}
				data-page-header-part={name}
				mix={mergeMix(
					[
						raw({
							display: "grid",
							gridTemplateRows: "1fr",
							transition: `grid-template-rows ${EASE}, opacity ${EASE}`,
						}),
						when(
							"@media (prefers-reduced-motion: no-preference)",
							when(STUCK, raw({ gridTemplateRows: "0fr", opacity: "0", visibility: "hidden" })),
						),
						when("@media (prefers-reduced-motion: reduce)", raw({ transition: "none" })),
					],
					mix,
				)}
			>
				<div mix={[raw({ minBlockSize: "0", overflow: "clip", overflowClipMargin: "4px" })]}>
					{children}
				</div>
			</div>
		);
	};
}

/**
 * The indices of the tabs a narrow header moves into "More": all but the first `narrow`,
 * where the current tab takes the last place in the row when it would have folded, so the
 * view shown is always named in the row. Empty when "More" would stand in for a single tab.
 */
function foldedTabs(current: boolean[], narrow: number): Set<number> {
	let keep = Math.max(1, narrow);
	if (current.length <= keep + 1) return new Set();
	let currentIndex = current.indexOf(true);
	let shown = current.map((_, index) => index).slice(0, keep);
	if (currentIndex >= keep) shown[keep - 1] = currentIndex;
	return new Set(current.map((_, index) => index).filter((index) => !shown.includes(index)));
}

/**
 * Whether a rendered node is an element of the given component.
 *
 * @param node Any child the caller wrote.
 * @param type The component to match.
 * @returns `true` when `node` is an element whose type is `type`.
 */
function isElementOf(node: unknown, type: unknown): node is { props: Record<string, unknown> } {
	return (
		typeof node === "object" &&
		node !== null &&
		"$rmx" in node &&
		"type" in node &&
		node.type === type
	);
}

/**
 * The caller's children as one flat list, through arrays and fragments, so a tab written inside
 * `<>…</>` or a mapped list is found and laid out like a direct child.
 *
 * @param node The tabs' `children`.
 * @returns Every child in document order.
 */
function flattenParts(node: RemixNode): RemixNode[] {
	if (Array.isArray(node)) return node.flatMap((child: RemixNode) => flattenParts(child));
	if (isElementOf(node, Fragment)) return flattenParts(node.props.children as RemixNode);
	return [node];
}

/**
 * A tab's look, shared by the links and the "More" button: a 40px row of muted text, and for
 * the current tab emphasis with a 2px accent underline.
 */
function tabMix() {
	return [
		raw({
			position: "relative",
			display: "inline-flex",
			alignItems: "center",
			gap: "0.375rem",
			blockSize: "2.5rem",
			whiteSpace: "nowrap",
			textDecoration: "none",
		}),
		text("sm"),
		fg("neutral.muted"),
		hover(fg("neutral.emphasis")),
		focusVisible(outline({ color: "brand.ring", offset: -2 })),
		when('&[aria-current="page"]', [fg("neutral.emphasis"), weight("medium")]),
		when(
			'&[aria-current="page"]::after',
			raw({
				content: '""',
				position: "absolute",
				insetInline: "0",
				insetBlockEnd: "0",
				blockSize: "2px",
				borderRadius: "2px",
				backgroundColor: "var(--ui-brand-bg-solid)",
			}),
		),
	];
}

/** Props accepted by {@link TabCount}. */
interface TabCountProps {
	count: number;
	mix?: TagProps<"span">["mix"];
}

/** A tab's count as a 12px pill, such as open issues, read before the tab is opened. */
function TabCount(handle: Handle<TabCountProps>) {
	return () => (
		<span
			data-slot="page-header-tab-count"
			mix={mergeMix(
				[
					raw({
						minInlineSize: "1.25rem",
						paddingInline: "0.375rem",
						borderRadius: "999px",
						fontSize: "0.75rem",
						lineHeight: "1.25rem",
						textAlign: "center",
						boxSizing: "border-box",
					}),
					tabularNums(),
					weight("medium"),
					bg("neutral.bg-tint-hover"),
					fg("neutral.emphasis"),
				],
				handle.props.mix,
			)}
		>
			{handle.props.count}
		</span>
	);
}
