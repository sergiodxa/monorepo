/**
 * The frame of a document editor as composable parts: a sticky action bar (back, title,
 * actions), a main column held to a ~680px writing measure, and a properties sidebar that
 * becomes a full-screen sheet behind a "Settings" button on a narrow screen.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps } from "@remix-run/component";

import { ArrowLeftIcon, SlidersHorizontalIcon, XIcon } from "@sdxc/icons";
import { bg, borderEdge, fg, outline } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { mergeMix, raw } from "@sdxc/u/general";
import { container, hstack, inlineFlex, items, justify, shrink, vstack } from "@sdxc/u/layout";
import { bs, is, m, minIs, p } from "@sdxc/u/size";
import { hover, when } from "@sdxc/u/state";
import { text, truncate, weight } from "@sdxc/u/typography";

import { Button } from "../components/button.js";
import { mirrorInRtl } from "../styles/mirror-in-rtl.js";

import { SaveShortcut } from "./save-bar.js";

/** Container the layout measures, so the sheet follows the editor's own width. */
const LAYOUT_CONTAINER = "ui-editor-layout";

/** Width at which the sidebar sits beside the writing column. */
const WIDE = `@container ${LAYOUT_CONTAINER} (min-width: 56rem)`;

/** Width below which the sidebar is a sheet. */
const NARROW = `@container ${LAYOUT_CONTAINER} (max-width: 55.999rem)`;

/** Selects the action bar by the marker the layout owns, so a caller's own `data-slot` keeps the layout. */
const BAR = '[data-editor-layout-part="bar"]';

/** Selects the writing column. */
const MAIN = '[data-editor-layout-part="main"]';

/** Selects the properties sidebar. */
const SIDEBAR = '[data-editor-layout-part="sidebar"]';

/**
 * Prop types for {@link EditorLayout} and its parts.
 */
export namespace EditorLayout {
	/** Props accepted by {@link EditorLayout}; its children are the bar, the main column and the sidebar. */
	export interface Props extends TagProps<"div"> {
		/**
		 * The `id` of the document's form, which ⌘S/Ctrl+S submits while focus is in it or in no
		 * other form, saving the way the form's own submit does.
		 */
		form?: string;
	}

	/** What the layout shares with its parts: the ids that tie the toggle and sheet together. */
	export interface Context {
		sidebarId: string;
		sidebarTitleId: string;
	}

	/** Every native `<header>` attribute; holds the back link, the title and the actions. */
	export interface BarProps extends TagProps<"header"> {}

	/** Every native `<a>` attribute; `href` is where the arrow leads, `aria-label` its name, such as "Posts". */
	export type BackProps = TagProps<"a">;

	/** Every native `<h1>` attribute; holds the document's name, such as its title and type. */
	export interface TitleProps extends TagProps<"h1"> {}

	/** Every native `<div>` attribute; holds the save status, the settings toggle, Preview and the primary action. */
	export interface ActionsProps extends TagProps<"div"> {}

	/** Every {@link Button} prop; its text is the button's, such as "Settings". */
	export type SettingsToggleProps = Button.Props;

	/** Every native `<div>` attribute; holds the document's body. */
	export interface MainProps extends TagProps<"div"> {}

	/** Every native `<aside>` attribute; holds the sidebar's header and body. */
	export interface SidebarProps extends Omit<TagProps<"aside">, "id"> {}

	/** Props accepted by {@link EditorLayout.SidebarHeader}; its text is the sheet's heading, such as "Post settings". */
	export interface SidebarHeaderProps extends TagProps<"div"> {
		/** The sheet's close button's name, such as "Close settings". */
		closeLabel: string;
	}

	/** Every native `<div>` attribute; holds the document's properties: status, slug, author, tags. */
	export interface SidebarBodyProps extends TagProps<"div"> {}
}

/**
 * Renders the layout, laying out the parts it is given: the {@link EditorLayout.Bar} across the
 * top, the {@link EditorLayout.Main} writing column and the {@link EditorLayout.Sidebar} beside
 * it from 56rem of width. Narrower, the sidebar is a full-screen sheet that opens with no script.
 *
 * @param handle Runtime handle carrying the layout's props.
 * @returns The render function producing the layout's markup.
 * @example
 * <EditorLayout form="post-form">
 * 	<EditorLayout.Bar>
 * 		<EditorLayout.Back href="/posts" aria-label="Posts" />
 * 		<EditorLayout.Title>Designing a calmer editor</EditorLayout.Title>
 * 		<EditorLayout.Actions>
 * 			<EditorLayout.SettingsToggle>Settings</EditorLayout.SettingsToggle>
 * 			<Button size="sm">Publish</Button>
 * 		</EditorLayout.Actions>
 * 	</EditorLayout.Bar>
 * 	<EditorLayout.Main><PostBody /></EditorLayout.Main>
 * 	<EditorLayout.Sidebar>
 * 		<EditorLayout.SidebarHeader closeLabel="Close settings">Post settings</EditorLayout.SidebarHeader>
 * 		<EditorLayout.SidebarBody><PropertyList>…</PropertyList></EditorLayout.SidebarBody>
 * 	</EditorLayout.Sidebar>
 * </EditorLayout>
 */
export function EditorLayout(handle: Handle<EditorLayout.Props, EditorLayout.Context>) {
	return () => {
		let { form, children, mix, ...rest } = handle.props;
		handle.context.set({
			sidebarId: `${handle.id}-sidebar`,
			sidebarTitleId: `${handle.id}-sidebar-title`,
		});

		return (
			<div
				data-slot="editor-layout"
				{...rest}
				mix={mergeMix([is("100%"), minIs(0), container(LAYOUT_CONTAINER)], mix)}
			>
				<div
					data-slot="editor-area"
					mix={[
						raw({
							display: "grid",
							gridTemplateColumns: "minmax(0, 1fr)",
							[`& > ${BAR}`]: { gridColumn: "1 / -1", gridRow: "1" },
							[`& > ${MAIN}`]: { gridColumn: "1", gridRow: "2" },
						}),
						when(
							WIDE,
							raw({
								[`&:has(> ${SIDEBAR})`]: {
									gridTemplateColumns: "minmax(0, 1fr) var(--ui-editor-sidebar-width, 18rem)",
								},
								[`& > ${SIDEBAR}`]: { gridColumn: "2", gridRow: "2" },
							}),
						),
					]}
				>
					{children}
					{form ? <SaveShortcut form={form} /> : null}
				</div>
			</div>
		);
	};
}

/** The layout's ids, or ones of the part's own for a part rendered alone. */
function layoutContext(handle: Pick<Handle, "context" | "id">): EditorLayout.Context {
	return (
		(handle.context.get(EditorLayout) as EditorLayout.Context | undefined) ?? {
			sidebarId: `${handle.id}-sidebar`,
			sidebarTitleId: `${handle.id}-sidebar-title`,
		}
	);
}

/**
 * The sticky action bar under the app's top bar, wrapping its parts onto a second line when
 * they run out of room.
 *
 * @param handle Runtime handle carrying the bar's props.
 * @returns The render function producing the bar.
 * @example <EditorLayout.Bar><EditorLayout.Title>Draft</EditorLayout.Title></EditorLayout.Bar>
 */
EditorLayout.Bar = function EditorLayoutBar(handle: Handle<EditorLayout.BarProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<header
				data-slot="editor-bar"
				{...rest}
				data-editor-layout-part="bar"
				mix={mergeMix(
					[
						hstack({ gap: 2, align: "center" }),
						raw({
							position: "sticky",
							insetBlockStart: "var(--ui-app-sticky-top, 0px)",
							zIndex: 10,
							flexWrap: "wrap",
							minBlockSize: "var(--ui-app-header-height, 3.5rem)",
						}),
						p(2, 3),
						bg(),
						borderEdge("block-end", { color: "neutral", width: 1, style: "solid" }),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * A square back arrow; its `aria-label` names where it leads and doubles as its tooltip.
 *
 * @param handle Runtime handle carrying the link's props.
 * @returns The render function producing the link.
 * @example <EditorLayout.Back href="/posts" aria-label="Posts" />
 */
EditorLayout.Back = function EditorLayoutBack(handle: Handle<EditorLayout.BackProps>) {
	return () => {
		let { children: _children, mix, ...rest } = handle.props;
		return (
			<a
				title={rest["aria-label"]}
				data-slot="editor-back"
				{...rest}
				mix={mergeMix(
					[
						inlineFlex(),
						items("center"),
						justify("center"),
						shrink(0),
						is(8),
						bs(8),
						rounded("md"),
						fg("neutral"),
						hover([bg("neutral.bg-tint"), fg("neutral.emphasis")]),
						when("&:focus-visible", outline({ color: "brand.ring", offset: 2 })),
					],
					mix,
				)}
			>
				<ArrowLeftIcon size={16} aria-hidden="true" mix={[mirrorInRtl()]} />
			</a>
		);
	};
};

/**
 * The document's name in the bar, on one truncated line.
 *
 * @param handle Runtime handle carrying the heading's props.
 * @returns The render function producing the title.
 * @example <EditorLayout.Title>Designing a calmer editor</EditorLayout.Title>
 */
EditorLayout.Title = function EditorLayoutTitle(handle: Handle<EditorLayout.TitleProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<h1
				data-slot="editor-title"
				{...rest}
				mix={mergeMix(
					[
						m(0),
						minIs(0),
						raw({ flex: "1 1 8rem" }),
						truncate(),
						text("sm"),
						weight("medium"),
						fg("neutral.emphasis"),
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
 * The bar's actions at its end, in the order written: the save status, the settings toggle,
 * Preview, then the primary action.
 *
 * @param handle Runtime handle carrying the group's props.
 * @returns The render function producing the actions.
 * @example <EditorLayout.Actions><SaveStatus … /><Button size="sm">Publish</Button></EditorLayout.Actions>
 */
EditorLayout.Actions = function EditorLayoutActions(handle: Handle<EditorLayout.ActionsProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="editor-actions"
				{...rest}
				mix={mergeMix(
					[
						hstack({ gap: 2, align: "center" }),
						raw({ flexWrap: "wrap", marginInlineStart: "auto" }),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * The button that opens the sidebar as a sheet on a narrow screen; it hides from 56rem, where
 * the sidebar sits beside the column.
 *
 * @param handle Runtime handle carrying the button's props.
 * @returns The render function producing the toggle.
 * @example <EditorLayout.SettingsToggle>Settings</EditorLayout.SettingsToggle>
 */
EditorLayout.SettingsToggle = function EditorLayoutSettingsToggle(
	handle: Handle<EditorLayout.SettingsToggleProps>,
) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let { sidebarId } = layoutContext(handle);
		return (
			<Button
				type="button"
				popovertarget={sidebarId}
				popovertargetaction="show"
				variant="ghost"
				color="neutral"
				size="sm"
				data-slot="editor-settings-toggle"
				{...rest}
				mix={[raw({ [WIDE]: { display: "none" } }), mix]}
			>
				<SlidersHorizontalIcon size={16} aria-hidden="true" />
				{children}
			</Button>
		);
	};
};

/**
 * The writing column, held to `--ui-editor-measure` (~680px) and centred.
 *
 * @param handle Runtime handle carrying the column's props.
 * @returns The render function producing the column.
 * @example <EditorLayout.Main><PostBody /></EditorLayout.Main>
 */
EditorLayout.Main = function EditorLayoutMain(handle: Handle<EditorLayout.MainProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		return (
			<div
				data-slot="editor-main"
				{...rest}
				data-editor-layout-part="main"
				mix={mergeMix([minIs(0), p(6, 4)], mix)}
			>
				<div
					mix={[raw({ maxInlineSize: "var(--ui-editor-measure, 42.5rem)", marginInline: "auto" })]}
				>
					{children}
				</div>
			</div>
		);
	};
};

/**
 * The properties sidebar as one `popover` element: beside the column, sticky under the bar,
 * on a wide container, and a full-screen sheet when narrow. Its header names it.
 *
 * @param handle Runtime handle carrying the sidebar's props.
 * @returns The render function producing the sidebar.
 * @example <EditorLayout.Sidebar><EditorLayout.SidebarBody>…</EditorLayout.SidebarBody></EditorLayout.Sidebar>
 */
EditorLayout.Sidebar = function EditorLayoutSidebar(handle: Handle<EditorLayout.SidebarProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let { sidebarId, sidebarTitleId } = layoutContext(handle);
		return (
			<aside
				popover="auto"
				aria-labelledby={sidebarTitleId}
				data-slot="editor-sidebar"
				{...rest}
				id={sidebarId}
				data-editor-layout-part="sidebar"
				mix={mergeMix(
					[
						minIs(0),
						bg(),
						fg("neutral.emphasis"),
						raw({
							[NARROW]: {
								inset: 0,
								inlineSize: "100%",
								blockSize: "100%",
								maxInlineSize: "none",
								maxBlockSize: "none",
								margin: 0,
								padding: 0,
								border: 0,
								overflowY: "auto",
								overscrollBehavior: "contain",
							},
							[WIDE]: {
								display: "block",
								position: "static",
								alignSelf: "stretch",
								inset: "auto",
								inlineSize: "auto",
								blockSize: "auto",
								maxBlockSize: "none",
								overflow: "visible",
								margin: 0,
								padding: 0,
								border: 0,
								borderInlineStart: "1px solid var(--ui-neutral-border)",
								color: "inherit",
								background: "none",
							},
						}),
					],
					mix,
				)}
			>
				<div
					data-slot="editor-sidebar-body"
					mix={[
						raw({
							[WIDE]: {
								position: "sticky",
								insetBlockStart:
									"calc(var(--ui-app-sticky-top, 0px) + var(--ui-app-header-height, 3.5rem))",
								maxBlockSize:
									"calc(100dvh - var(--ui-app-sticky-top, 0px) - var(--ui-app-header-height, 3.5rem))",
								overflowY: "auto",
							},
						}),
					]}
				>
					{children}
				</div>
			</aside>
		);
	};
};

/**
 * The sheet's heading row with its close button, shown only while the sidebar is a sheet; its
 * text also names the sidebar at every width.
 *
 * @param handle Runtime handle carrying the row's props.
 * @returns The render function producing the header.
 * @example <EditorLayout.SidebarHeader closeLabel="Close settings">Post settings</EditorLayout.SidebarHeader>
 */
EditorLayout.SidebarHeader = function EditorLayoutSidebarHeader(
	handle: Handle<EditorLayout.SidebarHeaderProps>,
) {
	return () => {
		let { closeLabel, children, mix, ...rest } = handle.props;
		let { sidebarId, sidebarTitleId } = layoutContext(handle);
		return (
			<div
				data-slot="editor-sidebar-header"
				{...rest}
				mix={mergeMix(
					[
						hstack({ gap: 2, align: "center", justify: "between" }),
						p(2, 2, 2, 4),
						borderEdge("block-end", { color: "neutral", width: 1, style: "solid" }),
						raw({ [WIDE]: { display: "none" } }),
					],
					mix,
				)}
			>
				<p id={sidebarTitleId} mix={[m(0), text("sm"), weight("semibold")]}>
					{children}
				</p>
				<Button
					type="button"
					popovertarget={sidebarId}
					popovertargetaction="hide"
					variant="ghost"
					color="neutral"
					size="sm"
					aria-label={closeLabel}
				>
					<XIcon size={16} aria-hidden="true" />
				</Button>
			</div>
		);
	};
};

/**
 * The sidebar's properties, stacked 1rem apart in a padded column.
 *
 * @param handle Runtime handle carrying the column's props.
 * @returns The render function producing the body.
 * @example <EditorLayout.SidebarBody><PropertyList>…</PropertyList></EditorLayout.SidebarBody>
 */
EditorLayout.SidebarBody = function EditorLayoutSidebarBody(
	handle: Handle<EditorLayout.SidebarBodyProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="editor-sidebar-content"
				{...rest}
				mix={mergeMix([vstack({ gap: 4, align: "stretch" }), p(4)], mix)}
			/>
		);
	};
};
