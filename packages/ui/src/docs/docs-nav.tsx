/**
 * A docs sidebar drawn from a {@link DocsTree}: sections under plain labels, pages and
 * titled groups of pages, the current page marked and scrolled into view, an optional
 * title filter that works with or without script, and a footer for support links.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { ChevronRightIcon } from "@sdxc/icons";
import { visuallyHidden } from "@sdxc/u/a11y";
import { fg } from "@sdxc/u/color";
import { transition, transitionDuration } from "@sdxc/u/effects";
import { listStyle, mergeMix, raw } from "@sdxc/u/general";
import { hidden, hstack, shrink, vstack } from "@sdxc/u/layout";
import { media } from "@sdxc/u/responsive";
import { m, minBs, minIs, mis, p, pi } from "@sdxc/u/size";
import { hover, when } from "@sdxc/u/state";
import { rotate } from "@sdxc/u/transform";
import { text, weight } from "@sdxc/u/typography";

import { Sidebar } from "../components/sidebar.js";
import { mirrorInRtl } from "../styles/mirror-in-rtl.js";

import type { DocsTreeMatches } from "./utils/docs-filter.js";
import type { DocsTree } from "./utils/docs-tree.js";

import { DocsNavTools } from "./docs-nav-tools.js";
import { matchDocsTree } from "./utils/docs-filter.js";

/** Prop types for {@link DocsNav}. */
export namespace DocsNav {
	export interface Props {
		/** The pages to list; `tree.label` names the navigation landmark. */
		tree: DocsTree;
		/** The path being read, which marks one link `aria-current="page"`. */
		activePath: string;
		/**
		 * The title query the page was rendered for, which a `.FilterInput` submits without
		 * script; the tree renders filtered by it, and `.FilterEmpty` shows when nothing matches.
		 */
		query?: string;
		/**
		 * A {@link DocsNav.Filter} and a {@link DocsNav.Footer}, in any order: the filter draws
		 * above the tree and the footer under it, each in its place in the reading order.
		 */
		children?: RemixNode;
		/**
		 * Folds every group except the ones holding the current page, for a tree whose
		 * groups run to hundreds of pages.
		 * @default false
		 */
		collapseGroups?: boolean;
		/**
		 * When a link prefetches its page.
		 * @default "intent"
		 */
		prefetch?: Sidebar.Prefetch;
	}

	/** Native `<div>` attributes, with the links drawn under the tree as children. */
	export interface FooterProps extends TagProps<"div"> {}

	/** What the nav shares with its filter's parts. */
	export interface Context {
		/** Whether the server-side query left no page shown. */
		empty: boolean;
		/** The query the page was rendered for, which the field opens holding. */
		query: string;
	}

	/** What a filter shares with its label and field. */
	export interface FilterContext {
		inputId: string;
		labelId: string;
	}

	/** Native `<div>` attributes, with `.FilterLabel`, `.FilterInput` and `.FilterEmpty` inside. */
	export interface FilterProps extends TagProps<"div"> {}

	/** Native `<span>` attributes, with the field's name ("Filter pages") as children. */
	export interface FilterLabelProps extends TagProps<"span"> {}

	/** The field's native attributes the island carries to the browser. */
	export interface FilterInputProps {
		/** The query parameter the field submits without script. @default "filter" */
		name?: string;
		placeholder?: string;
	}

	/** Native `<p>` attributes, with the line shown when no page matches ("No page matches"). */
	export interface FilterEmptyProps extends TagProps<"p"> {}
}

/**
 * Renders the tree in reading order. A group whose `href` is set links its own page from
 * its summary, and every group is a native `<details>`, so folding needs no script. Load
 * `@sdxc/ui/docs/docs-nav-tools` in the browser entry for the scroll-to-current and the filter.
 *
 * @example
 * <DocsNav tree={tree} activePath={url.pathname} />
 * @example
 * <DocsNav tree={tree} activePath={path} query={url.searchParams.get("filter") ?? undefined}>
 * 	<DocsNav.Filter>
 * 		<DocsNav.FilterLabel>Filter pages</DocsNav.FilterLabel>
 * 		<DocsNav.FilterInput placeholder="Filter" />
 * 		<DocsNav.FilterEmpty>No page matches</DocsNav.FilterEmpty>
 * 	</DocsNav.Filter>
 * 	<DocsNav.Footer><a href="/support">Contact support</a></DocsNav.Footer>
 * </DocsNav>
 */
export function DocsNav(handle: Handle<DocsNav.Props, DocsNav.Context>) {
	return () => {
		let {
			tree,
			activePath,
			query = "",
			children,
			collapseGroups = false,
			prefetch = "intent",
		} = handle.props;
		let matches = query ? matchDocsTree(tree, query) : null;
		let context: ItemContext = { activePath, collapseGroups, prefetch, matches };
		handle.context.set({ empty: matches !== null && matches.shown.size === 0, query });

		return (
			<div
				data-docs-nav=""
				mix={[
					vstack({ gap: 4 }),
					minIs(0),
					when("& [hidden]", raw({ display: "none !important" })),
				]}
			>
				<DocsNavTools />
				<NavPlace place="above">{children}</NavPlace>
				<Sidebar.Nav aria-label={tree.label} mix={[raw({ gap: "1.25rem" })]}>
					{tree.sections.map((section) => (
						<div
							key={section.title}
							data-docs-nav-section=""
							hidden={matches ? !section.items.some((item) => matches.shown.has(item)) : undefined}
							mix={[vstack({ gap: 1 })]}
						>
							<p mix={[m(0), p(1, 2.5), text("sm"), weight("semibold"), fg("neutral.emphasis")]}>
								{section.title}
							</p>
							<Sidebar.Menu data-docs-nav-list="" mix={[m(0), p(0), listStyle("none")]}>
								{section.items.map((item) => (
									<NavItem key={item.href ?? item.title} item={item} context={context} depth={0} />
								))}
							</Sidebar.Menu>
						</div>
					))}
				</Sidebar.Nav>
				<NavPlace place="below">{children}</NavPlace>
			</div>
		);
	};
}

namespace NavPlace {
	export interface Props {
		place: Place;
		children?: RemixNode;
	}

	/** Which side of the tree a pass over the nav's children draws. */
	export type Place = "above" | "below";
}

/**
 * One pass over the nav's children, telling each part which side of the tree it is drawn
 * on, so the filter lands above the tree and the footer below it in reading order however
 * the caller orders them.
 */
function NavPlace(handle: Handle<NavPlace.Props, NavPlace.Place>) {
	return () => {
		handle.context.set(handle.props.place);
		return <>{handle.props.children}</>;
	};
}

/**
 * The side of the tree a part is being drawn on, or `undefined` when it is drawn outside a
 * nav, where it always renders.
 *
 * @param handle The part's handle.
 * @returns The side, when inside a nav.
 */
function readPlace<P>(handle: Handle<P>): NavPlace.Place | undefined {
	return handle.context.get(NavPlace) as NavPlace.Place | undefined;
}

/**
 * What sits under the tree, such as "Contact support" or a status link, flush with the nav's
 * edge; give its links the rows' inline padding (or render them as `Sidebar.MenuLink`s) to
 * line their text up with the pages above.
 *
 * @param handle Runtime handle carrying the block's props.
 * @returns The render function producing the block.
 */
DocsNav.Footer = function DocsNavFooter(handle: Handle<DocsNav.FooterProps>) {
	return () => {
		if (readPlace(handle) === "above") return null;
		return <div {...handle.props} data-slot="docs-nav-footer" data-docs-nav-footer="" />;
	};
};

/**
 * The title filter above the tree: its parts sit in the nav's own column, and it ties the
 * label to the field with generated ids. Typing filters as the reader types once the island
 * loads; without script, Enter reloads the page with the query, which the nav reads back.
 *
 * @param handle Runtime handle carrying the box's props and providing the ids.
 * @returns The render function producing the filter.
 */
DocsNav.Filter = function DocsNavFilter(
	handle: Handle<DocsNav.FilterProps, DocsNav.FilterContext>,
) {
	let ids = { inputId: `${handle.id}-input`, labelId: `${handle.id}-label` };
	return () => {
		let { mix, ...rest } = handle.props;
		handle.context.set(ids);
		if (handle.context.get(NavPlace) === "below") return null;
		return (
			<div
				{...rest}
				data-slot="docs-nav-filter"
				mix={mergeMix([raw({ display: "contents" })], mix)}
			/>
		);
	};
};

/**
 * Reads the filter's ids, falling back to ids of the part's own so a part drawn alone renders.
 *
 * @param handle The part's handle.
 * @returns The field's and the label's ids.
 */
function readFilter<P>(handle: Handle<P>): DocsNav.FilterContext {
	return (
		(handle.context.get(DocsNav.Filter) as DocsNav.FilterContext | undefined) ?? {
			inputId: `${handle.id}-input`,
			labelId: `${handle.id}-label`,
		}
	);
}

/**
 * The field's name as a visually hidden `<label>`, which also names the search landmark.
 *
 * @param handle Runtime handle carrying the span's props.
 * @returns The render function producing the label.
 */
DocsNav.FilterLabel = function DocsNavFilterLabel(handle: Handle<DocsNav.FilterLabelProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let { inputId, labelId } = readFilter(handle);
		return (
			<label
				htmlFor={inputId}
				id={labelId}
				data-slot="docs-nav-filter-label"
				mix={[visuallyHidden()]}
			>
				<span {...rest} mix={mix}>
					{children}
				</span>
			</label>
		);
	};
};

/**
 * The search field, rendered by the `@sdxc/ui/docs/docs-nav-tools` island inside a `GET`
 * form on the current address, opening on the query the page was rendered for.
 *
 * @param handle Runtime handle carrying the field's attributes.
 * @returns The render function producing the island.
 */
DocsNav.FilterInput = function DocsNavFilterInput(handle: Handle<DocsNav.FilterInputProps>) {
	return () => {
		let { name = "filter", placeholder } = handle.props;
		let { inputId, labelId } = readFilter(handle);
		let { query } = (handle.context.get(DocsNav) as DocsNav.Context | undefined) ?? { query: "" };
		return <DocsNavTools field={{ inputId, labelId, name, placeholder, defaultValue: query }} />;
	};
};

/**
 * The line shown in place of the tree when no page title matches the query, hidden until
 * then; the island shows and hides it as the reader types.
 *
 * @param handle Runtime handle carrying the paragraph's props.
 * @returns The render function producing the line.
 */
DocsNav.FilterEmpty = function DocsNavFilterEmpty(handle: Handle<DocsNav.FilterEmptyProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		let { empty } = (handle.context.get(DocsNav) as DocsNav.Context | undefined) ?? {
			empty: false,
		};
		return (
			<p
				{...rest}
				data-slot="docs-nav-filter-empty"
				data-docs-nav-empty=""
				hidden={empty ? undefined : true}
				mix={mergeMix([m(0), p(2, 2.5), text("sm"), fg("neutral.muted")], mix)}
			/>
		);
	};
};

/** What every row needs from the nav it sits in. */
interface ItemContext {
	activePath: string;
	collapseGroups: boolean;
	prefetch: Sidebar.Prefetch;
	/** What the server-side filter query keeps; `null` draws every page. */
	matches: DocsTreeMatches | null;
}

namespace NavItem {
	export interface Props {
		item: DocsTree.Item;
		context: ItemContext;
		/** 0 for a section's own rows, which use the larger menu row. */
		depth: number;
	}
}

/** Whether `item` is, or holds, the page at `path`. */
function holds(item: DocsTree.Item, path: string): boolean {
	return item.href === path || (item.items ?? []).some((child) => holds(child, path));
}

/** One page, or a group folding its pages under a summary. */
function NavItem(handle: Handle<NavItem.Props>) {
	return () => {
		let { item, context, depth } = handle.props;
		let { activePath, collapseGroups, prefetch, matches } = context;
		let filteredOut = matches ? !matches.shown.has(item) : undefined;
		let Row = depth === 0 ? Sidebar.MenuItem : Sidebar.MenuSubItem;
		let badge = item.badge ? <Sidebar.MenuBadge>{item.badge}</Sidebar.MenuBadge> : null;

		if (!item.items || item.items.length === 0) {
			if (item.href === undefined) return null;
			let Link = depth === 0 ? Sidebar.MenuLink : Sidebar.MenuSubLink;
			return (
				<Row hidden={filteredOut}>
					<Link href={item.href} prefetch={prefetch} active={item.href === activePath}>
						<span data-docs-nav-title="">{item.title}</span>
						{badge}
					</Link>
				</Row>
			);
		}

		let own = !collapseGroups || holds(item, activePath);
		let opened = !own && (matches?.opened.has(item) ?? false);
		let current = item.href !== undefined && item.href === activePath;

		return (
			<Row hidden={filteredOut}>
				<details open={own || opened} data-docs-nav-opened={opened ? "" : undefined}>
					<summary
						mix={[
							hstack({ gap: 2, align: "center" }),
							minBs("2.25rem"),
							pi("0.625rem"),
							text("sm"),
							fg("neutral.muted"),
							listStyle("none"),
							raw({ cursor: "pointer", borderRadius: "var(--ui-radius-lg, 0.5rem)" }),
							hover(fg("neutral.emphasis")),
							when("&::-webkit-details-marker", hidden()),
						]}
					>
						{item.href ? (
							<a
								href={item.href}
								aria-current={current ? "page" : undefined}
								mix={[
									fg("inherit"),
									raw({ textDecoration: "none" }),
									when('&[aria-current="page"]', [fg("neutral.emphasis"), weight("medium")]),
								]}
							>
								<span data-docs-nav-title="">{item.title}</span>
							</a>
						) : (
							<span data-docs-nav-title="">{item.title}</span>
						)}
						{badge}
						<ChevronRightIcon
							size={14}
							aria-hidden="true"
							mix={[
								shrink(0),
								mis("auto"),
								mirrorInRtl(),
								transition("transform"),
								media("(prefers-reduced-motion: reduce)", transitionDuration("0s")),
								when("[open] > summary > &", rotate(90)),
							]}
						/>
					</summary>
					<Sidebar.MenuSub mix={[m(0), mis("0.625rem"), listStyle("none")]}>
						{item.items.map((child) => (
							<NavItem
								key={child.href ?? child.title}
								item={child}
								context={context}
								depth={depth + 1}
							/>
						))}
					</Sidebar.MenuSub>
				</details>
			</Row>
		);
	};
}
