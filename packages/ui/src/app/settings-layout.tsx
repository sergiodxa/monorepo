/**
 * The frame of a settings area as composable parts: a section nav on the start side and a
 * content column held to a reading measure, or the column alone where the app shell's swapped
 * panel lists the sections. On a narrow container the nav is the parent page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { Fragment } from "@remix-run/component";
import { ChevronLeftIcon } from "@sdxc/icons";
import { bg, fg, outline } from "@sdxc/u/color";
import { rounded, transition } from "@sdxc/u/effects";
import { listStyle, mergeMix, raw } from "@sdxc/u/general";
import { container, hstack, vstack } from "@sdxc/u/layout";
import { is, m, minIs, p, pi } from "@sdxc/u/size";
import { hover, when } from "@sdxc/u/state";
import { text, textDecoration, truncate, weight } from "@sdxc/u/typography";

import { mirrorInRtl } from "../styles/mirror-in-rtl.js";

/** Container the layout measures its own width against. */
const LAYOUT_CONTAINER = "ui-settings-layout";

/** Width at which the nav and the content sit side by side. */
const WIDE = `@container ${LAYOUT_CONTAINER} (min-width: 48rem)`;

/** Which route the layout renders for when `page` is omitted. */
const DEFAULT_PAGE: SettingsLayout.Page = "section";

/** Width below which only one of the two columns shows. */
const NARROW = `@container ${LAYOUT_CONTAINER} (max-width: 47.999rem)`;

/** Selects the nav by the marker the layout owns, so a caller's own `data-slot` keeps the layout. */
const NAV = '[data-settings-layout-part="nav"]';

/** Selects the content column. */
const CONTENT = '[data-settings-layout-part="content"]';

/**
 * Prop types for {@link SettingsLayout} and its parts.
 */
export namespace SettingsLayout {
	/**
	 * Which route renders the layout. `"index"` is the settings root, which a narrow container
	 * shows as the nav alone; `"section"` shows a section's content.
	 */
	export type Page = "index" | "section";

	/** Props accepted by {@link SettingsLayout}; its children are the nav and the content. */
	export interface Props extends TagProps<"div"> {
		/** @default "section" */
		page?: Page;
		/**
		 * The named frame the section links and the back link load into (`data-rmx-target`), for
		 * a layout drawn inside that frame, so switching sections reloads it alone.
		 */
		frame?: string;
	}

	/** What the layout shares with its parts. */
	export interface Context {
		page: Page;
		frame?: string;
	}

	/** Every native `<nav>` attribute; `aria-label` names the landmark, such as "Settings". */
	export interface NavProps extends TagProps<"nav"> {}

	/** Every native `<div>` attribute; holds a {@link SettingsLayout.GroupLabel} and items. */
	export interface GroupProps extends TagProps<"div"> {}

	/** What a group shares with its label. */
	export interface GroupContext {
		labelId: string;
	}

	/** Every native `<p>` attribute; holds the group's heading, such as "Workspace". */
	export interface GroupLabelProps extends TagProps<"p"> {}

	/** Props accepted by {@link SettingsLayout.Item}; its text is the section's name. */
	export type ItemProps = TagProps<"a"> & {
		href: string;
		/** Marks the section being shown, rendered as `aria-current="page"`. */
		current?: boolean;
	};

	/** Every native `<div>` attribute; holds the back link and the section's content. */
	export interface ContentProps extends TagProps<"div"> {}

	/** Every native `<a>` attribute; `href` is the settings index route, its text that page's name. */
	export type BackProps = TagProps<"a">;
}

/**
 * Renders the layout, laying out a {@link SettingsLayout.Nav} beside the
 * {@link SettingsLayout.Content} from 48rem of width. Both are in the markup on every route and
 * the container decides which one a narrow screen shows, so the layout needs no script. Without
 * a nav, the content shows on every route.
 *
 * @param handle Runtime handle carrying the layout's props.
 * @returns The render function producing the layout's markup.
 * @example
 * <SettingsLayout>
 * 	<SettingsLayout.Nav aria-label="Settings">
 * 		<SettingsLayout.Group>
 * 			<SettingsLayout.Item href="/settings/general" current>General</SettingsLayout.Item>
 * 		</SettingsLayout.Group>
 * 	</SettingsLayout.Nav>
 * 	<SettingsLayout.Content>
 * 		<SettingsLayout.Back href="/settings">Settings</SettingsLayout.Back>
 * 		<SettingsSection>…</SettingsSection>
 * 	</SettingsLayout.Content>
 * </SettingsLayout>
 */
export function SettingsLayout(handle: Handle<SettingsLayout.Props, SettingsLayout.Context>) {
	return () => {
		let { page = DEFAULT_PAGE, frame, children, mix, ...rest } = handle.props;
		handle.context.set({ page, frame });

		return (
			<div
				data-slot="settings-layout"
				{...rest}
				data-page={page}
				mix={mergeMix([is("100%"), container(LAYOUT_CONTAINER)], mix)}
			>
				<div
					mix={[
						raw({
							display: "grid",
							gridTemplateColumns: "minmax(0, 1fr)",
							gap: "1.5rem",
							[WIDE]: {
								gridTemplateColumns: "minmax(0, var(--ui-settings-measure, 42rem))",
								gap: "2.5rem",
							},
						}),
						when(
							WIDE,
							raw({
								[`&:has(> ${NAV})`]: {
									gridTemplateColumns:
										"var(--ui-settings-nav-width, 13rem) minmax(0, var(--ui-settings-measure, 42rem))",
								},
							}),
						),
						page === "index"
							? when(NARROW, raw({ [`&:has(> ${NAV}) > ${CONTENT}`]: { display: "none" } }))
							: [],
					]}
				>
					{children}
				</div>
			</div>
		);
	};
}

/** The layout's settings, or the defaults for a part rendered alone. */
function layoutContext(handle: Pick<Handle, "context">): SettingsLayout.Context {
	return (
		(handle.context.get(SettingsLayout) as SettingsLayout.Context | undefined) ?? {
			page: DEFAULT_PAGE,
		}
	);
}

/**
 * The section nav: sticky beside the content on a wide container, and the whole page on the
 * narrow index route.
 *
 * @param handle Runtime handle carrying the nav's props.
 * @returns The render function producing the nav.
 * @example <SettingsLayout.Nav aria-label="Settings"><SettingsLayout.Group>…</SettingsLayout.Group></SettingsLayout.Nav>
 */
SettingsLayout.Nav = function SettingsLayoutNav(handle: Handle<SettingsLayout.NavProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let { page } = layoutContext(handle);
		return (
			<nav
				data-slot="settings-nav"
				{...rest}
				data-settings-layout-part="nav"
				mix={mergeMix(
					[
						vstack({ gap: 5, align: "stretch" }),
						minIs(0),
						raw({
							[NARROW]: { display: page === "index" ? "flex" : "none" },
							[WIDE]: {
								position: "sticky",
								insetBlockStart: "calc(var(--ui-app-sticky-top, 0px) + 1rem)",
								alignSelf: "start",
							},
						}),
					],
					mix,
				)}
			/>
		);
	};
};

/**
 * One group of section links: a {@link SettingsLayout.GroupLabel} that names the list, then
 * {@link SettingsLayout.Item}s, which the group gathers into one list.
 *
 * @param handle Runtime handle carrying the group's props.
 * @returns The render function producing the group.
 * @example
 * <SettingsLayout.Group>
 * 	<SettingsLayout.GroupLabel>Workspace</SettingsLayout.GroupLabel>
 * 	<SettingsLayout.Item href="/settings/general">General</SettingsLayout.Item>
 * </SettingsLayout.Group>
 */
SettingsLayout.Group = function SettingsLayoutGroup(
	handle: Handle<SettingsLayout.GroupProps, SettingsLayout.GroupContext>,
) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let labelId = `${handle.id}-label`;
		handle.context.set({ labelId });
		let nodes = flattenParts(children);
		let labels = nodes.filter((node) => isElementOf(node, SettingsLayout.GroupLabel));
		let items = nodes.filter((node) => !isElementOf(node, SettingsLayout.GroupLabel));

		return (
			<div
				data-slot="settings-nav-group"
				{...rest}
				mix={mergeMix([vstack({ gap: 1, align: "stretch" })], mix)}
			>
				{labels}
				<ul
					aria-labelledby={labels.length > 0 ? labelId : undefined}
					mix={[vstack({ gap: 0.5, align: "stretch" }), listStyle(), m(0), p(0)]}
				>
					{items}
				</ul>
			</div>
		);
	};
};

/**
 * A group's heading in small muted text, which names its list of sections.
 *
 * @param handle Runtime handle carrying the paragraph's props.
 * @returns The render function producing the heading.
 * @example <SettingsLayout.GroupLabel>Account</SettingsLayout.GroupLabel>
 */
SettingsLayout.GroupLabel = function SettingsLayoutGroupLabel(
	handle: Handle<SettingsLayout.GroupLabelProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		let group = handle.context.get(SettingsLayout.Group) as SettingsLayout.GroupContext | undefined;
		return (
			<p
				id={group?.labelId}
				data-slot="settings-nav-group-label"
				{...rest}
				mix={mergeMix([pi(2.5), text("xs"), weight("medium"), fg("neutral.muted")], mix)}
			/>
		);
	};
};

/**
 * One section link. Rows are 32px on a wide container and grow to a 44px touch target where
 * the nav is the whole page.
 *
 * @param handle Runtime handle carrying the link's props.
 * @returns The render function producing the row.
 * @example <SettingsLayout.Item href="/settings/billing" current>Billing</SettingsLayout.Item>
 */
SettingsLayout.Item = function SettingsLayoutItem(handle: Handle<SettingsLayout.ItemProps>) {
	return () => {
		let { href, current = false, children, mix, ...rest } = handle.props;
		let { frame } = layoutContext(handle);
		return (
			<li>
				<a
					data-rmx-target={frame}
					data-slot="settings-nav-item"
					{...rest}
					href={href}
					aria-current={current ? "page" : rest["aria-current"]}
					mix={mergeMix(
						[
							hstack({ gap: 2, align: "center" }),
							pi(2.5),
							rounded("md"),
							text("sm"),
							fg("neutral"),
							textDecoration("none"),
							transition("background-color, color"),
							raw({
								blockSize: "var(--ui-app-nav-row-size, 2rem)",
								[NARROW]: { blockSize: "2.75rem" },
							}),
							hover([bg("neutral.bg-tint"), fg("neutral.emphasis")]),
							when('&[aria-current="page"]', [
								bg("neutral.bg-tint"),
								fg("neutral.emphasis"),
								weight("medium"),
							]),
							when("&:focus-visible", outline({ color: "brand.ring", offset: -2 })),
						],
						mix,
					)}
				>
					<span mix={[truncate(), minIs(0)]}>{children}</span>
				</a>
			</li>
		);
	};
};

/**
 * The content column, held to `--ui-settings-measure`. On a narrow container the index route
 * of a layout with a nav hides it, since the nav is that page.
 *
 * @param handle Runtime handle carrying the column's props.
 * @returns The render function producing the column.
 * @example <SettingsLayout.Content><SettingsSection>…</SettingsSection></SettingsLayout.Content>
 */
SettingsLayout.Content = function SettingsLayoutContent(
	handle: Handle<SettingsLayout.ContentProps>,
) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<div
				data-slot="settings-content"
				{...rest}
				data-settings-layout-part="content"
				mix={mergeMix([vstack({ gap: 8, align: "stretch" }), minIs(0)], mix)}
			/>
		);
	};
};

/**
 * The back link a narrow section page shows above its content, returning to the settings
 * index. The index route itself draws none.
 *
 * @param handle Runtime handle carrying the link's props.
 * @returns The render function producing the link.
 * @example <SettingsLayout.Back href="/settings">Settings</SettingsLayout.Back>
 */
SettingsLayout.Back = function SettingsLayoutBack(handle: Handle<SettingsLayout.BackProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let { page, frame } = layoutContext(handle);
		if (page === "index") return null;
		return (
			<a
				data-rmx-target={frame}
				data-slot="settings-back"
				{...rest}
				mix={mergeMix(
					[
						hstack({ gap: 1, align: "center" }),
						raw({ alignSelf: "start", [WIDE]: { display: "none" } }),
						text("sm"),
						fg("neutral.muted"),
						textDecoration("none"),
						rounded("sm"),
						hover(fg("neutral.emphasis")),
						when("&:focus-visible", outline({ color: "brand.ring", offset: 2 })),
					],
					mix,
				)}
			>
				<ChevronLeftIcon size={16} aria-hidden="true" mix={[mirrorInRtl()]} />
				{children}
			</a>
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
 * The caller's children as one flat list, through arrays and fragments, so a label or item
 * written inside `<>…</>` or a mapped list is found like a direct child.
 *
 * @param node The group's `children`.
 * @returns Every child in document order.
 */
function flattenParts(node: RemixNode): RemixNode[] {
	if (Array.isArray(node)) return node.flatMap((child: RemixNode) => flattenParts(child));
	if (isElementOf(node, Fragment)) return flattenParts(node.props.children as RemixNode);
	return [node];
}
