/**
 * `sidebar | list | detail` on one screen, built on Resizable: the selected record lives in
 * the URL, the split and collapsed panes persist in a cookie, the sidebar becomes a sheet
 * below 64rem and one pane per route shows below 48rem. Without a sidebar it is list + detail.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EntryComponent, Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { Fragment, clientEntry } from "@remix-run/component";
import { ArrowLeftIcon, PanelLeftIcon, PanelRightIcon } from "@sdxc/icons";
import { bg, border, fg, outline } from "@sdxc/u/color";
import { rounded, transition } from "@sdxc/u/effects";
import { cursor, pseudoContent, raw, touchAction, userSelect, mergeMix } from "@sdxc/u/general";
import { container, flex, gap, inlineFlex, items, justify, relative, shrink } from "@sdxc/u/layout";
import { bs, is, m, p, pi } from "@sdxc/u/size";
import { before, focusVisible, hover, when } from "@sdxc/u/state";
import { text, weight } from "@sdxc/u/typography";

import { hitArea } from "../styles/hit-area.js";
import { mirrorInRtl } from "../styles/mirror-in-rtl.js";

import type { SplitViewKeyScope } from "./mixins/split-view.js";
import type { SplitViewLayout, SplitViewPane } from "./utils/split-view-layout.js";

import { ResizeSession } from "./behaviors/resize-session.js";
import { resizeHandle } from "./mixins/resize-handle.js";
import { splitViewHandle, splitViewKeys, splitViewToggle } from "./mixins/split-view.js";
import { Resizable } from "./resizable.js";
import { SPLIT_VIEW_COOKIE } from "./utils/split-view-layout.js";

export { SPLIT_VIEW_ITEM_ATTRIBUTE } from "./mixins/split-view.js";
export {
	SPLIT_VIEW_COOKIE,
	parseSplitViewLayout,
	readSplitViewLayout,
	serializeSplitViewLayout,
} from "./utils/split-view-layout.js";

/** Container the view names; every pane's layout answers its width. */
const CONTAINER = "ui-split-view" as const;

/** The pane a narrow view shows when `active` is left unset. */
const DEFAULT_ACTIVE: SplitView.Pane = "list";

/** Where j/k answer when `keys` is left unset. */
const DEFAULT_KEY_SCOPE: SplitViewKeyScope = "page";

/** Below this container width the sidebar is a sheet. */
const SHEET_QUERY = `@container ${CONTAINER} (width < 64rem)` as const;

/** From this container width the sidebar is a pane beside the list. */
const WIDE_QUERY = `@container ${CONTAINER} (width >= 64rem)` as const;

/** Below this container width the view shows one pane per route. */
const SINGLE_QUERY = `@container ${CONTAINER} (width < 48rem)` as const;

/** Builds the selector matching a pane while the view carries `attribute`. */
function whileRoot<Attribute extends string>(
	attribute: Attribute,
): `:where([data-split-view]${Attribute}) > [data-resizable-group] > &` {
	return `:where([data-split-view]${attribute}) > [data-resizable-group] > &`;
}

/** Selects a sidebar's rail by the marker the sidebar owns. */
const RAIL = "[data-split-rail]";

/**
 * Prop types for {@link SplitView} and its parts.
 */
export namespace SplitView {
	/** A pane of the view. */
	export type Pane = SplitViewPane;

	/** The remembered layout {@link readSplitViewLayout} reads from the request's cookie. */
	export type Layout = SplitViewLayout;

	/** Every native `<div>` attribute, plus how the panes are laid out; its children are the panes. */
	export interface Props extends Omit<TagProps<"div">, "id"> {
		/** The view's id; its panes take `${id}-sidebar`, `${id}-list` and `${id}-detail`. */
		id: string;
		/**
		 * The pane this route shows below 48rem.
		 *
		 * @default "list"
		 */
		active?: Pane;
		/** The named frame the back link loads into (`data-rmx-target`), for a view inside one. */
		frame?: string;
		/** The remembered split, from {@link readSplitViewLayout}. */
		layout?: Layout;
		/**
		 * The cookie the layout persists in; give each view on a site its own.
		 *
		 * @default "ui-split-view"
		 */
		cookie?: string;
		/** The path the layout cookie is sent under, such as one app's own prefix. @default "/" */
		cookiePath?: string;
		/**
		 * Where j/k answer: `"page"` anywhere, `"view"` only while focus is inside the view.
		 *
		 * @default "page"
		 */
		keys?: SplitViewKeyScope;
		/**
		 * What the list's scroll offset is remembered by across loads. Give every page showing
		 * one list the same key, such as the section's path, so moving between its records
		 * keeps the list where it was.
		 *
		 * @default location.pathname
		 */
		scrollKey?: string;
	}

	/** What the view shares with its panes. */
	export interface Context {
		id: string;
		frame?: string;
		layout?: Layout;
	}

	/** Props accepted by {@link SplitView.Sidebar}; its children are its content and a rail. */
	export interface SidebarProps {
		/** The divider's accessible name, such as "Resize folders". */
		resizeLabel: string;
		children?: RemixNode;
	}

	/** Every native `<div>` attribute; holds what the sidebar shows collapsed, such as its icons. */
	export interface RailProps extends TagProps<"div"> {}

	/** Props accepted by {@link SplitView.List}; its children are the records, each link carrying `data-split-view-item`. */
	export interface ListProps {
		/** The divider's accessible name, such as "Resize conversations". */
		resizeLabel: string;
		children?: RemixNode;
	}

	/** Props accepted by {@link SplitView.Detail}; its children are the selected record or a {@link SplitView.Empty}. */
	export interface DetailProps {
		children?: RemixNode;
	}

	/** Every native `<a>` attribute; `href` is the list's URL, its text the list's name. */
	export type BackProps = TagProps<"a">;

	/** Every native `<div>` attribute; holds what the detail shows while nothing is selected. */
	export interface EmptyProps extends TagProps<"div"> {}
}

/**
 * Props {@link SplitViewHandle} serializes into the page for hydration, which is why they
 * are a `type`: `SerializableProps` rejects an interface.
 */
export type SplitViewHandleProps = {
	/** The pane before the divider, which Enter collapses. */
	pane: "sidebar" | "list";
	/** The divider's accessible name. */
	label: string;
	/** Ids of the panes on either side. */
	controls: string;
};

/**
 * A divider between two panes as an island: drag or ←/→ to resize, Enter to collapse the
 * pane before it; the settled layout is written to the view's cookie. Loads from
 * `@sdxc/ui/app/split-view#SplitViewHandle`; until then the panes keep their layout.
 *
 * @example <SplitViewHandle pane="list" label="Resize conversations" controls="inbox-list inbox-detail" />
 */
export const SplitViewHandle: EntryComponent<SplitViewHandleProps> = clientEntry(
	"@sdxc/ui/app/split-view#SplitViewHandle",
	function SplitViewHandle(handle) {
		let session = new ResizeSession();

		return () => {
			let { pane, label, controls } = handle.props;
			return (
				<div
					role="separator"
					tabIndex={0}
					aria-orientation="vertical"
					aria-label={label}
					aria-controls={controls}
					aria-keyshortcuts="ArrowLeft ArrowRight Enter"
					data-resizable-handle
					data-pane={pane}
					mix={[
						splitViewHandle(pane),
						resizeHandle("horizontal", session),
						relative(),
						flex(),
						shrink(0),
						items("center"),
						justify("center"),
						userSelect(),
						touchAction(),
						cursor("col-resize"),
						before(pseudoContent('""')),
						before([bs("full"), is("1px")]),
						when("&::before", bg("neutral.border")),
						hover(when("&::before", bg("neutral.strong"))),
						when("&[data-resizing]::before", bg("brand.solid")),
						focusVisible(when("&::before", [bg("brand.solid"), raw({ inlineSize: "2px" })])),
						outline("none"),
						hitArea(),
						raw(
							pane === "sidebar"
								? {
										flex: "0 0 1px",
										zIndex: 1,
										[whileRoot('[data-collapsed~="sidebar"]')]: { display: "none" },
										":popover-open + &": { display: "none" },
										[SHEET_QUERY]: { display: "none" },
									}
								: {
										flex: "0 0 1px",
										zIndex: 1,
										[whileRoot('[data-collapsed~="list"]')]: { display: "none" },
										[whileRoot('[data-collapsed~="detail"]')]: { display: "none" },
										[SINGLE_QUERY]: { display: "none" },
									},
						),
					]}
				/>
			);
		};
	},
);

/**
 * Props {@link SplitViewToggle} serializes into the page for hydration, which is why they
 * are a `type`: `SerializableProps` rejects an interface.
 */
export type SplitViewToggleProps = {
	/** The split view's id. */
	viewId: string;
	/** The pane the button collapses and restores. */
	pane: SplitViewPane;
	/** The button's accessible name, such as "Toggle folders". */
	label: string;
	/** Whether the pane renders collapsed, from the remembered layout. */
	collapsed?: boolean;
};

/**
 * A button collapsing or restoring one pane, placed anywhere in the app's own headers.
 * For the sidebar below 64rem it opens the sidebar as a sheet instead, through the
 * Popover API, which also works before the island loads from
 * `@sdxc/ui/app/split-view#SplitViewToggle`.
 *
 * @example <SplitViewToggle viewId="inbox" pane="sidebar" label="Toggle folders" />
 */
export const SplitViewToggle: EntryComponent<SplitViewToggleProps> = clientEntry(
	"@sdxc/ui/app/split-view#SplitViewToggle",
	function SplitViewToggle(handle) {
		return () => {
			let { viewId, pane, label, collapsed } = handle.props;
			let Icon = pane === "detail" ? PanelRightIcon : PanelLeftIcon;

			return (
				<button
					type="button"
					aria-label={label}
					title={label}
					aria-expanded={collapsed ? "false" : "true"}
					aria-controls={`${viewId}-${pane}`}
					popovertarget={pane === "sidebar" ? `${viewId}-sidebar` : undefined}
					data-split-view-toggle={viewId}
					data-pane={pane}
					mix={[
						splitViewToggle(viewId, pane),
						inlineFlex(),
						items("center"),
						justify("center"),
						shrink(0),
						is("2rem"),
						bs("2rem"),
						rounded("md"),
						border({ color: "transparent", width: 0 }),
						bg("transparent"),
						fg("neutral.muted"),
						cursor("pointer"),
						transition("color, background-color"),
						hover([fg("neutral.emphasis"), bg("neutral.tint")]),
						focusVisible(outline({ color: "brand.ring", width: 2, offset: -2 })),
					]}
				>
					<Icon size={16} aria-hidden="true" mix={[mirrorInRtl()]} />
				</button>
			);
		};
	},
);

/**
 * Props {@link SplitViewKeys} serializes into the page for hydration, which is why they
 * are a `type`: `SerializableProps` rejects an interface.
 */
export type SplitViewKeysProps = {
	/** The list pane's id. */
	listId: string;
	/** The sidebar pane's id, when the view has one. */
	sidebarId?: string;
	/** Where j/k answer. */
	keys?: SplitViewKeyScope;
	/** What the list's scroll offset is remembered by; the pathname when omitted. */
	scrollKey?: string;
};

/**
 * The view's keys as an island with no visible markup: j/k step through the list's
 * `data-split-view-item` links, the list keeps its scroll across loads (per `scrollKey`, else
 * per pathname), and following a
 * link closes the sidebar sheet. Loads from `@sdxc/ui/app/split-view#SplitViewKeys`.
 *
 * @example <SplitViewKeys listId="inbox-list" />
 */
export const SplitViewKeys: EntryComponent<SplitViewKeysProps> = clientEntry(
	"@sdxc/ui/app/split-view#SplitViewKeys",
	function SplitViewKeys(handle) {
		return () => {
			let { listId, sidebarId, keys, scrollKey } = handle.props;
			return (
				<span
					hidden
					mix={[splitViewKeys(listId, sidebarId, keys ?? DEFAULT_KEY_SCOPE, scrollKey)]}
				/>
			);
		};
	},
);

/** The view's settings, or the defaults for a pane rendered alone. */
function viewContext(handle: Pick<Handle, "context">): SplitView.Context {
	return (handle.context.get(SplitView) as SplitView.Context | undefined) ?? { id: "split-view" };
}

/**
 * Renders the view around the panes it is given, in the order written: a
 * {@link SplitView.Sidebar}, a {@link SplitView.List} and a {@link SplitView.Detail}. From 64rem
 * the panes sit side by side; below it the sidebar is a sheet opened by a
 * {@link SplitViewToggle}; below 48rem only the `active` pane shows.
 *
 * @param handle Runtime handle carrying the root `<div>`'s props.
 * @returns The render function producing the view's markup.
 * @example
 * <SplitView id="inbox" active={selected ? "detail" : "list"} layout={readSplitViewLayout(request.headers.get("Cookie"))}>
 * 	<SplitView.Sidebar resizeLabel="Resize folders"><FolderNav /></SplitView.Sidebar>
 * 	<SplitView.List resizeLabel="Resize conversations"><ConversationList /></SplitView.List>
 * 	<SplitView.Detail>
 * 		<SplitView.Back href="/inbox">Inbox</SplitView.Back>
 * 		{selected ? <Conversation id={selected} /> : <SplitView.Empty>No conversation selected</SplitView.Empty>}
 * 	</SplitView.Detail>
 * </SplitView>
 */
export function SplitView(handle: Handle<SplitView.Props, SplitView.Context>) {
	return () => {
		let {
			id,
			active = DEFAULT_ACTIVE,
			frame,
			layout,
			cookie,
			cookiePath,
			keys,
			scrollKey,
			children,
			mix,
			...rest
		} = handle.props;
		handle.context.set({ id, frame, layout });

		return (
			<div
				id={id}
				data-split-view
				data-slot="split-view"
				data-cookie={cookie ?? SPLIT_VIEW_COOKIE}
				data-cookie-path={cookiePath}
				data-collapsed={(layout?.collapsed ?? []).join(" ")}
				data-active={active}
				{...rest}
				mix={mergeMix(
					[container(CONTAINER), is("full"), bs("full"), raw({ minBlockSize: 0 })],
					mix,
				)}
			>
				<Resizable
					data-resizable-group
					mix={[
						bs("full"),
						rounded("none"),
						border({ color: "transparent", width: 0 }),
						bg("transparent"),
					]}
				>
					{children}
				</Resizable>
				<SplitViewKeys
					listId={`${id}-list`}
					sidebarId={`${id}-sidebar`}
					keys={keys}
					scrollKey={scrollKey}
				/>
			</div>
		);
	};
}

/**
 * The list pane and the divider after it: the records, each link carrying
 * `data-split-view-item`, scrolling on their own at the remembered width.
 *
 * @param handle Runtime handle carrying the pane's props.
 * @returns The render function producing the pane and its divider.
 * @example <SplitView.List resizeLabel="Resize conversations"><ConversationList /></SplitView.List>
 */
SplitView.List = function SplitViewList(handle: Handle<SplitView.ListProps>) {
	return () => {
		let { resizeLabel, children } = handle.props;
		let { id, layout } = viewContext(handle);
		return (
			<>
				<Resizable.Panel
					id={`${id}-list`}
					data-pane="list"
					data-resizable-panel
					data-resizable-min="15"
					data-resizable-max="60"
					defaultSize={layout?.list}
					mix={[
						raw({
							flex: "0 0 var(--ui-resizable-panel-size, var(--ui-app-list-width, 20rem))",
							minInlineSize: "min(16rem, 40%)",
							maxInlineSize: "none",
							overscrollBehavior: "contain",
							[whileRoot('[data-collapsed~="list"]')]: { display: "none" },
							[whileRoot('[data-collapsed~="detail"]')]: { flex: "1 1 auto" },
							[SINGLE_QUERY]: {
								display: "none",
								flex: "1 1 auto",
								[whileRoot('[data-active="list"]')]: { display: "block" },
							},
						}),
					]}
				>
					{children}
				</Resizable.Panel>
				<SplitViewHandle pane="list" label={resizeLabel} controls={`${id}-list ${id}-detail`} />
			</>
		);
	};
};

/**
 * The detail pane: the selected record, or a {@link SplitView.Empty} while none is selected,
 * under a {@link SplitView.Back} link that shows below 48rem.
 *
 * @param handle Runtime handle carrying the pane's props.
 * @returns The render function producing the pane.
 * @example <SplitView.Detail><Conversation id={selected} /></SplitView.Detail>
 */
SplitView.Detail = function SplitViewDetail(handle: Handle<SplitView.DetailProps>) {
	return () => {
		let { id } = viewContext(handle);
		return (
			<Resizable.Panel
				id={`${id}-detail`}
				data-pane="detail"
				data-resizable-panel
				mix={[
					raw({
						display: "flex",
						flexDirection: "column",
						flex: "1 1 0",
						minInlineSize: 0,
						maxInlineSize: "none",
						[whileRoot('[data-collapsed~="detail"]')]: { display: "none" },
						[SINGLE_QUERY]: {
							display: "none",
							[whileRoot('[data-active="detail"]')]: { display: "flex" },
						},
					}),
				]}
			>
				{handle.props.children}
			</Resizable.Panel>
		);
	};
};

/**
 * The detail's link back to the list, shown below 48rem where the list and the detail are
 * separate routes.
 *
 * @param handle Runtime handle carrying the link's props.
 * @returns The render function producing the link.
 * @example <SplitView.Back href="/inbox">Inbox</SplitView.Back>
 */
SplitView.Back = function SplitViewBack(handle: Handle<SplitView.BackProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let { frame } = viewContext(handle);
		return (
			<a
				data-rmx-target={frame}
				data-slot="split-view-back"
				{...rest}
				mix={mergeMix(
					[
						inlineFlex(),
						items("center"),
						gap(1.5),
						m(2),
						pi(2),
						bs("2rem"),
						raw({ alignSelf: "start" }),
						rounded("md"),
						text("sm"),
						weight("medium"),
						fg("neutral.muted"),
						hover([fg("neutral.emphasis"), bg("neutral.tint")]),
						focusVisible(outline({ color: "brand.ring", width: 2, offset: -2 })),
						raw({ display: "none", [SINGLE_QUERY]: { display: "inline-flex" } }),
					],
					mix,
				)}
			>
				<ArrowLeftIcon size={16} aria-hidden="true" mix={[mirrorInRtl()]} />
				{children}
			</a>
		);
	};
};

/**
 * What the detail shows while nothing is selected, centred in muted text.
 *
 * @param handle Runtime handle carrying the box's props.
 * @returns The render function producing the empty state.
 * @example <SplitView.Empty>Pick a conversation to read it here.</SplitView.Empty>
 */
SplitView.Empty = function SplitViewEmpty(handle: Handle<SplitView.EmptyProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="split-view-empty"
				{...rest}
				mix={mergeMix(
					[
						flex(),
						items("center"),
						justify("center"),
						p(6),
						fg("neutral.muted"),
						text("sm"),
						raw({ flex: "1 1 auto", textAlign: "center" }),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * What the sidebar shows collapsed to its rail, such as its icons alone; the rest of the
 * sidebar's content hides while it is a rail.
 *
 * @param handle Runtime handle carrying the box's props.
 * @returns The render function producing the rail.
 * @example <SplitView.Rail><FolderIcons /></SplitView.Rail>
 */
SplitView.Rail = function SplitViewRail(handle: Handle<SplitView.RailProps>) {
	return () => <div data-slot="split-view-rail" {...handle.props} data-split-rail />;
};

/**
 * The sidebar pane and the divider after it: a column from 64rem that snaps to
 * `--ui-app-rail-width` when collapsed, showing its {@link SplitView.Rail} there behind a rule, and a
 * `popover` sheet `--ui-app-sheet-width` wide below it, which a {@link SplitViewToggle} opens.
 *
 * @param handle Runtime handle carrying the pane's props.
 * @returns The render function producing the pane and its divider.
 * @example <SplitView.Sidebar resizeLabel="Resize folders"><FolderNav /><SplitView.Rail><FolderIcons /></SplitView.Rail></SplitView.Sidebar>
 */
SplitView.Sidebar = function SplitViewSidebar(handle: Handle<SplitView.SidebarProps>) {
	return () => {
		let { resizeLabel, children } = handle.props;
		let { id, layout } = viewContext(handle);
		let nodes = flattenParts(children);
		let rail = nodes.filter((node) => isElementOf(node, SplitView.Rail));
		let full = nodes.filter((node) => !isElementOf(node, SplitView.Rail));
		let hasRail = rail.length > 0;

		return (
			<>
				<Resizable.Panel
					id={`${id}-sidebar`}
					popover="auto"
					data-pane="sidebar"
					data-resizable-panel
					data-resizable-min="10"
					data-resizable-max="35"
					defaultSize={layout?.sidebar}
					mix={[
						raw({
							display: "flex",
							flexDirection: "column",
							position: "static",
							inset: "auto",
							margin: 0,
							padding: 0,
							border: 0,
							color: "inherit",
							background: "transparent",
							blockSize: "auto",
							inlineSize: "auto",
							flex: "0 0 var(--ui-resizable-panel-size, var(--ui-app-sidebar-width, 16rem))",
							minInlineSize: "min(12rem, 30%)",
							maxInlineSize: "none",
							maxBlockSize: "none",
							[`& > ${RAIL}`]: { display: "none" },
							[whileRoot('[data-collapsed~="sidebar"]')]: {
								flexBasis: "var(--ui-app-rail-width, 3.25rem)",
								minInlineSize: 0,
								overflow: "hidden",
							},
							':where([data-split-view][data-collapsed~="sidebar"]) > [data-resizable-group] > & > [data-split-full]':
								hasRail ? { display: "none" } : {},
							':where([data-split-view][data-collapsed~="sidebar"]) > [data-resizable-group] > & > [data-split-rail]':
								{
									display: "block",
								},
							/**
							 * The browser lifts an open popover out of the row, over the list. In a wide view
							 * that is a press the page has yet to hydrate, so the sidebar folds away until
							 * `splitViewKeys()` turns it into the rail.
							 */
							[WIDE_QUERY]: {
								"&:popover-open": { display: "none" },
								[whileRoot('[data-collapsed~="sidebar"]')]: {
									borderInlineEnd: "1px solid var(--ui-neutral-border)",
								},
							},
							[SHEET_QUERY]: {
								"&:not(:popover-open)": { display: "none" },
								"&:popover-open": {
									position: "fixed",
									insetBlock: 0,
									insetInlineStart: 0,
									insetInlineEnd: "auto",
									inlineSize: "min(var(--ui-app-sheet-width, 18rem), calc(100vw - 3rem))",
									minInlineSize: 0,
									blockSize: "100dvh",
									overflow: "auto",
									background: "var(--ui-bg, Canvas)",
									borderInlineEnd: "1px solid var(--ui-neutral-border)",
									boxShadow: "var(--ui-shadow-xl, 0 20px 25px -5px rgb(0 0 0 / 0.1))",
								},
								"&::backdrop": { background: "rgb(0 0 0 / 0.3)" },
								"& > [data-split-full]": { display: "block" },
								"& > [data-split-rail]": { display: "none" },
							},
							[SINGLE_QUERY]: {
								':where([data-split-view][data-active="sidebar"]) > [data-resizable-group] > &:not(:popover-open)':
									{
										display: "flex",
										flex: "1 1 auto",
									},
							},
						}),
					]}
				>
					{hasRail ? (
						<>
							<div data-split-full>{full}</div>
							{rail}
						</>
					) : (
						children
					)}
				</Resizable.Panel>
				<SplitViewHandle pane="sidebar" label={resizeLabel} controls={`${id}-sidebar ${id}-list`} />
			</>
		);
	};
};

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
 * The caller's children as one flat list, through arrays and fragments, so a rail written
 * inside `<>…</>` is found like a direct child.
 *
 * @param node The sidebar's `children`.
 * @returns Every child in document order.
 */
function flattenParts(node: RemixNode): RemixNode[] {
	if (Array.isArray(node)) return node.flatMap((child: RemixNode) => flattenParts(child));
	if (isElementOf(node, Fragment)) return flattenParts(node.props.children as RemixNode);
	return [node];
}
