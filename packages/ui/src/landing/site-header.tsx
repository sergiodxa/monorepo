/**
 * The landing site's top bar as composable parts: brand, primary navigation with full-width
 * mega panels, colour-keyed section tabs, actions, and a full-screen phone sheet. Panels open
 * through the Popover API and the sheet through a modal `<dialog>`, so both work without script.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { ChevronDownIcon, MenuIcon, XIcon } from "@sdxc/icons";
import { keyframes } from "@sdxc/u/animation";
import { combine, raw, mergeMix } from "@sdxc/u/general";
import { container } from "@sdxc/u/layout";
import { at, dark, motionSafe, startingStyle, supports } from "@sdxc/u/responsive";
import { hover, when } from "@sdxc/u/state";

import type { LinkPrefetch } from "../utils/link-prefetch.js";

import { LinkButton } from "../components/link-button.js";
import { hitArea } from "../styles/hit-area.js";
import { eyebrow, landingContainer } from "../styles/landing.js";
import { mirrorInRtl } from "../styles/mirror-in-rtl.js";
import { prefetchAttribute } from "../utils/link-prefetch.js";
import { warnIfNoAccessibleLabel } from "../utils/warn-if-no-accessible-name.js";

/** Container the bar's breakpoints read; the header spans the viewport, so it tracks it. */
const CONTAINER = "ui-site-header";

/** Chrome {@link SiteHeader} applies when `variant` is omitted. */
const DEFAULT_VARIANT: SiteHeader.Variant = "bar";

/** Breakpoint {@link SiteHeader} switches to the inline navigation at when `collapseAt` is omitted. */
const DEFAULT_COLLAPSE_AT: SiteHeader.CollapseAt = "xl";

/** Accessible name of the navigation landmarks and the sheet when `navLabel` is omitted. */
const DEFAULT_NAV_LABEL = "Main";

/** What a part reads when it renders outside a {@link SiteHeader}, as in a test or a story. */
const DEFAULT_CONTEXT: SiteHeader.Context = {
	variant: DEFAULT_VARIANT,
	collapseAt: DEFAULT_COLLAPSE_AT,
	navLabel: DEFAULT_NAV_LABEL,
	prefetch: "none",
	base: "site-header",
	anchor: "--site-header-bar",
	groups: { next: 0 },
};

/** Block size of the bar; mega panels and their backdrop start right under it. */
const BAR_HEIGHT = "4rem";

/** Block size of the floating bar, which sits {@link FLOAT_GAP} below the viewport top. */
const FLOAT_HEIGHT = "3.5rem";

/** Side of the square the menu and close buttons fill on hover, small enough for a floating bar's padding. */
const MENU_BUTTON_SIZE = "2rem";

/** Side of the area that presses the menu and close buttons, on any pointer. */
const MENU_TARGET_SIZE = "2.75rem";

/** Side of the icons in the menu and close buttons and of the sheet rows' chevrons. */
const MENU_ICON_SIZE = "1.25rem";

/** Space the floating bar keeps from the viewport's top and side edges. */
const FLOAT_GAP = "0.5rem";

/** Scroll distance over which the bar goes from transparent to filled. */
const FILL_RANGE = "4rem";

/** The scrolled fill: the page color at 84%, so bands read through the blur. */
const FILL = "color-mix(in oklch, var(--ui-bg) 84%, transparent)";

/** Shadow under a floating bar once it fills, and under an open mega panel. */
const FLOAT_SHADOW = "var(--ui-shadow-float, 0 25px 50px -12px rgb(0 0 0 / 0.15))";

/** Keyframes the scroll timeline drives on a full-width bar. */
const BAR_FILL_KEYFRAMES = "ui-site-header-bar-fill";

/** Keyframes the scroll timeline drives on a floating bar. */
const FLOAT_FILL_KEYFRAMES = "ui-site-header-float-fill";

/** Keyframes for the phone sheet's entry. */
const SHEET_ENTER_KEYFRAMES = "ui-site-header-sheet-enter";

/**
 * Inline padding of a mega panel's content, which its footer row cancels and restores so
 * the footer's hairline spans the same measure as the columns.
 */
const PANEL_GUTTER = "--ui-site-header-panel-gutter";

/**
 * Parts are selected by a marker the header owns, so a caller's own `data-slot` leaves the
 * layout intact.
 */
const BRAND = "[data-site-header-part='brand']";

/** Selects the navigation, centered on a wide bar and the sheet's scrolling row. */
const NAV = "[data-site-header-part='nav']";

/** Selects the actions, at the bar's inline end. */
const ACTIONS = "[data-site-header-part='actions']";

/** Selects the menu button the header draws after the caller's parts. */
const MENU = "[data-site-header-part='menu']";

/** Selects the section tabs, which take the bar's second row. */
const TABS = "[data-site-header-part='tabs']";

/** Selects a tab's key, which a tab sets above its label on the row and as a chip in the grid. */
const TAB_KEY = "[data-site-header-part='tab-key']";

/** A tab's colour: the one its `color` sets, or the brand's. */
const TAB_COLOR = "var(--ui-site-header-tab-color, var(--ui-brand-bg-solid))";

/** The text colour on a filled tab. */
const TAB_ON_COLOR = "var(--ui-site-header-tab-on-color, var(--ui-brand-fg-on-solid))";

/** The hairline between tabs and around the phone grid's tiles. */
const TAB_RULE = "var(--ui-site-header-tab-rule-color, var(--ui-landing-hairline))";

/** Selects a mega panel column, which the panel counts to size its tracks. */
const COLUMN = "[data-site-header-part='column']";

/** Selects a mega panel's closing row. */
const PANEL_FOOTER = "[data-site-header-part='panel-footer']";

/** Selects a panel link's glyph well. */
const LINK_ICON = "[data-site-header-part='column-link-icon']";

/** Selects a panel link's second line. */
const LINK_DESCRIPTION = "[data-site-header-part='column-link-description']";

/**
 * Prop types for {@link SiteHeader} and its compound parts.
 */
export namespace SiteHeader {
	/**
	 * `bar` spans the viewport and gains its fill and hairline once the page scrolls;
	 * `floating` is a rounded bar held off the edges that gains a fill and a shadow.
	 */
	export type Variant = "bar" | "floating";

	/**
	 * Container width from which the inline navigation replaces the menu button:
	 * `lg` (48rem) for three or four short links, `xl` (64rem) for groups.
	 */
	export type CollapseAt = "lg" | "xl";

	/**
	 * Where a part is drawing: the bar, the sheet's top row beside the close button, or the
	 * sheet's body. The header renders its parts once per surface.
	 */
	export type Surface = "bar" | "sheet-top" | "sheet" | "tabs";

	/**
	 * Where a tab part is drawing: the wide row, the phone disclosure's summary, the search
	 * above its grid, or the grid itself. {@link SiteHeader.Tabs} renders its parts once per place.
	 */
	export type TabsSurface = "row" | "summary" | "search" | "grid";

	/**
	 * The custom properties the section tabs read, set on the header or on
	 * {@link SiteHeader.Tabs} through `mix` or `style`; each falls back to the default look.
	 */
	export interface TabsCustomProperties {
		/** Every tab's colour where a tab sets no `color`; the brand's solid by default. */
		"--ui-site-header-tab-color"?: string;
		/** The text colour on a filled tab; the brand's on-solid ink by default. */
		"--ui-site-header-tab-on-color"?: string;
		/** A resting tab's text colour. */
		"--ui-site-header-tab-fg"?: string;
		/** The height of the colour bar under a resting tab; 4px by default. */
		"--ui-site-header-tab-bar-size"?: string;
		/** The hairline between tabs and around the phone grid's tiles. */
		"--ui-site-header-tab-rule-color"?: string;
		/** A tab label's typeface. */
		"--ui-site-header-tab-font-family"?: string;
		/** A tab label's size. */
		"--ui-site-header-tab-font-size"?: string;
		/** A tab label's weight. */
		"--ui-site-header-tab-font-weight"?: string;
		/** A tab key's typeface, a monospace by default. */
		"--ui-site-header-tab-key-font-family"?: string;
		/** A resting tile's surface in the phone grid. */
		"--ui-site-header-tab-tile-bg"?: string;
		/** The narrowest a tile in the phone grid gets before the grid drops a column. */
		"--ui-site-header-tab-tile-min-width"?: string;
		/** The phone disclosure's summary border colour. */
		"--ui-site-header-tabs-summary-border-color"?: string;
		/** The phone disclosure's summary corner radius. */
		"--ui-site-header-tabs-summary-radius"?: string;
	}

	/**
	 * Props accepted by {@link SiteHeader}. Its children are the header's parts. An `id` also
	 * seeds the ids of the sheet, the panels and the bar's anchor, so the same page renders
	 * the same markup on every request.
	 */
	export interface Props extends TagProps<"header"> {
		/** Chrome. Defaults to {@link DEFAULT_VARIANT}. */
		variant?: Variant;
		/** Where the inline navigation appears. Defaults to {@link DEFAULT_COLLAPSE_AT}. */
		collapseAt?: CollapseAt;
		/** Accessible name of the navigation landmarks and the sheet. Defaults to "Main". */
		navLabel?: string;
		/** Accessible name of the menu button. Defaults to "Open menu". */
		menuLabel?: string;
		/** Accessible name of the sheet's close button. Defaults to "Close menu". */
		closeLabel?: string;
		/**
		 * When every link and action the header's parts draw starts loading its page. Defaults
		 * to `"none"`; `"intent"` warms a destination as the visitor hovers or focuses it.
		 */
		prefetch?: LinkPrefetch;
	}

	/** Values the header resolves once for every part. */
	export interface Context {
		variant: Variant;
		collapseAt: CollapseAt;
		navLabel: string;
		prefetch: LinkPrefetch;
		/** Seed of the sheet's and panels' ids. */
		base: string;
		/** Anchor name the bar publishes for the panels' positions. */
		anchor: string;
		/** Counter the bar's groups number their panels from, reset on every render. */
		groups: { next: number };
	}

	/** Values a {@link SiteHeader.Group} shares with its trigger and panel. */
	export interface GroupContext {
		panelId: string;
	}

	/** Every native `<div>` attribute; holds the home link with the logo. */
	export interface BrandProps extends TagProps<"div"> {}

	/** Every native `<nav>` attribute; `aria-label` defaults to the header's `navLabel`. */
	export interface NavProps extends TagProps<"nav"> {}

	/** Every native `<a>` attribute; `aria-current="page"` marks the page being read. */
	export type LinkProps = TagProps<"a"> & {
		/** Overrides the header's `prefetch` for this link. */
		prefetch?: LinkPrefetch;
	};

	/** Every native `<li>` attribute; holds a {@link SiteHeader.GroupTrigger} then a {@link SiteHeader.Panel}. */
	export interface GroupProps extends TagProps<"li"> {}

	/** Every native `<button>` attribute; holds the group's label. */
	export interface GroupTriggerProps extends TagProps<"button"> {}

	/** Every native `<div>` attribute; holds the group's columns and its footer. */
	export interface PanelProps extends TagProps<"div"> {}

	/** Every native `<div>` attribute; holds a title and a list of links. */
	export interface ColumnProps extends TagProps<"div"> {}

	/** Every native `<p>` attribute; holds the column's label. */
	export interface ColumnTitleProps extends TagProps<"p"> {}

	/** Every native `<ul>` attribute; holds {@link SiteHeader.ColumnLink} items. */
	export interface ColumnListProps extends TagProps<"ul"> {}

	/** Every native `<a>` attribute; `aria-current="page"` marks the page being read. */
	export type ColumnLinkProps = LinkProps;

	/** Every native `<span>` attribute; holds a decorative 1.25rem glyph. */
	export interface ColumnLinkIconProps extends TagProps<"span"> {}

	/** Every native `<span>` attribute; holds one line under the link's label. */
	export interface ColumnLinkDescriptionProps extends TagProps<"span"> {}

	/** Every native `<a>` attribute; the panel's closing link, such as "Browse all". */
	export type PanelFooterProps = LinkProps;

	/** Every native `<div>` attribute; holds tools and actions. */
	export interface ActionsProps extends TagProps<"div"> {}

	/** Every native `<div>` attribute; holds bar-only controls such as search or a theme toggle. */
	export interface ToolsProps extends TagProps<"div"> {}

	/** Every native `<a>` attribute plus the action's weight. */
	export type ActionProps = LinkProps & {
		/**
		 * `primary` is the brand call to action shown at every width; `secondary` is a quiet
		 * action, such as "Log in", shown in the bar once it is wide. Defaults to `secondary`.
		 */
		variant?: "primary" | "secondary";
	};

	/** Every native `<div>` attribute; holds what the phone sheet ends with. */
	export interface SheetProps extends TagProps<"div"> {}

	/**
	 * Every native `<nav>` attribute; `aria-label` names the sections, such as "Collections".
	 * Holds a {@link SiteHeader.TabsSummary}, an optional {@link SiteHeader.TabsSearch} and
	 * the {@link SiteHeader.Tab}s.
	 */
	export interface TabsProps extends TagProps<"nav"> {}

	/** Every native `<summary>` attribute; holds the phone disclosure's label. */
	export interface TabsSummaryProps extends TagProps<"summary"> {}

	/** Every native `<div>` attribute; holds a search form the phone disclosure opens onto. */
	export interface TabsSearchProps extends TagProps<"div"> {}

	/** Every native `<a>` attribute plus the tab's colour; `aria-current="page"` fills it. */
	export type TabProps = LinkProps & {
		/** Any CSS colour the tab is keyed by; `--ui-site-header-tab-color` by default. */
		color?: string;
	};

	/** Every native `<span>` attribute; holds the tab's key, such as a letter or a number. */
	export interface TabKeyProps extends TagProps<"span"> {}
}

/**
 * Renders a sticky header whose bar fills as the page scrolls under it, laying out the parts
 * it is given: a {@link SiteHeader.Brand} at the start, a {@link SiteHeader.Nav} centered from
 * `collapseAt`, and {@link SiteHeader.Actions} at the end, followed by the menu button. Below
 * `collapseAt` the same parts draw again in a full-screen sheet of rows at least 44px tall,
 * so the links are written once for both surfaces. Its children are parts only, since the
 * header renders them once per surface.
 *
 * @param handle Runtime handle carrying the host `<header>`'s props.
 * @returns The render function producing the header's markup.
 * @example
 * <SiteHeader>
 * 	<SiteHeader.Brand><a href="/" aria-label="Keel home"><KeelLogo /></a></SiteHeader.Brand>
 * 	<SiteHeader.Nav><SiteHeader.Link href="/pricing">Pricing</SiteHeader.Link></SiteHeader.Nav>
 * 	<SiteHeader.Actions><SiteHeader.Action href="/signup" variant="primary">Start free</SiteHeader.Action></SiteHeader.Actions>
 * </SiteHeader>
 */
export function SiteHeader(handle: Handle<SiteHeader.Props, SiteHeader.Context>) {
	return () => {
		let { children, closeLabel, collapseAt, menuLabel, mix, navLabel, prefetch, variant, ...rest } =
			handle.props;
		let resolvedVariant = variant ?? DEFAULT_VARIANT;
		let breakpoint = collapseAt ?? DEFAULT_COLLAPSE_AT;
		let isFloating = resolvedVariant === "floating";
		let label = navLabel ?? DEFAULT_NAV_LABEL;
		let base = rest.id ?? handle.id;
		let sheetId = `${base}-sheet`;
		let anchor = `--${base}-bar`;

		handle.context.set({
			variant: resolvedVariant,
			collapseAt: breakpoint,
			navLabel: label,
			prefetch: prefetch ?? "none",
			base,
			anchor,
			groups: { next: 0 },
		});

		return (
			<header
				{...rest}
				data-slot="site-header"
				data-variant={resolvedVariant}
				mix={mergeMix(
					[
						container(CONTAINER),
						raw({
							position: "sticky",
							insetBlockStart: "0",
							zIndex: "30",
							inlineSize: "100%",
							paddingInline: isFloating ? FLOAT_GAP : "0",
							paddingBlockStart: isFloating ? FLOAT_GAP : "0",
						}),
					],
					mix,
				)}
			>
				<div
					data-slot="site-header-bar"
					style={{ anchorName: anchor }}
					mix={[isFloating ? floatingBar() : fullBar()]}
				>
					<div data-slot="site-header-row" mix={[row(isFloating, breakpoint)]}>
						<SiteHeaderSurface surface="bar">{children}</SiteHeaderSurface>
						<button
							type="button"
							commandfor={sheetId}
							command="show-modal"
							aria-label={menuLabel ?? "Open menu"}
							aria-haspopup="dialog"
							data-slot="site-header-menu-button"
							data-site-header-part="menu"
							mix={[menuButton(), hideFrom(breakpoint, "inline-grid"), hideBesideTabsOnly()]}
						>
							<MenuIcon aria-hidden="true" />
						</button>
					</div>
					<SiteHeaderSurface surface="tabs">{children}</SiteHeaderSurface>
				</div>

				<dialog
					id={sheetId}
					closedby="any"
					aria-label={label}
					data-slot="site-header-sheet"
					mix={[sheetSurface()]}
				>
					<div data-slot="site-header-sheet-top" mix={[sheetTop()]}>
						<SiteHeaderSurface surface="sheet-top">{children}</SiteHeaderSurface>
						<button
							type="button"
							commandfor={sheetId}
							command="close"
							aria-label={closeLabel ?? "Close menu"}
							mix={[menuButton(), raw({ display: "inline-grid", marginInlineStart: "auto" })]}
						>
							<XIcon aria-hidden="true" />
						</button>
					</div>
					<SiteHeaderSurface surface="sheet">{children}</SiteHeaderSurface>
				</dialog>
			</header>
		);
	};
}

/**
 * The home link with the logo, at the bar's start and again beside the sheet's close button.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the brand cell.
 * @example
 * <SiteHeader.Brand>
 * 	<a href="/" aria-label="Keel home"><KeelLogo /></a>
 * </SiteHeader.Brand>
 */
SiteHeader.Brand = function SiteHeaderBrand(handle: Handle<SiteHeader.BrandProps>) {
	return () => {
		let surface = readSurface(handle);
		if (surface === "sheet" || surface === "tabs") return null;
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="site-header-brand"
				{...rest}
				data-site-header-part="brand"
				mix={mergeMix([brandSlot()], mix)}
			/>
		);
	};
};

/**
 * The primary navigation: an inline row of {@link SiteHeader.Link} and {@link SiteHeader.Group}
 * entries centered on the bar from `collapseAt`, and the scrolling list of the phone sheet.
 *
 * @param handle Runtime handle carrying the host `<nav>`'s props.
 * @returns The render function producing the navigation landmark.
 * @example
 * <SiteHeader.Nav aria-label="Site">
 * 	<SiteHeader.Link href="/docs" aria-current="page">Docs</SiteHeader.Link>
 * </SiteHeader.Nav>
 */
SiteHeader.Nav = function SiteHeaderNav(handle: Handle<SiteHeader.NavProps>) {
	return () => {
		let surface = readSurface(handle);
		if (surface === "sheet-top" || surface === "tabs") return null;
		let context = readContext(handle);
		let { children, mix, ...rest } = handle.props;

		if (surface === "sheet") {
			return (
				<nav
					aria-label={context.navLabel}
					data-slot="site-header-sheet-nav"
					{...rest}
					data-site-header-part="nav"
					mix={mergeMix([sheetBody()], mix)}
				>
					<ul mix={[raw({ listStyle: "none", margin: "0", padding: "0" })]}>{children}</ul>
				</nav>
			);
		}

		return (
			<nav
				aria-label={context.navLabel}
				data-slot="site-header-nav"
				{...rest}
				data-site-header-part="nav"
				mix={mergeMix([showFrom(context.collapseAt, "flex")], mix)}
			>
				<ul mix={[navList()]}>{children}</ul>
			</nav>
		);
	};
};

/**
 * A top-level destination: a quiet link on the bar and a full 3.25rem row in the sheet.
 *
 * @param handle Runtime handle carrying the host `<a>`'s props.
 * @returns The render function producing the list item and its link.
 * @example <SiteHeader.Link href="/pricing">Pricing</SiteHeader.Link>
 */
SiteHeader.Link = function SiteHeaderLink(handle: Handle<SiteHeader.LinkProps>) {
	return () => {
		let surface = readSurface(handle);
		let { mix, prefetch, ...rest } = handle.props;
		let linkPrefetch = prefetchAttribute(prefetch ?? readContext(handle).prefetch);

		if (surface === "sheet") {
			return (
				<li mix={[raw({ borderBlockEnd: "1px solid var(--ui-landing-hairline)" })]}>
					<a
						data-slot="site-header-link"
						data-rmx-prefetch={linkPrefetch}
						{...rest}
						mix={mergeMix([sheetRow()], mix)}
					/>
				</li>
			);
		}

		return (
			<li>
				<a
					data-slot="site-header-link"
					data-rmx-prefetch={linkPrefetch}
					{...rest}
					mix={mergeMix([navTrigger()], mix)}
				/>
			</li>
		);
	};
};

/**
 * A top-level entry that opens a mega panel on the bar and a disclosure in the sheet. Write
 * its {@link SiteHeader.GroupTrigger} first and its {@link SiteHeader.Panel} right after, so
 * the trigger's chevron turns while the panel is open.
 *
 * @param handle Runtime handle carrying the host `<li>`'s props.
 * @returns The render function producing the group's list item.
 * @example
 * <SiteHeader.Group>
 * 	<SiteHeader.GroupTrigger>Product</SiteHeader.GroupTrigger>
 * 	<SiteHeader.Panel>…</SiteHeader.Panel>
 * </SiteHeader.Group>
 */
SiteHeader.Group = function SiteHeaderGroup(
	handle: Handle<SiteHeader.GroupProps, SiteHeader.GroupContext>,
) {
	return () => {
		let surface = readSurface(handle);
		let { children, mix, ...rest } = handle.props;

		if (surface === "sheet") {
			handle.context.set({ panelId: "" });
			return (
				<li
					{...rest}
					mix={mergeMix([raw({ borderBlockEnd: "1px solid var(--ui-landing-hairline)" })], mix)}
				>
					<details data-slot="site-header-sheet-group" mix={[sheetGroup()]}>
						{children}
					</details>
				</li>
			);
		}

		let context = readContext(handle);
		let index = context.groups.next;
		context.groups.next += 1;
		handle.context.set({ panelId: `${context.base}-panel-${index}` });

		return (
			<li data-slot="site-header-group" {...rest} mix={mix}>
				{children}
			</li>
		);
	};
};

/**
 * The group's label with a chevron: a button toggling the panel on the bar, and the
 * disclosure's summary row in the sheet.
 *
 * @param handle Runtime handle carrying the host `<button>`'s props.
 * @returns The render function producing the trigger.
 * @example <SiteHeader.GroupTrigger>Product</SiteHeader.GroupTrigger>
 */
SiteHeader.GroupTrigger = function SiteHeaderGroupTrigger(
	handle: Handle<SiteHeader.GroupTriggerProps>,
) {
	return () => {
		let { children, mix, ...rest } = handle.props;

		if (readSurface(handle) === "sheet") {
			return (
				<summary
					data-slot="site-header-group-trigger"
					{...(rest as TagProps<"summary">)}
					mix={mergeMix([sheetRow(), sheetSummary()], mix as TagProps<"summary">["mix"])}
				>
					{children}
					<ChevronDownIcon aria-hidden="true" />
				</summary>
			);
		}

		return (
			<button
				type="button"
				commandfor={readGroup(handle).panelId}
				command="toggle-popover"
				data-slot="site-header-group-trigger"
				{...rest}
				mix={mergeMix([navTrigger(), groupTrigger()], mix)}
			>
				{children}
				<ChevronDownIcon aria-hidden="true" />
			</button>
		);
	};
};

/**
 * The group's mega panel: fixed under the bar at its full width, with one equal track per
 * {@link SiteHeader.Column} up to four, and a {@link SiteHeader.PanelFooter} ruled off below
 * them. In the sheet it is the open disclosure's body.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the panel.
 * @example
 * <SiteHeader.Panel>
 * 	<SiteHeader.Column>…</SiteHeader.Column>
 * 	<SiteHeader.PanelFooter href="/features">Browse all features</SiteHeader.PanelFooter>
 * </SiteHeader.Panel>
 */
SiteHeader.Panel = function SiteHeaderPanel(handle: Handle<SiteHeader.PanelProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;

		if (readSurface(handle) === "sheet") {
			return (
				<div
					data-slot="site-header-sheet-panel"
					{...rest}
					mix={mergeMix([raw({ display: "grid", gap: "1.25rem", paddingBlockEnd: "1rem" })], mix)}
				>
					{children}
				</div>
			);
		}

		let context = readContext(handle);
		let floating = context.variant === "floating";

		return (
			<div
				id={readGroup(handle).panelId}
				popover="auto"
				data-slot="site-header-panel"
				{...rest}
				style={{ positionAnchor: context.anchor }}
				mix={mergeMix([panelSurface(floating)], mix)}
			>
				<div data-slot="site-header-panel-grid" mix={[panelGrid(floating)]}>
					{children}
				</div>
			</div>
		);
	};
};

/**
 * A titled column of links inside a panel, or a group of rows in the sheet's disclosure.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the column.
 * @example
 * <SiteHeader.Column>
 * 	<SiteHeader.ColumnTitle>Monitor</SiteHeader.ColumnTitle>
 * 	<SiteHeader.ColumnList>…</SiteHeader.ColumnList>
 * </SiteHeader.Column>
 */
SiteHeader.Column = function SiteHeaderColumn(handle: Handle<SiteHeader.ColumnProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="site-header-column"
				{...rest}
				data-site-header-part="column"
				mix={mergeMix([raw({ minInlineSize: "0" })], mix)}
			/>
		);
	};
};

/**
 * The column's label, set as a mono eyebrow.
 *
 * @param handle Runtime handle carrying the host `<p>`'s props.
 * @returns The render function producing the title.
 * @example <SiteHeader.ColumnTitle>Monitor</SiteHeader.ColumnTitle>
 */
SiteHeader.ColumnTitle = function SiteHeaderColumnTitle(
	handle: Handle<SiteHeader.ColumnTitleProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		let spacing =
			readSurface(handle) === "sheet"
				? raw({ marginBlock: "0.25rem" })
				: raw({ marginBlockEnd: "0.75rem" });
		return (
			<p
				data-variant="mono"
				data-slot="site-header-column-title"
				{...rest}
				mix={mergeMix([eyebrow(), spacing], mix)}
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
 * <SiteHeader.ColumnList>
 * 	<SiteHeader.ColumnLink href="/uptime">Uptime</SiteHeader.ColumnLink>
 * </SiteHeader.ColumnList>
 */
SiteHeader.ColumnList = function SiteHeaderColumnList(handle: Handle<SiteHeader.ColumnListProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<ul
				data-slot="site-header-column-list"
				{...rest}
				mix={mergeMix([raw({ listStyle: "none", margin: "0", padding: "0" })], mix)}
			/>
		);
	};
};

/**
 * One destination in a column: a 44px panel row with an optional
 * {@link SiteHeader.ColumnLinkIcon} written first and a
 * {@link SiteHeader.ColumnLinkDescription} under the label; the sheet shows the label alone.
 *
 * @param handle Runtime handle carrying the host `<a>`'s props.
 * @returns The render function producing the list item and its link.
 * @example
 * <SiteHeader.ColumnLink href="/uptime">
 * 	<SiteHeader.ColumnLinkIcon><ActivityIcon /></SiteHeader.ColumnLinkIcon>
 * 	Uptime
 * 	<SiteHeader.ColumnLinkDescription>Probes from 12 regions</SiteHeader.ColumnLinkDescription>
 * </SiteHeader.ColumnLink>
 */
SiteHeader.ColumnLink = function SiteHeaderColumnLink(handle: Handle<SiteHeader.ColumnLinkProps>) {
	return () => {
		let { mix, prefetch, ...rest } = handle.props;
		let linkPrefetch = prefetchAttribute(prefetch ?? readContext(handle).prefetch);
		let sheet = readSurface(handle) === "sheet";

		return (
			<li>
				<a
					data-slot="site-header-column-link"
					data-rmx-prefetch={linkPrefetch}
					{...rest}
					mix={mergeMix([sheet ? sheetSubRow() : panelLink()], mix)}
				/>
			</li>
		);
	};
};

/**
 * A decorative glyph well beside a panel link's label; the sheet leaves it out.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the well.
 * @example <SiteHeader.ColumnLinkIcon><ActivityIcon /></SiteHeader.ColumnLinkIcon>
 */
SiteHeader.ColumnLinkIcon = function SiteHeaderColumnLinkIcon(
	handle: Handle<SiteHeader.ColumnLinkIconProps>,
) {
	return () => {
		if (readSurface(handle) === "sheet") return null;
		let { mix, ...rest } = handle.props;
		return (
			<span
				aria-hidden="true"
				data-slot="site-header-column-link-icon"
				{...rest}
				data-site-header-part="column-link-icon"
				mix={mergeMix([panelIcon()], mix)}
			/>
		);
	};
};

/**
 * One muted line under a panel link's label; the sheet leaves it out.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the line.
 * @example <SiteHeader.ColumnLinkDescription>Probes from 12 regions</SiteHeader.ColumnLinkDescription>
 */
SiteHeader.ColumnLinkDescription = function SiteHeaderColumnLinkDescription(
	handle: Handle<SiteHeader.ColumnLinkDescriptionProps>,
) {
	return () => {
		if (readSurface(handle) === "sheet") return null;
		let { mix, ...rest } = handle.props;
		return (
			<span
				data-slot="site-header-column-link-description"
				{...rest}
				data-site-header-part="column-link-description"
				mix={mergeMix(
					[
						raw({
							fontSize: "0.8125rem",
							lineHeight: "1.25rem",
							fontWeight: "400",
							color: "var(--ui-neutral-fg-muted)",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The panel's closing link under a hairline, such as "Browse all integrations", with a
 * trailing arrow; in the sheet it is the disclosure's last, bold row.
 *
 * @param handle Runtime handle carrying the host `<a>`'s props.
 * @returns The render function producing the closing row.
 * @example <SiteHeader.PanelFooter href="/features">Browse all features</SiteHeader.PanelFooter>
 */
SiteHeader.PanelFooter = function SiteHeaderPanelFooter(
	handle: Handle<SiteHeader.PanelFooterProps>,
) {
	return () => {
		let { children, mix, prefetch, ...rest } = handle.props;
		let linkPrefetch = prefetchAttribute(prefetch ?? readContext(handle).prefetch);

		if (readSurface(handle) === "sheet") {
			return (
				<a
					data-slot="site-header-panel-footer"
					data-rmx-prefetch={linkPrefetch}
					{...rest}
					mix={mergeMix([sheetSubRow(), raw({ fontWeight: "600" })], mix)}
				>
					{children}{" "}
					<span aria-hidden="true" mix={[mirrorInRtl()]}>
						→
					</span>
				</a>
			);
		}

		return (
			<div data-site-header-part="panel-footer" mix={[panelFooter()]}>
				<a
					data-slot="site-header-panel-footer"
					data-rmx-prefetch={linkPrefetch}
					{...rest}
					mix={mergeMix([panelFooterLink()], mix)}
				>
					{children}
					<span aria-hidden="true" mix={[mirrorInRtl()]}>
						→
					</span>
				</a>
			</div>
		);
	};
};

/**
 * The bar's trailing cell holding {@link SiteHeader.Tools} and {@link SiteHeader.Action}
 * parts, end-aligned before the menu button; in the sheet, the actions stack full width at
 * its foot, and a foot with no action to show leaves no row.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the actions cell.
 * @example
 * <SiteHeader.Actions>
 * 	<SiteHeader.Action href="/login">Log in</SiteHeader.Action>
 * 	<SiteHeader.Action href="/signup" variant="primary">Start free</SiteHeader.Action>
 * </SiteHeader.Actions>
 */
SiteHeader.Actions = function SiteHeaderActions(handle: Handle<SiteHeader.ActionsProps>) {
	return () => {
		let surface = readSurface(handle);
		if (surface === "sheet-top" || surface === "tabs") return null;
		let { mix, ...rest } = handle.props;

		if (surface === "sheet") {
			return (
				<div
					data-slot="site-header-sheet-actions"
					{...rest}
					data-site-header-part="actions"
					mix={mergeMix([sheetActions(), when("&:not(:has(> *))", raw({ display: "none" }))], mix)}
				/>
			);
		}

		return (
			<div
				data-slot="site-header-actions"
				{...rest}
				data-site-header-part="actions"
				mix={mergeMix([endSlot()], mix)}
			/>
		);
	};
};

/**
 * Controls the bar shows before its actions, such as search, a theme toggle or a repository
 * link. They render on the bar alone, so a control that owns a dialog or an id draws once.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the tools.
 * @example <SiteHeader.Tools><SearchTrigger /></SiteHeader.Tools>
 */
SiteHeader.Tools = function SiteHeaderTools(handle: Handle<SiteHeader.ToolsProps>) {
	return () => {
		if (readSurface(handle) !== "bar") return null;
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="site-header-tools"
				{...rest}
				mix={mergeMix(
					[raw({ display: "flex", alignItems: "center", gap: "0.5rem", minInlineSize: "0" })],
					mix,
				)}
			/>
		);
	};
};

/**
 * An account action the header sizes per surface: on the bar a `primary` action is the brand
 * button at every width and a `secondary` one a ghost button from `collapseAt`; in the sheet
 * both are large and full width.
 *
 * @param handle Runtime handle carrying the host `<a>`'s props.
 * @returns The render function producing the action.
 * @example <SiteHeader.Action href="/signup" variant="primary">Start free</SiteHeader.Action>
 */
SiteHeader.Action = function SiteHeaderAction(handle: Handle<SiteHeader.ActionProps>) {
	return () => {
		let surface = readSurface(handle);
		let context = readContext(handle);
		let { mix, prefetch, variant, ...rest } = handle.props;
		let primary = variant === "primary";
		let resolvedPrefetch = prefetch ?? context.prefetch;

		if (surface === "sheet") {
			return (
				<LinkButton
					data-slot="site-header-action"
					{...rest}
					prefetch={resolvedPrefetch}
					variant={primary ? "solid" : "surface"}
					color={primary ? "brand" : "neutral"}
					size="lg"
					mix={[raw({ inlineSize: "100%", justifyContent: "center" }), mix]}
				/>
			);
		}

		if (primary) {
			return (
				<LinkButton
					data-slot="site-header-action"
					{...rest}
					prefetch={resolvedPrefetch}
					color="brand"
					mix={mix}
				/>
			);
		}

		return (
			<span mix={[showFrom(context.collapseAt, "inline-flex")]}>
				<LinkButton
					data-slot="site-header-action"
					{...rest}
					prefetch={resolvedPrefetch}
					variant="ghost"
					color="neutral"
					mix={mix}
				/>
			</span>
		);
	};
};

/**
 * What the phone sheet ends with, under its actions, such as a few secondary links or a
 * client island that closes the sheet when an in-page link is followed. The bar leaves it out.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the sheet's closing content.
 * @example <SiteHeader.Sheet><DialogDismiss /></SiteHeader.Sheet>
 */
SiteHeader.Sheet = function SiteHeaderSheet(handle: Handle<SiteHeader.SheetProps>) {
	return () => {
		if (readSurface(handle) !== "sheet") return null;
		return <div data-slot="site-header-sheet-extra" {...handle.props} />;
	};
};

/**
 * Colour-keyed section tabs on the bar's second row, one equal column per
 * {@link SiteHeader.Tab}, from `collapseAt`. Below it they fold into a native disclosure
 * whose {@link SiteHeader.TabsSummary} opens onto the {@link SiteHeader.TabsSearch} and a grid
 * of the same tabs as tiles. A header with tabs and no {@link SiteHeader.Nav} drops the menu
 * button, since the disclosure is the phone's menu. Dev mode warns without an accessible name.
 *
 * @param handle Runtime handle carrying the host `<nav>`'s props.
 * @returns The render function producing the tabs on the bar, and nothing elsewhere.
 * @example
 * <SiteHeader.Tabs aria-label="Drawers">
 * 	<SiteHeader.TabsSummary>Open the drawers</SiteHeader.TabsSummary>
 * 	<SiteHeader.TabsSearch><SearchForm /></SiteHeader.TabsSearch>
 * 	<SiteHeader.Tab href="/records" color="var(--records)" aria-current="page">
 * 		<SiteHeader.TabKey>A</SiteHeader.TabKey>
 * 		Records
 * 	</SiteHeader.Tab>
 * </SiteHeader.Tabs>
 */
SiteHeader.Tabs = function SiteHeaderTabs(handle: Handle<SiteHeader.TabsProps>) {
	return () => {
		if (readSurface(handle) !== "tabs") return null;
		let context = readContext(handle);
		let { children, mix, ...rest } = handle.props;

		warnIfNoAccessibleLabel(
			handle.props,
			"SiteHeader.Tabs: needs an `aria-label` or `aria-labelledby` naming the sections it links to.",
		);

		return (
			<nav
				data-slot="site-header-tabs"
				{...rest}
				data-site-header-part="tabs"
				mix={mergeMix([tabsContainer(context.variant === "floating")], mix)}
			>
				<ul
					data-slot="site-header-tabs-row"
					mix={[tabsRow(), showFrom(context.collapseAt, "grid")]}
				>
					<SiteHeaderTabsSurface surface="row">{children}</SiteHeaderTabsSurface>
				</ul>
				<details
					data-slot="site-header-tabs-menu"
					mix={[tabsMenu(), hideFrom(context.collapseAt, "block")]}
				>
					<SiteHeaderTabsSurface surface="summary">{children}</SiteHeaderTabsSurface>
					<div data-slot="site-header-tabs-menu-body" mix={[tabsMenuBody()]}>
						<SiteHeaderTabsSurface surface="search">{children}</SiteHeaderTabsSurface>
						<ul data-slot="site-header-tabs-grid" mix={[tabsGrid()]}>
							<SiteHeaderTabsSurface surface="grid">{children}</SiteHeaderTabsSurface>
						</ul>
					</div>
				</details>
			</nav>
		);
	};
};

/**
 * The phone disclosure's label, a full-width 44px row with a chevron that turns while the
 * disclosure is open; the wide row leaves it out.
 *
 * @param handle Runtime handle carrying the host `<summary>`'s props.
 * @returns The render function producing the summary.
 * @example <SiteHeader.TabsSummary>Open the drawers</SiteHeader.TabsSummary>
 */
SiteHeader.TabsSummary = function SiteHeaderTabsSummary(
	handle: Handle<SiteHeader.TabsSummaryProps>,
) {
	return () => {
		if (readTabsSurface(handle) !== "summary") return null;
		let { children, mix, ...rest } = handle.props;
		return (
			<summary data-slot="site-header-tabs-summary" {...rest} mix={mergeMix([tabsSummary()], mix)}>
				<span>{children}</span>
				<ChevronDownIcon aria-hidden="true" />
			</summary>
		);
	};
};

/**
 * A search form the phone disclosure opens onto, above the grid of tabs; the wide row leaves
 * it out, so a header that also searches from the bar puts that form in
 * {@link SiteHeader.Tools} and each form keeps its own ids.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the search's wrapper.
 * @example <SiteHeader.TabsSearch><SearchField … /></SiteHeader.TabsSearch>
 */
SiteHeader.TabsSearch = function SiteHeaderTabsSearch(handle: Handle<SiteHeader.TabsSearchProps>) {
	return () => {
		if (readTabsSurface(handle) !== "search") return null;
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="site-header-tabs-search"
				{...rest}
				mix={mergeMix([raw({ minInlineSize: "0" })], mix)}
			/>
		);
	};
};

/**
 * One section as a tab keyed by its `color`. On the row it sits over a bar of that colour,
 * which rises to fill the tab under the pointer and stays filled while `aria-current` marks
 * it; in the phone grid it is a tile with a chip of the colour, filled when current.
 *
 * @param handle Runtime handle carrying the host `<a>`'s props.
 * @returns The render function producing the list item and its link.
 * @example
 * <SiteHeader.Tab href="/records" color="oklch(0.6 0.2 30)">
 * 	<SiteHeader.TabKey>A</SiteHeader.TabKey>
 * 	Records
 * </SiteHeader.Tab>
 */
SiteHeader.Tab = function SiteHeaderTab(handle: Handle<SiteHeader.TabProps>) {
	return () => {
		let surface = readTabsSurface(handle);
		if (surface !== "row" && surface !== "grid") return null;
		let { color, mix, prefetch, ...rest } = handle.props;
		let linkPrefetch = prefetchAttribute(prefetch ?? readContext(handle).prefetch);
		let keyed = color === undefined ? [] : [raw({ "--ui-site-header-tab-color": color })];

		return (
			<li mix={[raw({ display: "flex", minInlineSize: "0" })]}>
				<a
					data-slot="site-header-tab"
					data-rmx-prefetch={linkPrefetch}
					{...rest}
					mix={mergeMix([...keyed, surface === "row" ? rowTab() : gridTab()], mix)}
				/>
			</li>
		);
	};
};

/**
 * The tab's key, such as a letter or a catalogue range: a small monospace line above the
 * label on the row, and a square chip of the tab's colour before the label in the phone grid.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the key.
 * @example <SiteHeader.TabKey>Drawer A</SiteHeader.TabKey>
 */
SiteHeader.TabKey = function SiteHeaderTabKey(handle: Handle<SiteHeader.TabKeyProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let grid = readTabsSurface(handle) === "grid";
		return (
			<span
				data-slot="site-header-tab-key"
				{...rest}
				data-site-header-part="tab-key"
				mix={mergeMix([grid ? gridTabKey() : rowTabKey()], mix)}
			/>
		);
	};
};

/**
 * Props {@link SiteHeaderSurface} reads: the surface its parts draw on and the parts.
 */
interface SurfaceProps {
	surface: SiteHeader.Surface;
	children?: RemixNode;
}

/**
 * Tells the parts beneath it which surface they draw on, so the header can render the same
 * parts in the bar and the sheet and each part picks its markup there.
 */
function SiteHeaderSurface(handle: Handle<SurfaceProps, { surface: SiteHeader.Surface }>) {
	return () => {
		handle.context.set({ surface: handle.props.surface });
		return handle.props.children;
	};
}

/** Props {@link SiteHeaderTabsSurface} reads: where its tab parts draw, and the parts. */
interface TabsSurfaceProps {
	surface: SiteHeader.TabsSurface;
	children?: RemixNode;
}

/**
 * Tells the tab parts beneath it where they draw, so {@link SiteHeader.Tabs} renders the same
 * parts on the wide row and in the phone disclosure and each part picks its markup there.
 */
function SiteHeaderTabsSurface(
	handle: Handle<TabsSurfaceProps, { surface: SiteHeader.TabsSurface }>,
) {
	return () => {
		handle.context.set({ surface: handle.props.surface });
		return handle.props.children;
	};
}

/** Where a tab part draws, the wide row when it renders outside the tabs. */
function readTabsSurface(handle: Handle<unknown, any>): SiteHeader.TabsSurface {
	let surface = handle.context.get(SiteHeaderTabsSurface) as
		| { surface: SiteHeader.TabsSurface }
		| undefined;
	return surface?.surface ?? "row";
}

/** The surface a part draws on, the bar when it renders outside a header. */
function readSurface(handle: Handle<unknown, any>): SiteHeader.Surface {
	let surface = handle.context.get(SiteHeaderSurface) as
		| { surface: SiteHeader.Surface }
		| undefined;
	return surface?.surface ?? "bar";
}

/** The header's resolved values, or the defaults when a part renders alone. */
function readContext(handle: Handle<unknown, any>): SiteHeader.Context {
	return (handle.context.get(SiteHeader) as SiteHeader.Context | undefined) ?? DEFAULT_CONTEXT;
}

/** The enclosing group's ids, empty when a trigger or panel renders alone. */
function readGroup(handle: Handle<unknown, any>): SiteHeader.GroupContext {
	return (
		(handle.context.get(SiteHeader.Group) as SiteHeader.GroupContext | undefined) ?? {
			panelId: `${readContext(handle).base}-panel`,
		}
	);
}

/** Hides an element until the header reaches `breakpoint`, then shows it with `display`. */
function showFrom(breakpoint: SiteHeader.CollapseAt, display: string) {
	return combine([raw({ display: "none" }), at(breakpoint, CONTAINER, raw({ display }))]);
}

/**
 * Gives an element `display` until `breakpoint`, then hides it. Both declarations share
 * one class, so the hide wins above the breakpoint whatever order the page's styles load in.
 */
function hideFrom(breakpoint: SiteHeader.CollapseAt, display: string) {
	return combine([raw({ display }), at(breakpoint, CONTAINER, raw({ display: "none" }))]);
}

/**
 * The full-width bar: transparent at the top of the page, then the blurred fill and a
 * hairline once the page has scrolled {@link FILL_RANGE}. Engines without scroll
 * timelines show the filled state from the start.
 */
function fullBar() {
	return combine([
		keyframes(BAR_FILL_KEYFRAMES, {
			from: { backgroundColor: "transparent", borderBlockEndColor: "transparent" },
			to: { backgroundColor: FILL, borderBlockEndColor: "var(--ui-landing-hairline)" },
		}),
		raw({
			inlineSize: "100%",
			backgroundColor: FILL,
			borderBlockEnd: "1px solid var(--ui-landing-hairline)",
			backdropFilter: "blur(12px)",
		}),
		supports(
			"(animation-timeline: scroll())",
			raw({
				animationName: BAR_FILL_KEYFRAMES,
				animationDuration: "auto",
				animationTimingFunction: "linear",
				animationFillMode: "both",
				animationTimeline: "scroll(root block)",
				animationRange: `0 ${FILL_RANGE}`,
			}),
		),
	]);
}

/**
 * The floating bar: a rounded panel the width of the content measure, held
 * {@link FLOAT_GAP} off the edges, that gains the fill, an edge and a shadow on scroll.
 */
function floatingBar() {
	let filled = {
		backgroundColor: FILL,
		boxShadow: `inset 0 0 0 1px var(--ui-landing-hairline), ${FLOAT_SHADOW}`,
	};

	return combine([
		keyframes(FLOAT_FILL_KEYFRAMES, {
			from: {
				backgroundColor: "transparent",
				boxShadow: "inset 0 0 0 1px transparent, 0 0 0 0 transparent",
			},
			to: filled,
		}),
		raw({
			...filled,
			inlineSize: "100%",
			maxInlineSize: "calc(var(--ui-landing-measure, 72rem) - 1rem)",
			marginInline: "auto",
			borderRadius: "1rem",
			backdropFilter: "blur(12px)",
		}),
		supports(
			"(animation-timeline: scroll())",
			raw({
				animationName: FLOAT_FILL_KEYFRAMES,
				animationDuration: "auto",
				animationTimingFunction: "linear",
				animationFillMode: "both",
				animationTimeline: "scroll(root block)",
				animationRange: `0 ${FILL_RANGE}`,
			}),
		),
	]);
}

/**
 * The bar's row. A full bar uses the content measure, so the brand lines up with every
 * band's copy; a floating bar's padding is the gutter less its own inset, which keeps the
 * same alignment. Below `breakpoint` the brand pushes everything after it to the end; from
 * it the row is three tracks with the brand, the navigation and the actions each in its own,
 * whatever order they are written in, so the links sit centered.
 */
function row(floating: boolean, breakpoint: SiteHeader.CollapseAt) {
	return [
		floating
			? combine([
					raw({ paddingInline: "calc(var(--ui-landing-gutter, 1rem) - 0.5rem)" }),
					at("md", CONTAINER, raw({ paddingInline: "1rem" })),
					at("lg", CONTAINER, raw({ paddingInline: "1.5rem" })),
				])
			: landingContainer(),
		raw({
			display: "flex",
			alignItems: "center",
			gap: "1rem",
			blockSize: floating ? FLOAT_HEIGHT : BAR_HEIGHT,
			[`& > ${BRAND}`]: { marginInlineEnd: "auto" },
			[`& > ${MENU}`]: { marginInlineStart: "-0.5rem" },
		}),
		at(
			breakpoint,
			CONTAINER,
			raw({
				display: "grid",
				gridTemplateColumns: "minmax(max-content, 1fr) auto minmax(max-content, 1fr)",
				gap: "2rem",
				"& > *": { gridRow: "1" },
				[`& > ${BRAND}`]: { gridColumn: "1" },
				[`& > ${NAV}`]: { gridColumn: "2" },
				[`& > ${ACTIONS}`]: { gridColumn: "3" },
			}),
		),
	];
}

/** The brand cell: never shrinks, and centers an inline logo on the row. */
function brandSlot() {
	return raw({
		display: "flex",
		alignItems: "center",
		flexShrink: "0",
		minInlineSize: "0",
		color: "var(--ui-neutral-fg-emphasis)",
	});
}

/** The trailing cell: tools, actions and the primary action, end-aligned. */
function endSlot() {
	return raw({
		display: "flex",
		alignItems: "center",
		justifyContent: "flex-end",
		gap: "0.5rem",
		minInlineSize: "0",
	});
}

/** The inline link row, with links spaced like Linear's and Vercel's bars. */
function navList() {
	return raw({
		display: "flex",
		alignItems: "center",
		gap: "0.25rem",
		listStyle: "none",
		margin: "0",
		padding: "0",
	});
}

/**
 * A bar link or group trigger: 0.875rem medium in the body ink, no underline at rest, and
 * a quiet tint on hover. The current page reads in the heading ink.
 */
function navTrigger() {
	return combine([
		raw({
			display: "inline-flex",
			alignItems: "center",
			gap: "0.25rem",
			minBlockSize: "2.25rem",
			paddingInline: "0.75rem",
			border: "0",
			borderRadius: "0.5rem",
			background: "transparent",
			font: "inherit",
			fontSize: "0.875rem",
			lineHeight: "1.25rem",
			fontWeight: "500",
			color: "var(--ui-neutral-fg)",
			textDecoration: "none",
			cursor: "pointer",
			whiteSpace: "nowrap",
			transitionProperty: "color, background-color",
			transitionDuration: "150ms",
		}),
		hover(
			raw({
				color: "var(--ui-neutral-fg-emphasis)",
				backgroundColor: "var(--ui-neutral-bg-tint-hover)",
			}),
		),
		when('&[aria-current="page"]', raw({ color: "var(--ui-neutral-fg-emphasis)" })),
		when(
			"&:focus-visible",
			raw({
				outline: "2px solid var(--ui-focus-ring, var(--ui-brand-border-strong))",
				outlineOffset: "2px",
			}),
		),
	]);
}

/** Turns a trigger's chevron while its panel is open. */
function groupTrigger() {
	return combine([
		when(
			"& > svg",
			raw({
				inlineSize: "0.875rem",
				blockSize: "0.875rem",
				color: "var(--ui-neutral-fg-muted)",
				transitionProperty: "rotate",
				transitionDuration: "150ms",
			}),
		),
		when("&:has(+ :popover-open)", raw({ color: "var(--ui-neutral-fg-emphasis)" })),
		when("&:has(+ :popover-open) > svg", raw({ rotate: "180deg" })),
	]);
}

/**
 * The menu and close buttons: a bare icon that ends where the row does, so it shares one
 * vertical axis with the sheet rows' chevrons, with the space around it reaching into the
 * gutter. Hover fills that space, and the pressable area is 44px on any pointer.
 */
function menuButton() {
	return [
		raw({
			placeItems: "center",
			flexShrink: "0",
			position: "relative",
			inlineSize: MENU_BUTTON_SIZE,
			blockSize: MENU_BUTTON_SIZE,
			marginInlineEnd: `calc((${MENU_ICON_SIZE} - ${MENU_BUTTON_SIZE}) / 2)`,
			"--ui-target-size": MENU_TARGET_SIZE,
			padding: "0",
			border: "0",
			borderRadius: "var(--ui-button-radius, 0.625rem)",
			background: "transparent",
			color: "var(--ui-neutral-fg-emphasis)",
			cursor: "pointer",
		}),
		hitArea(),
		when("& > svg", raw({ inlineSize: MENU_ICON_SIZE, blockSize: MENU_ICON_SIZE })),
		hover(raw({ backgroundColor: "var(--ui-neutral-bg-tint-hover)" })),
		when(
			"&:focus-visible",
			raw({
				outline: "2px solid var(--ui-focus-ring, var(--ui-brand-border-strong))",
				outlineOffset: "2px",
			}),
		),
	];
}

/**
 * The mega panel: fixed under the bar through anchor positioning, the bar's width, with
 * the float shadow and a dimmed page behind it from the bar down. Engines without anchor
 * positioning place it at the bar's known height.
 */
function panelSurface(floating: boolean) {
	let top = floating ? `calc(${FLOAT_GAP} + ${FLOAT_HEIGHT} + 0.5rem)` : BAR_HEIGHT;

	return combine([
		raw({
			position: "fixed",
			insetBlockStart: top,
			insetBlockEnd: "auto",
			inlineSize: "auto",
			insetInline: floating ? FLOAT_GAP : "0",
			margin: "0",
			marginInline: floating ? "auto" : "0",
			maxInlineSize: floating ? "calc(var(--ui-landing-measure, 72rem) - 1rem)" : "none",
			padding: "0",
			border: "0",
			borderRadius: floating ? "1rem" : "0",
			backgroundColor: "var(--ui-surface-raised, var(--ui-bg))",
			color: "var(--ui-neutral-fg)",
			boxShadow: floating
				? `inset 0 0 0 1px var(--ui-landing-hairline), ${FLOAT_SHADOW}`
				: `0 1px 0 var(--ui-landing-hairline), ${FLOAT_SHADOW}`,
			maxBlockSize: `calc(100dvh - ${top} - 1rem)`,
			overflowY: "auto",
		}),
		supports(
			"(anchor-name: --a)",
			raw({
				insetBlockStart: floating ? "calc(anchor(bottom) + 0.5rem)" : "anchor(bottom)",
				insetInlineStart: "anchor(start)",
				insetInlineEnd: "anchor(end)",
				marginInline: "0",
				maxInlineSize: "none",
			}),
		),
		when(
			"&::backdrop",
			raw({
				insetBlockStart: top,
				backgroundColor: "rgb(0 0 0 / 0.08)",
				backdropFilter: "blur(2px)",
			}),
		),
		dark(when("&::backdrop", raw({ backgroundColor: "rgb(0 0 0 / 0.4)" }))),
		motionSafe(
			combine([
				raw({
					transitionProperty: "opacity, translate, display, overlay",
					transitionDuration: "150ms",
					transitionBehavior: "allow-discrete",
				}),
				when("&:popover-open", startingStyle(raw({ opacity: "0", translate: "0 -0.25rem" }))),
			]),
		),
	]);
}

/**
 * The panel's content on the content measure: one equal track per column, from one to four,
 * counted from the columns written, so a three-column group never leaves an empty fourth
 * track. A footer spans every track on the last row.
 */
function panelGrid(floating: boolean) {
	return [
		floating
			? raw({ [PANEL_GUTTER]: "1.5rem" })
			: combine([
					raw({ [PANEL_GUTTER]: "var(--ui-landing-gutter, 1rem)" }),
					at("md", raw({ [PANEL_GUTTER]: "1.5rem" })),
					at("lg", raw({ [PANEL_GUTTER]: "2rem" })),
				]),
		raw({
			maxInlineSize: floating ? "none" : "var(--ui-landing-measure, 72rem)",
			marginInline: "auto",
			paddingInline: `var(${PANEL_GUTTER})`,
			display: "grid",
			gridTemplateColumns: "minmax(0, 1fr)",
			columnGap: "2rem",
			rowGap: "1.5rem",
			paddingBlock: "1.75rem",
			[`&:has(> :nth-child(2 of ${COLUMN}))`]: {
				gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
			},
			[`&:has(> :nth-child(3 of ${COLUMN}))`]: {
				gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
			},
			[`&:has(> :nth-child(4 of ${COLUMN}))`]: {
				gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
			},
			[`&:has(> ${PANEL_FOOTER})`]: { paddingBlockEnd: "0" },
		}),
	];
}

/**
 * A panel link: a 44px row with an optional glyph well spanning the label and its muted
 * line. The label sets in the heading ink; a description sets its own size and ink.
 */
function panelLink() {
	return combine([
		raw({
			display: "grid",
			gridTemplateColumns: "minmax(0, 1fr)",
			alignItems: "start",
			columnGap: "0.75rem",
			rowGap: "0.125rem",
			minBlockSize: "2.75rem",
			marginInline: "-0.625rem",
			paddingBlock: "0.5rem",
			paddingInline: "0.625rem",
			borderRadius: "0.625rem",
			fontSize: "0.9375rem",
			lineHeight: "1.375rem",
			fontWeight: "500",
			color: "var(--ui-neutral-fg-emphasis)",
			textDecoration: "none",
			[`&:has(> ${LINK_ICON})`]: { gridTemplateColumns: "auto minmax(0, 1fr)" },
			[`& > ${LINK_ICON}`]: { gridColumn: "1" },
			[`&:has(> ${LINK_DESCRIPTION}) > ${LINK_ICON}`]: { gridRow: "span 2" },
			[`& > ${LINK_DESCRIPTION}`]: { gridColumn: "-2" },
		}),
		hover(raw({ backgroundColor: "var(--ui-neutral-bg-tint-hover)" })),
		when(
			"&:focus-visible",
			raw({
				outline: "2px solid var(--ui-focus-ring, var(--ui-brand-border-strong))",
				outlineOffset: "0",
			}),
		),
	]);
}

/** The glyph well beside a panel link, sized so a 1.25rem icon centers in 2.25rem. */
function panelIcon() {
	return combine([
		raw({
			display: "grid",
			placeItems: "center",
			flexShrink: "0",
			inlineSize: "2.25rem",
			blockSize: "2.25rem",
			borderRadius: "0.5rem",
			color: "var(--ui-neutral-fg-emphasis)",
			boxShadow: "inset 0 0 0 1px var(--ui-landing-hairline)",
		}),
		when("& > svg", raw({ inlineSize: "1.25rem", blockSize: "1.25rem" })),
	]);
}

/**
 * The panel's closing row across every track, ruled off from the columns. It reaches back
 * over the panel's gutter so the hairline spans the content measure, and keeps the 1.75rem
 * the columns end with above the rule.
 */
function panelFooter() {
	return raw({
		gridColumn: "1 / -1",
		display: "flex",
		marginBlockStart: "0.25rem",
		marginInline: `calc(-1 * var(${PANEL_GUTTER}))`,
		paddingInline: `var(${PANEL_GUTTER})`,
		paddingBlock: "1rem",
		borderBlockStart: "1px solid var(--ui-landing-hairline)",
	});
}

/** The panel's closing link, set in the heading ink with a trailing arrow. */
function panelFooterLink() {
	return combine([
		raw({
			display: "inline-flex",
			alignItems: "center",
			gap: "0.375rem",
			fontSize: "0.875rem",
			fontWeight: "500",
			color: "var(--ui-neutral-fg-emphasis)",
			textDecoration: "none",
		}),
		hover(raw({ textDecoration: "underline", textUnderlineOffset: "4px" })),
	]);
}

/**
 * The phone sheet: a modal dialog covering the viewport, opaque, with the bar repeated at
 * its top, the scrolling navigation in the one stretching row, and the actions and the
 * sheet's closing content after it. Its entry fades and drops 0.5rem in 150ms when motion
 * is allowed.
 */
function sheetSurface() {
	return combine([
		keyframes(SHEET_ENTER_KEYFRAMES, {
			from: { opacity: "0", translate: "0 -0.5rem" },
			to: { opacity: "1", translate: "0 0" },
		}),
		raw({
			position: "fixed",
			inset: "0",
			inlineSize: "100%",
			blockSize: "100dvh",
			maxInlineSize: "none",
			maxBlockSize: "none",
			margin: "0",
			padding: "0",
			border: "0",
			backgroundColor: "var(--ui-bg)",
			color: "var(--ui-neutral-fg)",
			overscrollBehavior: "contain",
		}),
		when(
			"&[open]",
			raw({
				display: "grid",
				gridTemplateRows: "auto minmax(0, 1fr)",
				gridAutoRows: "auto",
				[`& > ${NAV}`]: { gridRow: "2" },
			}),
		),
		when("&::backdrop", raw({ backgroundColor: "var(--ui-bg)" })),
		motionSafe(
			when(
				"&[open]",
				raw({
					animationName: SHEET_ENTER_KEYFRAMES,
					animationDuration: "150ms",
					animationTimingFunction: "cubic-bezier(.2,.7,.2,1)",
				}),
			),
		),
	]);
}

/** The sheet's top row: the brand and the close button on the bar's height and gutter. */
function sheetTop() {
	return [
		landingContainer(),
		raw({
			display: "flex",
			alignItems: "center",
			justifyContent: "space-between",
			gap: "1rem",
			inlineSize: "100%",
			boxSizing: "border-box",
			blockSize: BAR_HEIGHT,
			borderBlockEnd: "1px solid var(--ui-landing-hairline)",
		}),
	];
}

/** The sheet's scrolling list, on the bar's gutter. */
function sheetBody() {
	return [
		landingContainer(),
		raw({
			inlineSize: "100%",
			boxSizing: "border-box",
			overflowY: "auto",
			overscrollBehavior: "contain",
			paddingBlockEnd: "1rem",
		}),
	];
}

/** A top-level sheet row: 3.25rem tall, 1.125rem medium in the heading ink. */
function sheetRow() {
	return combine([
		raw({
			display: "flex",
			alignItems: "center",
			justifyContent: "space-between",
			gap: "1rem",
			minBlockSize: "3.25rem",
			fontSize: "1.125rem",
			lineHeight: "1.5rem",
			fontWeight: "500",
			color: "var(--ui-neutral-fg-emphasis)",
			textDecoration: "none",
			cursor: "pointer",
		}),
		when(
			'&[aria-current="page"]',
			raw({ color: "var(--ui-brand-fg, var(--ui-neutral-fg-emphasis))" }),
		),
		when(
			"&:focus-visible",
			raw({
				outline: "2px solid var(--ui-focus-ring, var(--ui-brand-border-strong))",
				outlineOffset: "-2px",
			}),
		),
	]);
}

/** Strips the native marker and sizes the chevron like the close button's icon above it. */
function sheetSummary() {
	return combine([
		raw({ listStyle: "none" }),
		when("&::-webkit-details-marker", raw({ display: "none" })),
		when(
			"& > svg",
			raw({
				flexShrink: "0",
				inlineSize: MENU_ICON_SIZE,
				blockSize: MENU_ICON_SIZE,
				color: "var(--ui-neutral-fg-muted)",
				transitionProperty: "rotate",
				transitionDuration: "150ms",
			}),
		),
	]);
}

/** Turns the summary's chevron while its disclosure is open. */
function sheetGroup() {
	return when("&[open] > summary > svg", raw({ rotate: "180deg" }));
}

/** A link inside an open sheet group: a 44px row in the body ink. */
function sheetSubRow() {
	return combine([
		raw({
			display: "flex",
			alignItems: "center",
			gap: "0.375rem",
			minBlockSize: "2.75rem",
			fontSize: "1rem",
			color: "var(--ui-neutral-fg)",
			textDecoration: "none",
		}),
		hover(raw({ color: "var(--ui-neutral-fg-emphasis)" })),
		when(
			'&[aria-current="page"]',
			raw({ color: "var(--ui-neutral-fg-emphasis)", fontWeight: "600" }),
		),
	]);
}

/** The sheet's foot: the actions stacked full width above the safe-area inset. */
function sheetActions() {
	return [
		landingContainer(),
		raw({
			display: "grid",
			gap: "0.75rem",
			inlineSize: "100%",
			boxSizing: "border-box",
			paddingBlockStart: "1rem",
			paddingBlockEnd: "max(1rem, env(safe-area-inset-bottom))",
			borderBlockStart: "1px solid var(--ui-landing-hairline)",
		}),
	];
}

/**
 * Hides the menu button on a bar that holds section tabs and no navigation, since the tabs'
 * phone disclosure is then the only menu the header has.
 */
function hideBesideTabsOnly() {
	return when(
		`:is([data-slot='site-header-bar']:has(${TABS}):not(:has(${NAV}))) &`,
		raw({ display: "none" }),
	);
}

/** The tabs' measure: the bar row's own, so the first tab lines up under the brand. */
function tabsContainer(floating: boolean) {
	return [
		floating
			? combine([
					raw({ paddingInline: "calc(var(--ui-landing-gutter, 1rem) - 0.5rem)" }),
					at("md", CONTAINER, raw({ paddingInline: "1rem" })),
					at("lg", CONTAINER, raw({ paddingInline: "1.5rem" })),
				])
			: landingContainer(),
		raw({ display: "block", boxSizing: "border-box", inlineSize: "100%" }),
	];
}

/** The wide row: one equal column per tab, ruled apart by hairlines. */
function tabsRow() {
	return raw({
		gridAutoFlow: "column",
		gridAutoColumns: "minmax(0, 1fr)",
		listStyle: "none",
		margin: "0",
		padding: "0",
		"& > li": { borderInlineStart: `1px solid ${TAB_RULE}` },
		"& > li:last-child": { borderInlineEnd: `1px solid ${TAB_RULE}` },
	});
}

/**
 * A tab on the wide row: its key and label over a bar of its colour, which grows to fill the
 * tab under the pointer and on the current section, the text turning to the on-colour ink.
 * The bar fills at once when motion is reduced.
 */
function rowTab() {
	let filled = raw({ backgroundSize: "100% 100%", color: TAB_ON_COLOR });
	return combine([
		raw({
			display: "flex",
			flexDirection: "column",
			alignItems: "flex-start",
			justifyContent: "center",
			gap: "0.125rem",
			inlineSize: "100%",
			minInlineSize: "0",
			minBlockSize: "2.75rem",
			boxSizing: "border-box",
			paddingBlock: "0.625rem 0.875rem",
			paddingInline: "0.75rem",
			fontFamily: "var(--ui-site-header-tab-font-family, inherit)",
			fontSize: "var(--ui-site-header-tab-font-size, 0.9375rem)",
			fontWeight: "var(--ui-site-header-tab-font-weight, 600)",
			lineHeight: "1.25",
			color: "var(--ui-site-header-tab-fg, var(--ui-neutral-fg-emphasis))",
			textDecoration: "none",
			whiteSpace: "nowrap",
			overflow: "hidden",
			textOverflow: "ellipsis",
			backgroundImage: `linear-gradient(${TAB_COLOR}, ${TAB_COLOR})`,
			backgroundRepeat: "no-repeat",
			backgroundPosition: "bottom",
			backgroundSize: "100% var(--ui-site-header-tab-bar-size, 4px)",
		}),
		motionSafe(raw({ transition: "background-size 200ms ease, color 200ms ease" })),
		hover(filled),
		when('&[aria-current]:not([aria-current="false"])', filled),
		when(
			"&:focus-visible",
			raw({
				outline: "2px solid var(--ui-focus-ring, var(--ui-brand-border-strong))",
				outlineOffset: "-4px",
			}),
		),
	]);
}

/** A tab's key on the wide row: small monospace capitals above the label. */
function rowTabKey() {
	return raw({
		fontFamily: "var(--ui-site-header-tab-key-font-family, var(--ui-font-mono, monospace))",
		fontSize: "0.625rem",
		fontWeight: "500",
		letterSpacing: "0.06em",
		textTransform: "uppercase",
		opacity: "0.75",
	});
}

/** The phone disclosure, under the bar's row, closing the bar with a little space. */
function tabsMenu() {
	return raw({ paddingBlockEnd: "0.75rem" });
}

/** The disclosure's label row, with the chevron turned while it is open. */
function tabsSummary() {
	return combine([
		raw({
			display: "flex",
			alignItems: "center",
			justifyContent: "space-between",
			gap: "1rem",
			minBlockSize: "2.75rem",
			boxSizing: "border-box",
			paddingInline: "0.75rem",
			border: "1px solid var(--ui-site-header-tabs-summary-border-color, var(--ui-neutral-border))",
			borderRadius: "var(--ui-site-header-tabs-summary-radius, 0.5rem)",
			fontSize: "0.9375rem",
			fontWeight: "600",
			color: "var(--ui-neutral-fg-emphasis)",
			cursor: "pointer",
			listStyle: "none",
		}),
		when("&::-webkit-details-marker", raw({ display: "none" })),
		when(
			"& > svg",
			raw({
				flexShrink: "0",
				inlineSize: "1.125rem",
				blockSize: "1.125rem",
				color: "var(--ui-neutral-fg-muted)",
			}),
		),
		motionSafe(when("& > svg", raw({ transitionProperty: "rotate", transitionDuration: "150ms" }))),
		when(":is(details[open]) > & > svg", raw({ rotate: "180deg" })),
		hover(raw({ backgroundColor: "var(--ui-neutral-bg-tint-hover)" })),
		when(
			"&:focus-visible",
			raw({
				outline: "2px solid var(--ui-focus-ring, var(--ui-brand-border-strong))",
				outlineOffset: "2px",
			}),
		),
	]);
}

/** The open disclosure's body: the search, then the grid. */
function tabsMenuBody() {
	return raw({ display: "grid", gap: "0.75rem", paddingBlockStart: "0.75rem" });
}

/** The phone grid: as many tile columns as fit, each at least the tile's minimum width. */
function tabsGrid() {
	return raw({
		display: "grid",
		gridTemplateColumns:
			"repeat(auto-fill, minmax(min(100%, var(--ui-site-header-tab-tile-min-width, 8.5rem)), 1fr))",
		gap: "0.375rem",
		listStyle: "none",
		margin: "0",
		padding: "0",
	});
}

/**
 * A tile in the phone grid: a 44px row with its key as a chip of the tab's colour, or a plain
 * square of it without a key, filled with the colour on the current section.
 */
function gridTab() {
	let chip = {
		content: '""',
		flex: "none",
		inlineSize: "0.75rem",
		blockSize: "0.75rem",
		backgroundColor: TAB_COLOR,
	};
	return combine([
		raw({
			display: "flex",
			alignItems: "center",
			gap: "0.5rem",
			inlineSize: "100%",
			minInlineSize: "0",
			minBlockSize: "2.75rem",
			boxSizing: "border-box",
			paddingInline: "0.625rem",
			border: `1px solid ${TAB_RULE}`,
			backgroundColor: "var(--ui-site-header-tab-tile-bg, var(--ui-bg))",
			fontFamily: "var(--ui-site-header-tab-font-family, inherit)",
			fontSize: "var(--ui-site-header-tab-font-size, 0.9375rem)",
			fontWeight: "var(--ui-site-header-tab-font-weight, 600)",
			lineHeight: "1.25",
			color: "var(--ui-site-header-tab-fg, var(--ui-neutral-fg-emphasis))",
			textDecoration: "none",
			[`&:not(:has(${TAB_KEY}))::before`]: chip,
		}),
		hover(raw({ borderColor: TAB_COLOR })),
		when(
			'&[aria-current]:not([aria-current="false"])',
			raw({ backgroundColor: TAB_COLOR, borderColor: TAB_COLOR, color: TAB_ON_COLOR }),
		),
		when(
			"&:focus-visible",
			raw({
				outline: "2px solid var(--ui-focus-ring, var(--ui-brand-border-strong))",
				outlineOffset: "2px",
			}),
		),
	]);
}

/** A tab's key in the phone grid: a square chip of the tab's colour holding the key. */
function gridTabKey() {
	return raw({
		display: "grid",
		placeItems: "center",
		flex: "none",
		minInlineSize: "1.5rem",
		blockSize: "1.5rem",
		paddingInline: "0.25rem",
		boxSizing: "border-box",
		backgroundColor: TAB_COLOR,
		color: TAB_ON_COLOR,
		fontFamily: "var(--ui-site-header-tab-key-font-family, var(--ui-font-mono, monospace))",
		fontSize: "0.6875rem",
		fontWeight: "600",
		textTransform: "uppercase",
		"[aria-current]:not([aria-current='false']) > &": {
			boxShadow: `inset 0 0 0 1px ${TAB_ON_COLOR}`,
		},
	});
}
