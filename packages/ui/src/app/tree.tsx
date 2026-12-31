/**
 * A hierarchical list of nodes built from nested `<details>` and `<summary>`
 * elements, so a branch's expand/collapse state, keyboard toggling, and
 * content hiding all come from the platform rather than tracked state.
 * {@link Tree.Item} nests further {@link Tree.Item} nodes and {@link Tree.Leaf}
 * file rows inside itself, {@link Tree.ItemContent} renders a folder's row,
 * {@link Tree.Filter} narrows the files, and {@link Tree.Navigation} adds arrow keys.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EntryComponent, Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { attrs, clientEntry } from "@remix-run/component";
import { ChevronRightIcon } from "@sdxc/icons";
import { visuallyHidden } from "@sdxc/u/a11y";
import { bg, border, fg, outline } from "@sdxc/u/color";
import { opacity, rounded, transition, transitionDuration } from "@sdxc/u/effects";
import { cursor, listStyle, raw, mergeMix } from "@sdxc/u/general";
import { center, hidden, hstack, interpolateSize, relative, shrink, vstack } from "@sdxc/u/layout";
import { clip } from "@sdxc/u/overflow";
import { media } from "@sdxc/u/responsive";
import { bs, is, mis, minIs, pb, pie, pi } from "@sdxc/u/size";
import { detailsContent, when } from "@sdxc/u/state";
import { rotate } from "@sdxc/u/transform";
import { nowrap, tabularNums, text, textDecoration, truncate, weight } from "@sdxc/u/typography";

import { SearchField } from "../components/search-field.js";
import { SentinelRow } from "../components/sentinel-row.js";
import { interactiveTransition } from "../styles/interactive-transition.js";
import { mirrorInRtl } from "../styles/mirror-in-rtl.js";
import { panelChrome } from "../styles/panel-chrome.js";
import { fileIcon } from "../utils/file-icon.js";
import { warnIfNoAccessibleLabel } from "../utils/warn-if-no-accessible-name.js";

import type { TreeNavigation as TreeNavigationMixin } from "./mixins/tree-navigation.js";

import { TREE_FILTER_TEXT_ATTRIBUTE, treeFilter } from "./mixins/tree-filter.js";
import { treeNavigation } from "./mixins/tree-navigation.js";

export { treeFilterMatches } from "./utils/tree-filter.js";

/** `role="tree"` applied to {@link Tree} through {@link attrs} unless a consumer supplies its own `role`. */
const DEFAULT_ROLE = "tree";

/**
 * `role="group"` applied to {@link Tree.Item} through {@link attrs} unless a
 * consumer supplies its own `role` — the only role a native `<details>`
 * accepts, and a fitting one since each item's own `<details>` groups its nodes.
 */
const DEFAULT_ITEM_ROLE = "group";

/** `role="treeitem"` applied to {@link Tree.ItemContent} through {@link attrs} unless a consumer supplies its own `role`. */
const DEFAULT_CONTENT_ROLE = "treeitem" as const;

/**
 * Nesting depth {@link Tree.Item} falls back to when nothing wraps it in
 * another {@link Tree.Item} at all, so a root-level node's row renders with
 * no extra indentation and an `aria-level` of `1`.
 */
const DEFAULT_DEPTH = 0;

/**
 * Marker {@link Tree.ExpandButton} always carries as its `data-slot`
 * attribute, applied through {@link attrs} unless a consumer supplies its
 * own value, letting {@link Tree.Item}'s styling target just this chevron.
 */
const DEFAULT_EXPAND_BUTTON_SLOT = "expand-button";

/**
 * Inline space a row with no {@link Tree.ExpandButton} keeps where the chevron would
 * sit — the chevron's own width plus the row's gap — so a leaf's icon lines up under
 * the icons of the branches around it instead of under their chevrons.
 */
const LEAF_GUTTER = "calc(var(--ui-spacing, 0.25rem) * 7)";

/** Search parameter {@link Tree.Filter} submits its query under when `name` is unset. */
const DEFAULT_FILTER_PARAM = "filter";

/** The letter each file status draws, the shape that tells statuses apart beside their tone. */
const STATUS_LETTERS: Record<Tree.LeafStatus, string> = {
	added: "A",
	modified: "M",
	deleted: "D",
	renamed: "R",
};

/** The semantic tone each file status paints its letter in. */
const STATUS_TONES: Record<Tree.LeafStatus, string> = {
	added: "success",
	modified: "warning",
	deleted: "danger",
	renamed: "brand",
};

/** Selector {@link Tree.Navigation} and {@link Tree.Filter} find their tree by. */
const TREE_SELECTOR = '[role="tree"]';

/**
 * Prop and context types for {@link Tree} and its compound parts.
 */
export namespace Tree {
	/** Value each {@link Tree.Item} provides to the nodes nested inside it. */
	export interface ItemContext {
		/** Nesting depth this item occupies, `0` for a node rendered directly inside {@link Tree}. */
		depth: number;
	}

	/** Value {@link Tree} provides to every row inside it. */
	export interface RootContext {
		/** The frame every {@link Tree.Leaf} link swaps, unless the leaf names its own. */
		frame: string | undefined;
	}

	/**
	 * Props accepted by {@link Tree}.
	 */
	export interface Props extends TagProps<"div"> {
		/** {@link Tree.Item}, {@link Tree.Leaf} and {@link Tree.LoadMoreItem} nodes to render. */
		children: RemixNode;
		/**
		 * The frame every file link swaps (`data-rmx-target`), such as `"main"`, so picking a
		 * file redraws only the code while the tree, its open folders and scroll stay put.
		 */
		frame?: string;
	}

	/** How a file changed, drawn as a toned letter: A, M, D or R. */
	export type LeafStatus = "added" | "modified" | "deleted" | "renamed";

	/**
	 * Props accepted by {@link Tree.Leaf}: every native `<a>` attribute.
	 */
	export interface LeafProps extends Omit<TagProps<"a">, "children" | "role" | "href"> {
		href: string;
		/** The file's name; picks its icon and is what type-ahead matches. */
		name: string;
		/** The file's full path, which {@link Tree.Filter} matches. @default name */
		path?: string;
		/** What the row shows in place of `name`, such as a name with a matched part marked. */
		children?: RemixNode;
		/** Marks the file being read, with `aria-current="page"`; render its folders `open`. */
		current?: boolean;
		/** The frame this link swaps, over the tree's own `frame`. */
		frame?: string;
		status?: LeafStatus;
		/** What assistive technology reads for `status`, such as "Modified"; the letter is decoration. */
		statusLabel?: string;
		/** Lines added, drawn end-aligned as `+n`. */
		additions?: number;
		/** Lines removed, drawn end-aligned as `−n`. */
		deletions?: number;
	}

	/**
	 * Props accepted by {@link Tree.Filter}: every native `<form>` attribute. The form submits
	 * with GET to `action`, so a reader without script gets the narrowed tree from the server.
	 */
	export interface FilterProps extends Omit<TagProps<"form">, "children" | "method"> {
		/** The `id` of the {@link Tree} the field narrows as the reader types. */
		tree: string;
		/** The field's accessible name, such as "Filter files". */
		label: string;
		placeholder?: string;
		/** The query the page was rendered with, so the field shows what narrowed the tree. */
		value?: string;
		/** Search parameter the query submits under. @default "filter" */
		name?: string;
		/** Other search parameters the submission keeps, as hidden fields. */
		params?: Record<string, string>;
	}

	/** Props {@link TreeFilterField} receives from {@link Tree.Filter}. */
	export interface FilterFieldProps {
		tree: string;
		label: string;
		name: string;
		value?: string;
		placeholder?: string;
	}

	/** Props accepted by {@link Tree.NoMatches}: every native `<p>` attribute, plus its tree. */
	export interface NoMatchesProps extends TagProps<"p"> {
		/**
		 * The id of the tree it answers for, when it sits beside the tree rather than inside it,
		 * which keeps the tree's children to its items.
		 */
		tree?: string;
	}

	/** Props accepted by {@link Tree.Navigation}: the key copy the help sheet lists. */
	export interface NavigationProps {
		labels?: TreeNavigationMixin.Labels;
	}

	/**
	 * Props accepted by {@link Tree.Item}. Every native `<details>` attribute
	 * still applies, so `open` sets a branch's initial and current expanded
	 * state declaratively, exactly as on any native `<details>` element.
	 */
	export interface ItemProps extends TagProps<"details"> {
		/**
		 * Stable identifier for this node, mirrored onto the rendered element's
		 * own `id` and a `data-rmx-key` attribute so a paired selection, navigation, or
		 * reorder behavior can correlate the node with its own tracked state.
		 */
		id: string;
		/** The node's {@link Tree.ItemContent} row, followed by zero or more nested {@link Tree.Item} nodes describing its subtree. */
		children: RemixNode;
	}

	/**
	 * Props accepted by {@link Tree.ItemContent}.
	 */
	export interface ItemContentProps extends TagProps<"summary"> {}

	/**
	 * Props accepted by {@link Tree.LoadMoreItem}.
	 */
	export interface LoadMoreItemProps extends TagProps<"div"> {}

	/**
	 * Props accepted by {@link Tree.ExpandButton}: every native `<span>` attribute.
	 *
	 * No accessible name is asked for, because the chevron names nothing: the row it
	 * sits in is a `<summary>`, which announces the branch and its expanded state on
	 * its own, and a second name beside it would be read out twice.
	 */
	export interface ExpandButtonProps extends TagProps<"span"> {}
}

/**
 * Reads the nesting depth published by the nearest ancestor {@link Tree.Item},
 * resolving to `undefined` when the lookup finds no ancestor item at all.
 *
 * @param handle Runtime handle of the component performing the lookup.
 * @returns The nearest ancestor item's depth, or `undefined` where nothing wraps the caller.
 * @example
 * let ambient = readAmbientDepth(handle); // 1, nested one level inside a Tree.Item holding depth 1
 */
function readAmbientDepth(handle: Handle<unknown, any>): number | undefined {
	try {
		let ambient = handle.context.get(TreeItem) as Tree.ItemContext | undefined;

		return ambient?.depth;
	} catch {
		return undefined;
	}
}

/**
 * Renders the bordered `role="tree"` panel; folders open and file links work with no script.
 * Rows indent `--ui-tree-indent` per level, `frame` aims every {@link Tree.Leaf} at one frame,
 * `data-empty` centers a fallback, {@link Tree.NoMatches} answers a filter that matches
 * nothing, and {@link Tree.Filter} and {@link Tree.Navigation} add islands.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the tree's markup.
 * @example
 * <Tree aria-label={t("files.title")}>
 * 	<Tree.Item id="src">
 * 		<Tree.ItemContent>
 * 			<Tree.ExpandButton />
 * 			{t("files.folder", { name: "src" })}
 * 		</Tree.ItemContent>
 * 		<Tree.Item id="src-index">
 * 			<Tree.ItemContent>{t("files.file", { name: "index.ts" })}</Tree.ItemContent>
 * 		</Tree.Item>
 * 	</Tree.Item>
 * </Tree>
 * @example
 * <Tree aria-label={t("files.title")} data-empty>
 * 	{t("files.empty")}
 * </Tree>
 * @example
 * <Tree id="files" aria-label={t("files.title")} frame="main">
 * 	<Tree.Navigation labels={{ group: t("keys.files"), next: t("keys.next") }} />
 * 	<Tree.Item id="app" open>
 * 		<Tree.ItemContent><Tree.ExpandButton />app</Tree.ItemContent>
 * 		<Tree.Leaf href="/blob/main/app/routes.ts" name="routes.ts" path="app/routes.ts" current />
 * 	</Tree.Item>
 * </Tree>
 */
export function Tree(handle: Handle<Tree.Props, Tree.RootContext>) {
	return () => {
		let { children, frame, mix, ...rest } = handle.props;

		handle.context.set({ frame });

		warnIfNoAccessibleLabel(
			handle.props,
			'Tree: needs an "aria-label" or "aria-labelledby" describing its contents for assistive technology.',
		);

		return (
			<div
				{...rest}
				mix={mergeMix(
					[
						attrs({ role: DEFAULT_ROLE }),
						panelChrome(),
						when("&:focus-visible", outline({ color: "brand.ring", offset: 2 })),
						vstack(),
						pb(1),
						pi(1),
						outline("none"),
						when("&[data-empty]", [center(), pb(8), fg("neutral.muted")]),
					],
					mix,
				)}
			>
				{children}
			</div>
		);
	};
}

/**
 * Renders a node as a native `<details>`, so a subtree's reveal and `[open]`
 * state come from the platform. Nest {@link Tree.ItemContent} first as the
 * row, then nested {@link Tree.Item} children; reveal animates via `::details-content`.
 *
 * @param handle Runtime handle carrying the host `<details>`'s props and providing {@link Tree.ItemContext} to nodes nested inside it.
 * @returns The render function producing the node's markup.
 * @example
 * <Tree.Item id="src">
 * 	<Tree.ItemContent>
 * 		<Tree.ExpandButton />
 * 		{t("files.folder", { name: "src" })}
 * 	</Tree.ItemContent>
 * 	<Tree.Item id="src-index">
 * 		<Tree.ItemContent>{t("files.file", { name: "index.ts" })}</Tree.ItemContent>
 * 	</Tree.Item>
 * </Tree.Item>
 * @example
 * <Tree.Item id="src" open>
 * 	<Tree.ItemContent>
 * 		<Tree.ExpandButton />
 * 		{t("files.folder", { name: "src" })}
 * 	</Tree.ItemContent>
 * </Tree.Item>
 */
function TreeItem(handle: Handle<Tree.ItemProps, Tree.ItemContext>) {
	return () => {
		let { id, children, mix, ...rest } = handle.props;
		let ambient = readAmbientDepth(handle);
		let depth = ambient === undefined ? DEFAULT_DEPTH : ambient + 1;

		handle.context.set({ depth });

		return (
			<details
				{...rest}
				id={id}
				data-rmx-key={id}
				mix={mergeMix(
					[
						attrs({ role: DEFAULT_ITEM_ROLE }),
						when("&[hidden]", hidden()),
						interpolateSize(),
						detailsContent([
							clip(),
							raw({
								transitionProperty: "block-size, content-visibility",
								transitionBehavior: "allow-discrete",
							}),
							transitionDuration("200ms"),
						]),
						/**
						 * Collapsed and expanded sizes are written under selectors that never
						 * match at once, so the reveal holds whichever order the cascade puts
						 * the pair in.
						 */
						when("&:not([open])::details-content", bs(0)),
						when("&[open]::details-content", bs("auto")),
						when(`&[open] > summary [data-slot="${DEFAULT_EXPAND_BUTTON_SLOT}"]`, rotate(90)),
						media("(prefers-reduced-motion: reduce)", detailsContent(transitionDuration("0s"))),
					],
					mix,
				)}
			>
				{children}
			</details>
		);
	};
}

Tree.Item = TreeItem;

/**
 * Renders {@link Tree.ItemContentProps.children} inside a native
 * `<summary>` — the enclosing {@link Tree.Item}'s always-visible row —
 * indented from its ambient depth, with its icons at 1rem and `aria-selected`/`aria-disabled` styling.
 *
 * @param handle Runtime handle carrying the host `<summary>`'s props.
 * @returns The render function producing the row's markup.
 * @example
 * <Tree.ItemContent>
 * 	<Tree.ExpandButton />
 * 	{t("files.folder", { name: "src" })}
 * </Tree.ItemContent>
 * @example
 * <Tree.ItemContent aria-selected="true">
 * 	{t("files.file", { name: "index.ts" })}
 * </Tree.ItemContent>
 */
Tree.ItemContent = function TreeItemContent(handle: Handle<Tree.ItemContentProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;
		let depth = readAmbientDepth(handle) ?? DEFAULT_DEPTH;

		return (
			<summary
				{...rest}
				mix={mergeMix(
					[
						interactiveTransition(),
						attrs({ role: DEFAULT_CONTENT_ROLE, "aria-level": depth + 1 }),
						hstack({ gap: 2, align: "center" }),
						rounded("md"),
						pb(1.5),
						pie(3),
						fg("neutral.emphasis"),
						when("& > svg", [shrink(), is(4), bs(4)]),
						cursor("default"),
						listStyle(),
						/**
						 * The two indents are written under selectors that never match at once, so
						 * a row keeps its own whichever order the cascade puts the pair in.
						 */
						when(
							`&:has([data-slot="${DEFAULT_EXPAND_BUTTON_SLOT}"])`,
							raw({
								paddingInlineStart: `calc(0.5rem + ${depth} * var(--ui-tree-indent, 1.25rem))`,
							}),
						),
						when(
							`&:not(:has([data-slot="${DEFAULT_EXPAND_BUTTON_SLOT}"]))`,
							raw({
								paddingInlineStart: `calc(0.5rem + ${depth} * var(--ui-tree-indent, 1.25rem) + ${LEAF_GUTTER})`,
							}),
						),
						outline("none"),
						text("sm"),
						when("&::-webkit-details-marker", hidden()),
						when("&::marker", raw({ content: '""' })),
						media("(prefers-reduced-motion: reduce)", transitionDuration("0s")),
						when("&:hover", bg("neutral.bg-tint-hover")),
						when("&:active", bg("neutral.bg-tint-pressed")),
						when("&:focus", bg("neutral.bg-tint-hover")),
						when("&:focus-visible", outline({ color: "brand.ring", width: 2, offset: -2 })),
						when('&[aria-selected="true"]', bg("brand.tint")),
						when('&[aria-disabled="true"]', opacity(50)),
					],
					mix,
				)}
			>
				{children}
			</summary>
		);
	};
};

/**
 * Renders a decorative sentinel node: a `<div>` styled as centered, muted
 * small text sized to match {@link Tree.ItemContent}'s vertical rhythm,
 * ready to hold whatever loading indicator a paired enhancement supplies.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the sentinel node's markup.
 * @example
 * <Tree.LoadMoreItem>{t("files.loadingMore")}</Tree.LoadMoreItem>
 */
Tree.LoadMoreItem = SentinelRow;

/**
 * Renders the chevron a node's row shows for a subtree, rotated 90 degrees
 * while the enclosing {@link Tree.Item}'s `<details>` carries `[open]`.
 *
 * It is decoration, not a control: the row it sits in is a `<summary>`, which is already
 * the thing that opens the branch, and a button nested inside one takes the activation
 * for itself — the chevron would be the one place on the row that did not expand it.
 *
 * @param handle Runtime handle carrying the host `<span>`'s props.
 * @returns The render function producing the chevron's markup.
 * @example
 * <Tree.ItemContent>
 * 	<Tree.ExpandButton />
 * 	{t("files.folder", { name: "src" })}
 * </Tree.ItemContent>
 */
Tree.ExpandButton = function TreeExpandButton(handle: Handle<Tree.ExpandButtonProps>) {
	return () => {
		let { children, mix, ...rest } = handle.props;

		return (
			<span
				{...rest}
				mix={mergeMix(
					[
						attrs({ "data-slot": DEFAULT_EXPAND_BUTTON_SLOT, "aria-hidden": "true" }),
						center(),
						is(5),
						bs(5),
						rounded("sm"),
						fg("neutral.muted"),
						when("& > svg", [is(4), bs(4)]),
						mirrorInRtl(),
						transition("transform, background-color"),
						shrink(),
						media("(prefers-reduced-motion: reduce)", transitionDuration("0s")),
					],
					mix,
				)}
			>
				{children ?? <ChevronRightIcon size={16} />}
			</span>
		);
	};
};

/**
 * Reads the frame the nearest {@link Tree} names for its file links, `undefined` when the
 * tree names none or the row renders outside one.
 */
function readTreeFrame(handle: Handle<unknown, any>): string | undefined {
	try {
		let root = handle.context.get(Tree) as Tree.RootContext | undefined;
		return root?.frame;
	} catch {
		return undefined;
	}
}

/**
 * Renders a file: a link row with the file's icon and name, indented from the depth of the
 * folders around it, as a `role="treeitem"` so arrow keys reach it beside the folders. The
 * current file reads `aria-current="page"` with a tint and an accent bar; a diff's file adds
 * a toned A/M/D/R letter and end-aligned `+n −n` counts in tabular figures.
 *
 * @param handle Runtime handle carrying the link's props.
 * @returns The render function producing the row's markup.
 * @example
 * <Tree.Leaf href="/blob/main/app/routes.ts" name="routes.ts" path="app/routes.ts" current />
 * @example
 * <Tree.Leaf href="#diff-routes" name="routes.ts" status="modified" statusLabel={t("files.modified")} additions={12} deletions={3} />
 */
Tree.Leaf = function TreeLeaf(handle: Handle<Tree.LeafProps>) {
	return () => {
		let {
			additions,
			children,
			current,
			deletions,
			frame,
			href,
			mix,
			name,
			path,
			status,
			statusLabel,
			...rest
		} = handle.props;
		let ambient = readAmbientDepth(handle);
		let depth = ambient === undefined ? DEFAULT_DEPTH : ambient + 1;
		let target = frame ?? readTreeFrame(handle);
		let Glyph = fileIcon(name);
		let counted = additions !== undefined || deletions !== undefined;

		return (
			<a
				{...rest}
				href={href}
				role={DEFAULT_CONTENT_ROLE}
				aria-level={depth + 1}
				data-tree-leaf=""
				data-search-value={name}
				data-status={status}
				data-rmx-target={target}
				aria-current={current ? "page" : undefined}
				{...{ [TREE_FILTER_TEXT_ATTRIBUTE]: path ?? name }}
				mix={mergeMix(
					[
						interactiveTransition(),
						relative(),
						hstack({ gap: 2, align: "center" }),
						rounded("md"),
						pb(1.5),
						pie(3),
						raw({
							paddingInlineStart: `calc(0.5rem + ${depth} * var(--ui-tree-indent, 1.25rem) + ${LEAF_GUTTER})`,
						}),
						fg("neutral.emphasis"),
						textDecoration("none"),
						outline("none"),
						text("sm"),
						media("(prefers-reduced-motion: reduce)", transitionDuration("0s")),
						when("&[hidden]", hidden()),
						when("& > svg", [shrink(), fg("neutral.muted")]),
						when("&:hover", bg("neutral.bg-tint-hover")),
						when("&:active", bg("neutral.bg-tint-pressed")),
						when("&:focus-visible", outline({ color: "brand.ring", width: 2, offset: -2 })),
						when('&[aria-current="page"]', [bg("brand.tint"), weight(500)]),
						when('&[aria-current="page"] > svg', fg("brand")),
						/** The accent bar marks the current file by shape, so it reads without its tint. */
						when(
							'&[aria-current="page"]::before',
							raw({
								content: '""',
								position: "absolute",
								insetBlock: "0.375rem",
								insetInlineStart: 0,
								inlineSize: "2px",
								borderRadius: "1px",
								backgroundColor: "var(--ui-brand-fg)",
							}),
						),
						when('&[data-status="deleted"] > [data-slot="tree-leaf-name"]', [
							textDecoration("line-through"),
							fg("neutral.muted"),
						]),
					],
					mix,
				)}
			>
				<Glyph size={16} aria-hidden="true" />
				<span data-slot="tree-leaf-name" mix={[minIs(0), truncate()]}>
					{children ?? name}
				</span>
				{status || counted ? (
					<span
						data-slot="tree-leaf-meta"
						mix={[mis("auto"), hstack({ gap: 2, align: "center" }), shrink(), text("xs")]}
					>
						{counted ? (
							<span data-slot="tree-counts" mix={[hstack({ gap: 1 }), tabularNums(), nowrap()]}>
								{additions !== undefined ? (
									<span mix={[fg("success")]}>{`+${additions}`}</span>
								) : null}
								{deletions !== undefined ? (
									<span mix={[fg("danger")]}>{`−${deletions}`}</span>
								) : null}
							</span>
						) : null}
						{status ? (
							<span
								data-slot="tree-status"
								aria-hidden="true"
								mix={[
									center(),
									is(4),
									bs(4),
									rounded("sm"),
									border({ color: "currentColor", width: 1, style: "solid" }),
									fg(STATUS_TONES[status]),
									weight(600),
									raw({ fontSize: "0.625rem", lineHeight: 1 }),
								]}
							>
								{STATUS_LETTERS[status]}
							</span>
						) : null}
						{status && statusLabel ? <span mix={[visuallyHidden()]}>{statusLabel}</span> : null}
					</span>
				) : null}
			</a>
		);
	};
};

/**
 * Renders a "Go to file" field over a tree: a GET form (`?filter=` by default), so without
 * script the server renders the narrowed tree with {@link treeFilterMatches}. The
 * {@link TreeFilterField} island applies {@link treeFilter} to narrow it on every keystroke.
 *
 * @param handle Runtime handle carrying the form's props.
 * @returns The render function producing the form.
 * @example
 * <Tree.Filter tree="files" label={t("files.filter")} placeholder={t("files.goToFile")} value={url.searchParams.get("filter") ?? ""} />
 */
Tree.Filter = function TreeFilterForm(handle: Handle<Tree.FilterProps>) {
	return () => {
		let { label, name, params, placeholder, tree, value, ...rest } = handle.props;

		return (
			<form {...rest} method="get" role="search" data-slot="tree-filter">
				{Object.entries(params ?? {}).map(([key, param]) => (
					<input type="hidden" name={key} value={param} />
				))}
				<TreeFilterField
					tree={tree}
					label={label}
					name={name ?? DEFAULT_FILTER_PARAM}
					value={value}
					placeholder={placeholder}
				/>
			</form>
		);
	};
};

/**
 * Renders the line a tree shows while its filter matches no file, such as "No file matches",
 * inside the tree or beside it with `tree` naming the tree's id. It stays hidden until
 * {@link treeFilter} narrows the tree to nothing, and is announced then.
 *
 * @param handle Runtime handle carrying the paragraph's props.
 * @returns The render function producing the hidden message.
 * @example <Tree.NoMatches tree="files">{t("files.noMatches")}</Tree.NoMatches>
 */
Tree.NoMatches = function TreeNoMatches(handle: Handle<Tree.NoMatchesProps>) {
	return () => {
		let { children, mix, tree, ...rest } = handle.props;
		return (
			<p
				{...rest}
				hidden
				role="status"
				data-tree-no-matches={tree ?? ""}
				mix={mergeMix(
					[
						raw({ margin: 0 }),
						pi(2),
						pb(3),
						text("sm"),
						fg("neutral.muted"),
						when("&[hidden]", hidden()),
					],
					mix,
				)}
			>
				{children}
			</p>
		);
	};
};

/**
 * Client island behind {@link Tree.Filter}: the search field, whose `treeFilter()` narrows
 * the tree as the reader types. Loads from `@sdxc/ui/app/tree#TreeFilterField` once the
 * app's browser entry maps it; until then the field submits its form.
 */
export const TreeFilterField: EntryComponent<Tree.FilterFieldProps> = clientEntry(
	"@sdxc/ui/app/tree#TreeFilterField",
	function TreeFilterField(handle: Handle<Tree.FilterFieldProps>) {
		return () => {
			let { label, name, placeholder, tree, value } = handle.props;
			return (
				<SearchField.Input
					name={name}
					defaultValue={value}
					aria-label={label}
					aria-controls={tree}
					placeholder={placeholder}
					autocomplete="off"
					mix={[treeFilter({ tree })]}
				/>
			);
		};
	},
);

/**
 * Client island behind {@link Tree.Navigation}: a hidden marker whose `treeNavigation()`
 * walks the rows of the tree it sits in. Loads from `@sdxc/ui/app/tree#TreeNavigation` once
 * the app's browser entry maps it; until then every row stays reachable by Tab.
 */
export const TreeNavigation: EntryComponent<Tree.NavigationProps> = clientEntry(
	"@sdxc/ui/app/tree#TreeNavigation",
	function TreeNavigation(handle: Handle<Tree.NavigationProps>) {
		return () => (
			<span
				mix={[hidden(), treeNavigation({ labels: handle.props.labels, within: TREE_SELECTOR })]}
			/>
		);
	},
);

/**
 * Adds the keys as the {@link TreeNavigation} island running {@link treeNavigation}: ↑↓ and
 * `j`/`k` between visible rows, → opens or enters a folder, ← closes it or goes up, Home/End
 * and type-ahead. Without script every row is a Tab stop. Place it first inside {@link Tree}.
 *
 * @param handle Runtime handle carrying the keys' help-sheet copy.
 * @returns The render function producing the island.
 * @example <Tree aria-label={t("files.title")} frame="main"><Tree.Navigation labels={{ group: t("keys.files") }} />…</Tree>
 */
Tree.Navigation = function TreeNavigationPart(handle: Handle<Tree.NavigationProps>) {
	return () => <TreeNavigation {...handle.props} />;
};
