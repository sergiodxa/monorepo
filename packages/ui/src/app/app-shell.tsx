/**
 * The frame every signed-in screen sits in: a tinted frame holding the sidebar and an inset
 * content card. The sidebar is one element that is a column, an icon rail when collapsed and a
 * sheet on phones, so the nav renders once and the server paints the width the person left.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { ChevronLeftIcon, ChevronsUpDownIcon, MenuIcon, XIcon } from "@sdxc/icons";
import { visuallyHidden } from "@sdxc/u/a11y";
import { bg, fg, outline } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { mergeMix, raw } from "@sdxc/u/general";
import { hidden } from "@sdxc/u/layout";
import { noScrollbar } from "@sdxc/u/overflow";
import { media, supports } from "@sdxc/u/responsive";
import { focusVisible, hover, when } from "@sdxc/u/state";
import { tabularNums, text, truncate, weight } from "@sdxc/u/typography";

import { Button } from "../components/button.js";
import { mirrorInRtl } from "../styles/mirror-in-rtl.js";

import type { AppShellSheetBelow } from "./mixins/app-shell-controls.js";

import { AppShellToggle } from "./app-shell-toggle.js";
import { appShellQueries } from "./mixins/app-shell-controls.js";
import { APP_SHELL_COOKIE } from "./utils/app-shell-cookie.js";

export { APP_SHELL_COOKIE, readAppShellCookie } from "./utils/app-shell-cookie.js";

/**
 * Width from which the rail styles of groups and rows apply: the narrowest a shell docks at.
 * A wider `sheetBelow` keeps them off its sheet, which the rail rules exclude as a popover.
 */
const DOCKED = "(min-width: 48rem)";

/** Where the sidebar becomes a sheet when `sheetBelow` is omitted. */
const DEFAULT_SHEET_BELOW: AppShell.SheetBelow = "48rem";

/** The shell while its collapse checkbox is checked, which is the server-rendered preference. */
const COLLAPSED = '[data-slot="app-shell"]:has([data-app-shell-collapse]:checked)';

/** The shell while its collapse checkbox is unchecked. */
const EXPANDED = '[data-slot="app-shell"]:not(:has([data-app-shell-collapse]:checked))';

/**
 * The collapsed sidebar's state while it stays a rail: always without peek, and otherwise until
 * a pointer rests on it or keyboard focus enters it.
 */
const RAIL_STATE = ':is([data-peek="false"], :not(:hover):not(:has(:focus-visible)))';

/** The collapsed sidebar's state while a resting pointer or keyboard focus opens it over the content. */
const PEEK_STATE = '[data-peek="true"]:is(:hover, :has(:focus-visible))';

/** The collapsed sidebar while it stays a rail, for rules on the parts inside it. */
const RAIL_SIDEBAR = `${COLLAPSED} [data-slot="app-shell-sidebar"]:not(:popover-open)${RAIL_STATE}`;

/** The sidebar's width as a column, and as an overlay while it peeks. */
const SIDEBAR_WIDTH = "var(--ui-app-sidebar-width, 16rem)";

/** The collapsed rail's width. */
const RAIL_WIDTH = "var(--ui-app-rail-width, 3.25rem)";

/** Whether the rail opens over the content on hover or focus when `peek` is omitted. */
const DEFAULT_PEEK = true;

/** How the current row is marked when `indicator` is omitted. */
const DEFAULT_INDICATOR: AppShell.Indicator = "fill";

/** Prefix for the sidebar's and main's ids when `id` is omitted. */
const DEFAULT_ID = "app-shell";

/** The tone of a row's count when `countTone` is omitted. */
const DEFAULT_COUNT_TONE: AppShell.CountTone = "neutral";

/** Motion for width and fade changes; reduced motion drops it. */
const EASE = "200ms cubic-bezier(0.2, 0, 0, 1)";

/** Selects the banner, which runs across the top of the docked frame. */
const BANNER = '[data-app-shell-part="banner"]';

/** Selects the sidebar, the docked frame's first column. */
const SIDEBAR = '[data-app-shell-part="sidebar"]';

/** Selects the content card, the docked frame's second column. */
const CONTENT = '[data-app-shell-part="content"]';

/** Prop types for {@link AppShell} and its parts. */
export namespace AppShell {
	/** How the current row is marked: a soft fill, or a 2px pill on its leading edge. */
	export type Indicator = "fill" | "pill";

	/** The width under which the sidebar is a sheet behind the menu button. */
	export type SheetBelow = AppShellSheetBelow;

	/** The tone of a row's count; a solid tone reads as "needs you", `neutral` as a tally. */
	export type CountTone = "neutral" | "brand" | "success" | "warning" | "danger";

	/** The settings the shell's parts read: the ids they link by, the state, the breakpoint. */
	export interface Settings {
		/** Draws the sidebar as the icon rail; read it with `readAppShellCookie`. @default false */
		collapsed?: boolean;
		/**
		 * Prefix for the sidebar's and main's ids (`<id>-sidebar`, `<id>-main`).
		 * @default "app-shell"
		 */
		id?: string;
		/**
		 * Holds the screen to the height under the top bar while the sidebar is docked, so a
		 * screen that scrolls inside itself, such as a board, keeps its scrollbars on screen.
		 */
		fill?: boolean;
		/** The collapse cookie's name, for an app with two shells. @default APP_SHELL_COOKIE */
		cookieName?: string;
		/** The path the collapse cookie is sent under, such as one app's own prefix. @default "/" */
		cookiePath?: string;
		/**
		 * The width under which the sidebar is a sheet, for a screen whose own panes need the
		 * room, such as a three-pane split view at 1024px. @default "48rem"
		 */
		sheetBelow?: SheetBelow;
	}

	/** The resolved settings every part reads from the nearest shell or pane. */
	export interface Context {
		collapsed: boolean;
		/** Whether the rail opens over the content on hover or focus; a pane never draws the rail. */
		peek: boolean;
		id: string;
		fill: boolean;
		cookieName: string;
		cookiePath?: string;
		sheetBelow: SheetBelow;
	}

	/** Props accepted by {@link AppShell}: its settings, and its parts as children. */
	export interface Props extends Settings, Omit<TagProps<"div">, "id"> {
		/** Opens the rail over the content while the pointer rests on it. @default true */
		peek?: boolean;
		/** @default "fill" */
		indicator?: Indicator;
	}

	/** Props accepted by {@link AppShell.Pane}: the settings its top bar and `<main>` read. */
	export interface PaneProps extends Settings {
		/** The pane's {@link AppShell.Topbar} and {@link AppShell.Main}. */
		children?: RemixNode;
	}

	/** Every native `<a>` attribute; its text is the skip link's, such as "Skip to content". */
	export type SkipProps = TagProps<"a">;

	/** Every native `<div>` attribute; holds a notice such as a sandbox banner. */
	export interface BannerProps extends TagProps<"div"> {}

	/**
	 * Every native `<aside>` attribute; `aria-label` names the sidebar, such as "Main". Its
	 * children are the sidebar's header, nav and footer.
	 */
	export interface SidebarProps extends Omit<TagProps<"aside">, "id"> {}

	/** Props accepted by {@link AppShell.SidebarHeader}. */
	export interface SidebarHeaderProps extends TagProps<"div"> {
		/** The sheet's close button's name, such as "Close navigation". */
		closeLabel: string;
	}

	/** Every native `<nav>` attribute; `aria-label` names the landmark, such as "Main". */
	export interface NavProps extends TagProps<"nav"> {}

	/** Every native `<div>` attribute; holds the foot of the sidebar, such as the user menu. */
	export interface SidebarFooterProps extends TagProps<"div"> {}

	/** Every native `<div>` attribute; holds the {@link AppShell.Topbar} and {@link AppShell.Main}. */
	export interface ContentProps extends TagProps<"div"> {}

	/** Props accepted by {@link AppShell.Topbar}; its children are the bar's content. */
	export interface TopbarProps extends TagProps<"header"> {
		/** The phone menu button's name, such as "Open navigation". */
		menuLabel: string;
		/** The collapse toggle's name, such as "Collapse sidebar"; checked means collapsed. */
		collapseLabel: string;
	}

	/** Props accepted by {@link AppShell.Main}; its children are the screen. */
	export interface MainProps extends Omit<TagProps<"main">, "id"> {
		/**
		 * The document title for the screen. A navigation that reloads only the pane leaves the
		 * page's `<title>` behind, so the shell's controls apply this one once it lands.
		 */
		documentTitle?: string;
	}

	/** Props accepted by {@link AppShell.Group}. */
	export interface GroupProps extends Omit<TagProps<"div">, "title"> {
		/** A plain sentence-case title; it turns into a hairline in the rail. */
		title?: string;
		children?: RemixNode;
	}

	/** Props accepted by {@link AppShell.Item}. */
	export type ItemProps = TagProps<"a"> & {
		href: string;
		/** A 16px icon; it stays visible in the rail. */
		icon?: RemixNode;
		/** The row's text, also its name and tooltip in the rail. */
		label: string;
		/** A count pill; zero or unset draws none. */
		count?: number;
		/** What the count means for a screen reader, such as "2 monitors down". */
		countLabel?: string;
		/** @default "neutral" */
		countTone?: CountTone;
		/** Sets the label bold: something new is behind it. */
		unread?: boolean;
		/** This row is the page shown; sets `aria-current="page"`. */
		current?: boolean;
		/** This row is a parent of the page shown, so it stays marked on child routes. */
		active?: boolean;
	};

	/** Props accepted by {@link AppShell.Back}. */
	export type BackProps = TagProps<"a"> & {
		href: string;
		/** The panel's name, such as "Settings". */
		label: string;
	};

	/** Props accepted by {@link AppShell.Identity}. */
	export interface IdentityProps extends Omit<TagProps<"button">, "children"> {
		/**
		 * An avatar or logo, drawn whole at 24px whatever its own size: a root `Avatar` at any
		 * `size` fills the slot and an `<img>` covers it. It stays visible in the rail.
		 */
		avatar: RemixNode;
		name: string;
		/** A second line, such as a plan or an email. */
		detail?: string;
		/** Draws the up-down chevron on a row that opens a menu. @default true */
		chevron?: boolean;
	}
}

/**
 * The settings a part reads: the nearest {@link AppShell.Pane}'s inside a frame that renders
 * the pane alone, else the shell's, else the defaults, so a part rendered alone still draws.
 */
function shellContext(handle: Pick<Handle, "context">): AppShell.Context {
	let pane = handle.context.get(AppShell.Pane) as AppShell.Context | undefined;
	let shell = handle.context.get(AppShell) as AppShell.Context | undefined;
	return (
		pane ??
		shell ?? {
			collapsed: false,
			peek: DEFAULT_PEEK,
			id: DEFAULT_ID,
			fill: false,
			cookieName: APP_SHELL_COOKIE,
			sheetBelow: DEFAULT_SHEET_BELOW,
		}
	);
}

/** Resolves a shell's or a pane's settings against the defaults. */
function resolveSettings(settings: AppShell.Settings, peek = DEFAULT_PEEK): AppShell.Context {
	return {
		collapsed: settings.collapsed ?? false,
		peek,
		id: settings.id ?? DEFAULT_ID,
		fill: settings.fill ?? false,
		cookieName: settings.cookieName ?? APP_SHELL_COOKIE,
		cookiePath: settings.cookiePath,
		sheetBelow: settings.sheetBelow ?? DEFAULT_SHEET_BELOW,
	};
}

/**
 * Renders the shell's frame and lays out the parts it is given: an {@link AppShell.Banner}
 * across the top, then the {@link AppShell.Sidebar} beside the {@link AppShell.Content} card
 * from `sheetBelow`, the sidebar a sheet the top bar's menu button opens below it. Load
 * `@sdxc/ui/app/app-shell-toggle` in the browser entry for the cookie, ⌘B and Esc-back.
 *
 * @param handle Runtime handle carrying the shell's settings and parts.
 * @returns The render function producing the shell's markup.
 * @example
 * <AppShell collapsed={readAppShellCookie(request.headers.get("Cookie"))}>
 * 	<AppShell.Skip>Skip to content</AppShell.Skip>
 * 	<AppShell.Sidebar aria-label="Main">
 * 		<AppShell.SidebarHeader closeLabel="Close navigation"><AppShell.Identity … /></AppShell.SidebarHeader>
 * 		<AppShell.Nav aria-label="Main"><AppShell.Group>…</AppShell.Group></AppShell.Nav>
 * 	</AppShell.Sidebar>
 * 	<AppShell.Content>
 * 		<AppShell.Topbar menuLabel="Open navigation" collapseLabel="Collapse sidebar">…</AppShell.Topbar>
 * 		<AppShell.Main><PageHeader>…</PageHeader></AppShell.Main>
 * 	</AppShell.Content>
 * </AppShell>
 */
export function AppShell(handle: Handle<AppShell.Props, AppShell.Context>) {
	return () => {
		let {
			collapsed,
			id,
			fill,
			cookieName,
			cookiePath,
			sheetBelow,
			peek = DEFAULT_PEEK,
			indicator = DEFAULT_INDICATOR,
			mix,
			...rest
		} = handle.props;
		let context = resolveSettings(
			{ collapsed, id, fill, cookieName, cookiePath, sheetBelow },
			peek,
		);
		handle.context.set(context);
		let { docked } = appShellQueries(context.sheetBelow);

		return (
			<div
				{...rest}
				data-slot="app-shell"
				data-indicator={indicator}
				mix={mergeMix(
					[
						raw({ display: "flex", flexDirection: "column", minBlockSize: "100dvh" }),
						bg(),
						media(docked, [
							raw({
								display: "grid",
								gridTemplateRows: "auto minmax(0, 1fr)",
								blockSize: "100dvh",
								minBlockSize: "0",
								overflow: "hidden",
								transition: `grid-template-columns ${EASE}`,
							}),
							bg("neutral.tint"),
							when(
								"&:not(:has([data-app-shell-collapse]:checked))",
								raw({ gridTemplateColumns: `${SIDEBAR_WIDTH} minmax(0, 1fr)` }),
							),
							when(
								"&:has([data-app-shell-collapse]:checked)",
								raw({ gridTemplateColumns: `${RAIL_WIDTH} minmax(0, 1fr)` }),
							),
							when(`& > ${BANNER}`, raw({ gridColumn: "1 / -1", gridRow: "1" })),
							when(`& > ${SIDEBAR}`, raw({ gridColumn: "1", gridRow: "2" })),
							when(`& > ${CONTENT}`, raw({ gridColumn: "2", gridRow: "2" })),
						]),
						media("(prefers-reduced-motion: reduce)", raw({ transition: "none" })),
					],
					mix,
				)}
			/>
		);
	};
}

/**
 * Provides the shell's settings to a {@link AppShell.Topbar} and {@link AppShell.Main} drawn
 * without the shell around them, such as the content of a named frame inside
 * {@link AppShell.Content}, so a navigation reloads the top bar and the screen together.
 *
 * @param handle Runtime handle carrying the pane's settings.
 * @returns The render function producing the pane's parts.
 * @example
 * <AppShell.Pane id="tern" collapsed={collapsed}>
 * 	<AppShell.Topbar menuLabel="Open navigation" collapseLabel="Collapse sidebar"><ModelPicker /></AppShell.Topbar>
 * 	<AppShell.Main><Chat /></AppShell.Main>
 * </AppShell.Pane>
 */
AppShell.Pane = function AppShellPane(handle: Handle<AppShell.PaneProps, AppShell.Context>) {
	return () => {
		let { children, ...settings } = handle.props;
		handle.context.set(resolveSettings(settings));
		return <>{children}</>;
	};
};

/**
 * The skip link, visually hidden until focused, that jumps to the shell's `<main>`. Write it
 * first so it is the page's first tab stop.
 *
 * @param handle Runtime handle carrying the link's props.
 * @returns The render function producing the link.
 * @example <AppShell.Skip>Skip to content</AppShell.Skip>
 */
AppShell.Skip = function AppShellSkip(handle: Handle<AppShell.SkipProps>) {
	return () => {
		let { children, href: _href, role: _role, mix, ...rest } = handle.props;
		let { id } = shellContext(handle);
		return (
			<a
				data-slot="app-shell-skip"
				{...rest}
				href={`#${id}-main`}
				mix={mergeMix(
					[
						when("&:not(:focus)", visuallyHidden()),
						when("&:focus", [
							raw({
								position: "fixed",
								insetBlockStart: "0.5rem",
								insetInlineStart: "0.5rem",
								zIndex: "10",
								paddingBlock: "0.5rem",
								paddingInline: "0.75rem",
								boxShadow: "var(--ui-shadow-surface)",
							}),
							rounded("md"),
							bg(),
							fg("neutral.emphasis"),
							text("sm"),
							weight("medium"),
							outline({ color: "brand.ring", offset: 2 }),
						]),
					],
					mix,
				)}
			>
				{children}
			</a>
		);
	};
};

/**
 * A notice above the whole frame, such as a sandbox banner; it pushes the frame down.
 *
 * @param handle Runtime handle carrying the banner's props.
 * @returns The render function producing the banner.
 * @example <AppShell.Banner><Banner color="warning" aria-label="Sandbox"><Banner.Message>Sandbox data</Banner.Message></Banner></AppShell.Banner>
 */
AppShell.Banner = function AppShellBanner(handle: Handle<AppShell.BannerProps>) {
	return () => <div data-slot="app-shell-banner" {...handle.props} data-app-shell-part="banner" />;
};

/**
 * The sidebar as one `<aside popover="auto">`: a column of the frame from `sheetBelow`, the
 * icon rail while collapsed, and a sheet the top bar's menu button opens below it. Its
 * header, nav and footer stack in the order written.
 *
 * @param handle Runtime handle carrying the sidebar's props.
 * @returns The render function producing the sidebar.
 * @example
 * <AppShell.Sidebar aria-label="Main">
 * 	<AppShell.Nav aria-label="Main">…</AppShell.Nav>
 * </AppShell.Sidebar>
 */
AppShell.Sidebar = function AppShellSidebar(handle: Handle<AppShell.SidebarProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let { id, peek, sheetBelow } = shellContext(handle);
		let { docked, sheet } = appShellQueries(sheetBelow);

		return (
			<aside
				popover="auto"
				{...rest}
				id={`${id}-sidebar`}
				data-slot="app-shell-sidebar"
				data-app-shell-part="sidebar"
				data-peek={peek ? "true" : "false"}
				mix={mergeMix(
					[
						raw({ flexDirection: "column", boxSizing: "border-box", color: "inherit" }),
						media(sheet, [
							/**
							 * The sheet keeps its box while it slides out: only `display` and `translate`
							 * follow the open state, so closing is one slide at full width.
							 */
							raw({
								position: "fixed",
								insetBlock: "0",
								insetInlineStart: "0",
								insetInlineEnd: "auto",
								margin: "0",
								padding: "0 0 env(safe-area-inset-bottom, 0px)",
								inlineSize: "min(var(--ui-app-sheet-width, 18rem), 85vw)",
								blockSize: "100dvh",
								maxBlockSize: "100dvh",
								border: "0",
								borderInlineEnd: "1px solid var(--ui-neutral-border)",
								boxShadow: "var(--ui-shadow-surface)",
								overflow: "hidden",
								"--app-shell-sheet-away": "-100%",
								translate: "var(--app-shell-sheet-away)",
								transition: `translate 250ms cubic-bezier(0.2, 0, 0, 1), display 250ms allow-discrete, overlay 250ms allow-discrete`,
							}),
							when("&:dir(rtl)", raw({ "--app-shell-sheet-away": "100%" })),
							bg("neutral.tint"),
							when("&:popover-open", raw({ display: "flex", translate: "0" })),
							when(
								"@starting-style",
								when("&:popover-open", raw({ translate: "var(--app-shell-sheet-away)" })),
							),
							when(
								"&::backdrop",
								raw({
									backgroundColor:
										"color-mix(in oklab, var(--ui-neutral-fg-emphasis, CanvasText) 40%, transparent)",
								}),
							),
						]),
						media(docked, [
							raw({
								display: "flex",
								position: "relative",
								inset: "auto",
								margin: "0",
								padding: "0",
								border: "0",
								blockSize: "auto",
								minBlockSize: "0",
								overflow: "hidden",
								zIndex: "2",
								backgroundColor: "transparent",
								transition: `inline-size ${EASE}, box-shadow ${EASE}, background-color ${EASE}`,
							}),
							when(`${EXPANDED} &`, raw({ inlineSize: SIDEBAR_WIDTH })),
							when(`${COLLAPSED} &${RAIL_STATE}`, [raw({ inlineSize: RAIL_WIDTH })]),
							when(`${COLLAPSED} &${PEEK_STATE}`, [
								raw({
									inlineSize: SIDEBAR_WIDTH,
									backgroundColor: "var(--ui-neutral-bg-tint)",
									boxShadow: "var(--ui-shadow-surface)",
									transitionDelay: "150ms",
								}),
							]),
							when(
								"& [data-app-shell-label]",
								raw({ transition: `opacity ${EASE}`, whiteSpace: "nowrap" }),
							),
							when(`${COLLAPSED} &${RAIL_STATE} [data-app-shell-label]`, raw({ opacity: "0" })),
						]),
						media("(prefers-reduced-motion: reduce)", [
							raw({ transition: "none", transitionDelay: "0s" }),
							when("& [data-app-shell-label]", raw({ transition: "none" })),
						]),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The sidebar's top row, 3.5rem tall: its content, usually the workspace switcher's
 * {@link AppShell.Identity}, and the sheet's close button, shown only while the sidebar is open
 * as a sheet.
 *
 * @param handle Runtime handle carrying the row's props.
 * @returns The render function producing the row.
 * @example
 * <AppShell.SidebarHeader closeLabel="Close navigation">
 * 	<AppShell.Identity avatar={<Logo />} name="Acme Ops" />
 * </AppShell.SidebarHeader>
 */
AppShell.SidebarHeader = function AppShellSidebarHeader(
	handle: Handle<AppShell.SidebarHeaderProps>,
) {
	return () => {
		let { closeLabel, children, mix, ...rest } = handle.props;
		let { id, sheetBelow } = shellContext(handle);
		let { docked } = appShellQueries(sheetBelow);
		let sidebarId = `${id}-sidebar`;

		return (
			<div
				data-slot="app-shell-sidebar-header"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "flex",
							alignItems: "center",
							gap: "0.25rem",
							minBlockSize: "var(--ui-app-header-height, 3.5rem)",
							paddingInline: "0.5rem",
							paddingBlockStart: "env(safe-area-inset-top, 0px)",
							boxSizing: "border-box",
							flexShrink: "0",
						}),
						media(docked, raw({ marginBlockStart: "var(--ui-app-inset-gap, 0.5rem)" })),
					],
					mix,
				)}
			>
				<div mix={[raw({ flex: "1 1 0%", minInlineSize: "0" })]}>{children}</div>
				<span
					data-slot="app-shell-close"
					mix={[
						when('[data-slot="app-shell-sidebar"]:not(:popover-open) &', raw({ display: "none" })),
						when('[data-slot="app-shell-sidebar"]:popover-open &', raw({ display: "inline-flex" })),
					]}
				>
					<Button
						type="button"
						variant="ghost"
						color="neutral"
						size="sm"
						popovertarget={sidebarId}
						popovertargetaction="hide"
						aria-label={closeLabel}
					>
						<XIcon size={16} aria-hidden="true" />
					</Button>
				</span>
			</div>
		);
	};
};

/**
 * The sidebar's links in a `<nav>` that takes the sidebar's spare height and scrolls on its
 * own: {@link AppShell.Group}s of {@link AppShell.Item}s, or a swapped panel behind an
 * {@link AppShell.Back} row.
 *
 * @param handle Runtime handle carrying the nav's props.
 * @returns The render function producing the nav.
 * @example <AppShell.Nav aria-label="Main"><AppShell.Group>…</AppShell.Group></AppShell.Nav>
 */
AppShell.Nav = function AppShellNav(handle: Handle<AppShell.NavProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<nav
				data-slot="app-shell-nav"
				{...rest}
				mix={mergeMix(
					[
						raw({
							display: "flex",
							flexDirection: "column",
							gap: "1rem",
							flex: "1 1 auto",
							minBlockSize: "0",
							overflowX: "hidden",
							overflowY: "auto",
							overscrollBehavior: "contain",
							scrollbarWidth: "thin",
							padding: "0.5rem",
						}),
						/**
						 * Classic scrollbars steal inline space from the 52px rail and shift the
						 * current row's fill off the icon; the rail stays scrollable by wheel and
						 * keyboard with the bar hidden, the way overlay scrollbars already behave.
						 */
						when(`${RAIL_SIDEBAR} &`, noScrollbar()),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The foot of the sidebar, clear of the phone's home indicator, usually the user menu's
 * {@link AppShell.Identity}.
 *
 * @param handle Runtime handle carrying the footer's props.
 * @returns The render function producing the footer.
 * @example <AppShell.SidebarFooter><AppShell.Identity … /></AppShell.SidebarFooter>
 */
AppShell.SidebarFooter = function AppShellSidebarFooter(
	handle: Handle<AppShell.SidebarFooterProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="app-shell-sidebar-footer"
				{...rest}
				mix={mergeMix(
					[
						raw({
							flexShrink: "0",
							padding: "0.5rem",
							paddingBlockEnd: "max(0.5rem, env(safe-area-inset-bottom, 0px))",
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The content card inset on the tinted frame, which scrolls on its own while the sidebar is
 * docked and names the `ui-app-content` container. It holds the {@link AppShell.Topbar} and
 * {@link AppShell.Main}, or a named frame whose content is an {@link AppShell.Pane}.
 *
 * @param handle Runtime handle carrying the card's props.
 * @returns The render function producing the card.
 * @example
 * <AppShell.Content>
 * 	<AppShell.Topbar menuLabel="Open navigation" collapseLabel="Collapse sidebar" />
 * 	<AppShell.Main>…</AppShell.Main>
 * </AppShell.Content>
 */
AppShell.Content = function AppShellContent(handle: Handle<AppShell.ContentProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let { fill, sheetBelow } = shellContext(handle);
		let { docked } = appShellQueries(sheetBelow);

		return (
			<div
				{...rest}
				data-slot="app-shell-content"
				data-app-shell-part="content"
				mix={mergeMix(
					[
						raw({
							minInlineSize: "0",
							flex: "1 0 auto",
							containerType: "inline-size",
							containerName: "ui-app-content",
							"--ui-app-sticky-top": "var(--ui-app-header-height, 3.5rem)",
						}),
						bg(),
						media(docked, [
							raw({
								marginBlock: "var(--ui-app-inset-gap, 0.5rem)",
								marginInlineEnd: "var(--ui-app-inset-gap, 0.5rem)",
								borderRadius: "var(--ui-app-inset-radius, 0.75rem)",
								border: "1px solid var(--ui-neutral-border)",
								/**
								 * The border is the card's one edge; the shadow only lifts it off the frame,
								 * so it carries no ring of its own.
								 */
								boxShadow: "var(--ui-app-inset-shadow, 0 1px 3px rgb(0 0 0 / 0.04))",
								overflowY: "auto",
								overflowX: "hidden",
								minBlockSize: "0",
								scrollbarWidth: "thin",
								position: "relative",
								zIndex: "1",
							}),
						]),
						fill ? media(docked, raw({ display: "flex", flexDirection: "column" })) : [],
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The sticky top bar: the phone menu button below `sheetBelow`, the collapse toggle from it,
 * and the bar's content, such as a breadcrumb, a search field or the one global action.
 *
 * @param handle Runtime handle carrying the bar's props.
 * @returns The render function producing the bar.
 * @example
 * <AppShell.Topbar menuLabel="Open navigation" collapseLabel="Collapse sidebar">
 * 	<CommandPalette.Trigger for="palette">Search</CommandPalette.Trigger>
 * </AppShell.Topbar>
 */
AppShell.Topbar = function AppShellTopbar(handle: Handle<AppShell.TopbarProps>) {
	return () => {
		let { menuLabel, collapseLabel, children, mix, ...rest } = handle.props;
		let { collapsed, id, cookieName, cookiePath, sheetBelow } = shellContext(handle);
		let { docked, sheet } = appShellQueries(sheetBelow);
		let sidebarId = `${id}-sidebar`;

		return (
			<header
				data-slot="app-shell-topbar"
				{...rest}
				mix={mergeMix(
					[
						raw({
							position: "sticky",
							insetBlockStart: "0",
							zIndex: "3",
							display: "flex",
							alignItems: "center",
							gap: "0.5rem",
							blockSize: "var(--ui-app-header-height, 3.5rem)",
							boxSizing: "border-box",
							paddingInline: "0.75rem",
							borderBlockEnd: "1px solid var(--ui-neutral-border)",
						}),
						bg(),
						media(docked, raw({ paddingInline: "1rem" })),
					],
					mix,
				)}
			>
				<span
					data-slot="app-shell-menu"
					mix={[
						media(sheet, raw({ display: "inline-flex" })),
						media(docked, raw({ display: "none" })),
					]}
				>
					<Button
						type="button"
						variant="ghost"
						color="neutral"
						size="sm"
						popovertarget={sidebarId}
						aria-label={menuLabel}
					>
						<MenuIcon size={16} aria-hidden="true" />
					</Button>
				</span>
				<AppShellToggle
					collapsed={collapsed}
					label={collapseLabel}
					cookieName={cookieName}
					cookiePath={cookiePath}
					sidebarId={sidebarId}
					sheetBelow={sheetBelow}
				/>
				<div
					data-slot="app-shell-topbar-content"
					mix={[
						raw({
							display: "flex",
							alignItems: "center",
							gap: "0.5rem",
							flex: "1 1 auto",
							minInlineSize: "0",
						}),
					]}
				>
					{children}
				</div>
			</header>
		);
	};
};

/**
 * The screen in a `<main>` the skip link lands on, padded by `--ui-app-gutter`, which a sticky
 * page header reads to span the card.
 *
 * @param handle Runtime handle carrying the main's props.
 * @returns The render function producing the main landmark.
 * @example <AppShell.Main documentTitle="Invoices — Acme"><InvoiceList /></AppShell.Main>
 */
AppShell.Main = function AppShellMain(handle: Handle<AppShell.MainProps>) {
	return () => {
		let { documentTitle, mix, ...rest } = handle.props;
		let { id, fill, sheetBelow } = shellContext(handle);
		let { docked } = appShellQueries(sheetBelow);

		return (
			<main
				id={`${id}-main`}
				data-title={documentTitle}
				tabIndex={-1}
				{...rest}
				data-slot="app-shell-main"
				mix={mergeMix(
					[
						raw({
							"--ui-app-gutter": "var(--ui-app-content-padding, 1rem)",
							display: "block",
							minInlineSize: "0",
							padding: "var(--ui-app-gutter)",
							outline: "none",
						}),
						media(docked, raw({ "--ui-app-gutter": "var(--ui-app-content-padding, 1.5rem)" })),
						fill
							? media(
									docked,
									raw({
										display: "flex",
										flexDirection: "column",
										flex: "1 1 0",
										minBlockSize: "0",
									}),
								)
							: [],
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * Renders a titled group of rows. The title is a plain label, and in the rail it becomes a
 * hairline so groups stay apart while every icon keeps its place.
 *
 * @param handle Runtime handle carrying the group's props.
 * @returns The render function producing the group's markup.
 * @example
 * <AppShell.Group title="Settings"><AppShell.Item … /></AppShell.Group>
 */
AppShell.Group = function AppShellGroup(handle: Handle<AppShell.GroupProps>) {
	return () => {
		let { title, children, mix, ...rest } = handle.props;
		let titleId = `${handle.id}-title`;

		return (
			<div
				{...rest}
				role="group"
				aria-labelledby={title ? titleId : undefined}
				data-slot="app-shell-group"
				mix={mergeMix([raw({ display: "flex", flexDirection: "column", gap: "0.125rem" })], mix)}
			>
				{title ? (
					<span
						id={titleId}
						data-slot="app-shell-group-title"
						mix={[
							raw({
								position: "relative",
								display: "flex",
								alignItems: "center",
								blockSize: "1.75rem",
								paddingInline: "0.625rem",
								fontSize: "0.75rem",
								whiteSpace: "nowrap",
							}),
							fg("neutral.muted"),
							weight("medium"),
							media(DOCKED, [
								raw({ transition: `color ${EASE}` }),
								when(`${RAIL_SIDEBAR} &`, raw({ color: "transparent" })),
								when(
									"&::after",
									raw({
										content: '""',
										position: "absolute",
										insetInline: "0.625rem",
										insetBlockStart: "50%",
										borderBlockStart: "1px solid var(--ui-neutral-border)",
										opacity: "0",
										transition: `opacity ${EASE}`,
									}),
								),
								when(`${RAIL_SIDEBAR} &::after`, raw({ opacity: "1" })),
							]),
						]}
					>
						{title}
					</span>
				) : null}
				<ul
					mix={[
						raw({
							listStyle: "none",
							margin: "0",
							padding: "0",
							display: "flex",
							flexDirection: "column",
							gap: "0.125rem",
						}),
					]}
				>
					{children}
				</ul>
			</div>
		);
	};
};

/**
 * Renders one row: a 16px icon at reduced ink, the label, and an optional count pill. The
 * current page carries `aria-current="page"`; `active` marks a parent on its child routes. In the
 * rail the label fades out, the count becomes a dot on the icon and, without peek, a tooltip names it.
 *
 * @param handle Runtime handle carrying the row's props.
 * @returns The render function producing the row's markup.
 * @example
 * <AppShell.Item href="/monitors" icon={<ActivityIcon />} label="Monitors" count={2} countTone="danger" countLabel="2 down" active />
 */
AppShell.Item = function AppShellItem(handle: Handle<AppShell.ItemProps>) {
	return () => {
		let {
			href,
			icon,
			label,
			count,
			countLabel,
			countTone = DEFAULT_COUNT_TONE,
			unread = false,
			current = false,
			active = false,
			children: _children,
			mix,
			...rest
		} = handle.props;
		let marked = current || active;
		let hasCount = count !== undefined && count > 0;

		return (
			<li data-slot="app-shell-item" mix={[raw({ display: "block" })]}>
				<a
					{...rest}
					href={href}
					aria-current={current ? "page" : rest["aria-current"]}
					data-current={marked ? "" : undefined}
					data-unread={unread ? "" : undefined}
					mix={mergeMix(
						[navRow(), raw({ anchorName: "--ui-app-nav-row", anchorScope: "--ui-app-nav-row" })],
						mix,
					)}
				>
					{icon ? (
						<span data-slot="app-shell-icon" aria-hidden="true" mix={[navIcon()]}>
							{icon}
						</span>
					) : null}
					<span
						data-app-shell-label
						mix={[truncate(), raw({ flex: "1 1 auto", minInlineSize: "0" })]}
					>
						{label}
					</span>
					{hasCount ? (
						<span
							data-slot="app-shell-count"
							data-tone={countTone}
							mix={[
								raw({
									flexShrink: "0",
									minInlineSize: "1.25rem",
									paddingInline: "0.375rem",
									borderRadius: "0.3125rem",
									fontSize: "0.75rem",
									lineHeight: "1.25rem",
									textAlign: "center",
									boxSizing: "border-box",
								}),
								weight("semibold"),
								tabularNums(),
								countToneMixins(),
								media(DOCKED, [
									when(
										`${RAIL_SIDEBAR} &`,
										raw({
											position: "absolute",
											insetBlockStart: "0.25rem",
											insetInlineStart: "1.375rem",
											minInlineSize: "0",
											inlineSize: "0.5rem",
											blockSize: "0.5rem",
											padding: "0",
											borderRadius: "999px",
											fontSize: "0",
											lineHeight: "0",
											boxShadow: "0 0 0 2px var(--ui-neutral-bg-tint)",
										}),
									),
								]),
							]}
						>
							{countLabel ? (
								<>
									<span aria-hidden="true">{count}</span>
									<span mix={[visuallyHidden()]}>{countLabel}</span>
								</>
							) : (
								count
							)}
						</span>
					) : null}
					<span
						data-slot="app-shell-tooltip"
						aria-hidden="true"
						mix={[
							hidden(),
							supports(
								"(anchor-name: --a)",
								media(DOCKED, [
									when(
										`${RAIL_SIDEBAR} a:is(:hover, :focus-visible) > &`,
										raw({
											display: "block",
											position: "fixed",
											positionAnchor: "--ui-app-nav-row",
											positionArea: "center right",
											marginInlineStart: "0.5rem",
											paddingBlock: "0.25rem",
											paddingInline: "0.5rem",
											borderRadius: "0.375rem",
											fontSize: "0.75rem",
											whiteSpace: "nowrap",
											pointerEvents: "none",
											zIndex: "20",
											backgroundColor: "var(--ui-neutral-fg-emphasis, CanvasText)",
											color: "var(--ui-bg, Canvas)",
										}),
									),
								]),
							),
						]}
					>
						{label}
					</span>
				</a>
			</li>
		);
	};
};

/**
 * Renders the back row of a swapped panel ("‹ Settings"), drawn by the server in place of the
 * app's nav. With the toggle island loaded, Esc follows it unless a field, menu or dialog owns Esc.
 *
 * @param handle Runtime handle carrying the row's props.
 * @returns The render function producing the row's markup.
 * @example
 * <AppShell.Back href="/monitors" label="Settings" />
 */
AppShell.Back = function AppShellBack(handle: Handle<AppShell.BackProps>) {
	return () => {
		let { href, label, children: _children, mix, ...rest } = handle.props;
		return (
			<a
				{...rest}
				href={href}
				data-app-shell-back
				aria-keyshortcuts="Escape"
				mix={mergeMix([navRow(), fg("neutral.emphasis"), weight("semibold")], mix)}
			>
				<span aria-hidden="true" mix={[navIcon(), raw({ opacity: "1" })]}>
					<ChevronLeftIcon size={16} mix={[mirrorInRtl()]} />
				</span>
				<span data-app-shell-label mix={[truncate()]}>
					{label}
				</span>
			</a>
		);
	};
};

/**
 * Renders a switcher or account row: a 24px avatar, a name and an optional detail line. With
 * `commandfor` or `popovertarget` it is a menu button with an up-down chevron that opens that
 * `Menu` from the column and the rail alike; without either it is static, unfocusable content.
 *
 * @param handle Runtime handle carrying the row's props.
 * @returns The render function producing the row's markup.
 * @example
 * <AppShell.Identity avatar={<Logo />} name="Acme Ops" detail="Pro plan" commandfor="workspaces" command="toggle-popover" />
 * <Menu id="workspaces" aria-label="Workspace"><Menu.Item href="/workspaces">Switch workspace</Menu.Item></Menu>
 * @example
 * <AppShell.Identity avatar={<Avatar />} name="Ada Lovelace" detail="ada@acme.dev" />
 */
AppShell.Identity = function AppShellIdentity(handle: Handle<AppShell.IdentityProps>) {
	return () => {
		let { avatar, name, detail, chevron = true, mix, ...rest } = handle.props;
		let content = (
			<>
				<span
					aria-hidden="true"
					mix={[
						raw({
							display: "inline-flex",
							flexShrink: "0",
							inlineSize: "1.5rem",
							blockSize: "1.5rem",
							alignItems: "center",
							justifyContent: "center",
							overflow: "hidden",
							borderRadius: "0.375rem",
							"--ui-image-placeholder-size-sm": "1.5rem",
							"--ui-image-placeholder-size-md": "1.5rem",
							"--ui-image-placeholder-size-lg": "1.5rem",
						}),
						when("& > *", raw({ maxInlineSize: "100%", maxBlockSize: "100%" })),
						when("& > img", raw({ inlineSize: "100%", blockSize: "100%", objectFit: "cover" })),
					]}
				>
					{avatar}
				</span>
				<span
					data-app-shell-label
					mix={[
						raw({ display: "flex", flexDirection: "column", flex: "1 1 auto", minInlineSize: "0" }),
					]}
				>
					<span mix={[truncate(), text("sm"), weight("medium"), fg("neutral.emphasis")]}>
						{name}
					</span>
					{detail ? (
						<span mix={[truncate(), raw({ fontSize: "0.75rem" }), fg("neutral.muted")]}>
							{detail}
						</span>
					) : null}
				</span>
			</>
		);

		if (rest.commandfor === undefined && rest.popovertarget === undefined) {
			let {
				command: _command,
				popovertargetaction: _action,
				disabled: _disabled,
				type: _type,
				value: _value,
				form: _form,
				...shared
			} = rest;
			/** What a row shares with a `<div>`: its global attributes, data-* and event props. */
			let divProps = shared as Omit<TagProps<"div">, "children">;
			let divMix = mix as TagProps<"div">["mix"];
			return (
				<div
					{...divProps}
					data-slot="app-shell-identity"
					mix={mergeMix([identityRow(), raw({ cursor: "default" })], divMix)}
				>
					{content}
				</div>
			);
		}

		return (
			<button
				type="button"
				aria-haspopup="menu"
				{...rest}
				data-slot="app-shell-identity"
				mix={mergeMix(
					[
						identityRow(),
						raw({ cursor: "pointer" }),
						hover(bg("neutral.bg-tint-hover")),
						focusVisible(outline({ color: "brand.ring", offset: -2 })),
					],
					mix,
				)}
			>
				{content}
				{chevron ? (
					<span
						data-app-shell-label
						aria-hidden="true"
						mix={[raw({ display: "inline-flex", flexShrink: "0" }), fg("neutral.muted")]}
					>
						<ChevronsUpDownIcon size={14} />
					</span>
				) : null}
			</button>
		);
	};
};

/** An identity row's box, shared by its static and menu-button forms. */
function identityRow() {
	return [
		raw({
			display: "flex",
			alignItems: "center",
			gap: "0.5rem",
			inlineSize: "100%",
			minBlockSize: "2.5rem",
			padding: "0.375rem",
			border: "0",
			borderRadius: "0.5rem",
			background: "transparent",
			color: "inherit",
			font: "inherit",
			textAlign: "start",
			boxSizing: "border-box",
			overflow: "hidden",
		}),
	];
}

/**
 * A nav row's box: 32px, 14px text, quiet until hovered, and marked when current or active by a
 * soft fill or, under `indicator="pill"`, a 2px pill on the leading edge. The focus ring sits
 * inside the row so the nav's scroll box never clips it.
 */
function navRow() {
	return [
		raw({
			position: "relative",
			display: "flex",
			alignItems: "center",
			gap: "0.5rem",
			blockSize: "var(--ui-app-nav-row-size, 2rem)",
			paddingInline: "0.625rem",
			borderRadius: "0.375rem",
			textDecoration: "none",
			whiteSpace: "nowrap",
			boxSizing: "border-box",
			transition: "background-color 150ms ease-out, color 150ms ease-out",
		}),
		text("sm"),
		fg("neutral"),
		hover([bg("neutral.bg-tint-hover"), fg("neutral.emphasis")]),
		focusVisible(outline({ color: "brand.ring", offset: -2 })),
		when("&[data-unread]", [weight("semibold"), fg("neutral.emphasis")]),
		when('[data-indicator="fill"] &[data-current]', [
			bg("neutral.bg-tint-pressed"),
			fg("neutral.emphasis"),
			weight("medium"),
		]),
		when('[data-indicator="pill"] &[data-current]', [fg("neutral.emphasis"), weight("medium")]),
		when(
			'[data-indicator="pill"] &[data-current]::before',
			raw({
				content: '""',
				position: "absolute",
				insetInlineStart: "0",
				insetBlock: "0.375rem",
				inlineSize: "2px",
				borderRadius: "2px",
				backgroundColor: "var(--ui-brand-bg-solid)",
			}),
		),
		media("(prefers-reduced-motion: reduce)", raw({ transition: "none" })),
	];
}

/** A row's icon box: 16px at reduced ink, full ink on the current row, so labels carry meaning. */
function navIcon() {
	return [
		raw({
			display: "inline-flex",
			flexShrink: "0",
			inlineSize: "1rem",
			blockSize: "1rem",
			alignItems: "center",
			justifyContent: "center",
			opacity: "0.6",
		}),
		when("[data-current] > &, a:hover > &", raw({ opacity: "1" })),
		when("& > svg", raw({ inlineSize: "1rem", blockSize: "1rem" })),
	];
}

/** The count pill's colours: a soft tally for `neutral`, a solid pill for every other tone. */
function countToneMixins() {
	return [
		when('&[data-tone="neutral"]', [bg("neutral.bg-tint-pressed"), fg("neutral.emphasis")]),
		when('&[data-tone="brand"]', [bg("brand.solid"), fg("brand.onSolid")]),
		when('&[data-tone="success"]', [bg("success.solid"), fg("success.onSolid")]),
		when('&[data-tone="warning"]', [bg("warning.solid"), fg("warning.onSolid")]),
		when('&[data-tone="danger"]', [bg("danger.solid"), fg("danger.onSolid")]),
	];
}
