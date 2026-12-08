/**
 * A project layout drawn as a tree from the caller's own entries: directories are native
 * `<details>` that fold without JavaScript, files carry an icon for their type, the file a
 * page is about stands out as an accent pill, and comments sit muted beside an entry.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, Props as TagProps, RemixNode } from "@remix-run/component";

import { EllipsisIcon, FolderIcon, FolderOpenIcon } from "@sdxc/icons";
import { bg, border, borderEdge, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { cursor, listStyle, mergeMix, raw } from "@sdxc/u/general";
import { hidden, hstack, inlineFlex, shrink, vstack } from "@sdxc/u/layout";
import { overflowX } from "@sdxc/u/overflow";
import { m, minIs, mis, p, pi, pis } from "@sdxc/u/size";
import { focusVisible, when } from "@sdxc/u/state";
import { font, nowrap, text, weight } from "@sdxc/u/typography";

import { fileIcon } from "../utils/file-icon.js";
import { itemKey } from "../utils/item-key.js";

/** Matches an icon inside the summary row of an open directory, and only that directory's. */
const OPEN_ROW = ":is(details[open] > summary) &";

/**
 * Prop types for {@link FileTree} and its parts.
 */
export namespace FileTree {
	/** Native `<div>` attributes, with a {@link FileTree.Title} and a {@link FileTree.List} as children. */
	export interface Props extends TagProps<"div"> {}

	/** Native `<p>` attributes, with the project or directory the tree shows as children. */
	export interface TitleProps extends TagProps<"p"> {}

	/**
	 * Native `<ul>` attributes plus the entries, drawn by the render function given as
	 * children: a {@link FileTree.File}, {@link FileTree.Directory} or {@link FileTree.More}.
	 *
	 * @template T The caller's own record for one entry.
	 */
	export interface ListProps<T> extends Omit<TagProps<"ul">, "children"> {
		items: readonly T[];
		/** Draws one entry, at every depth of the tree. */
		children: (item: T, index: number) => RemixNode;
		/** A directory's entries, drawn inside the {@link FileTree.Directory} its item renders. */
		childrenOf?: (item: T) => readonly T[] | undefined;
		/** Names the tree for assistive technology, such as "Project layout". */
		"aria-label": string;
	}

	/** Native `<li>` attributes for one file or directory; the children are its comment. */
	export interface EntryProps extends TagProps<"li"> {
		name: string;
		/** Marks the entry the surrounding page is about, drawn as an accent pill. */
		highlight?: boolean;
	}

	/** {@link FileTree.EntryProps} plus how the directory first renders. */
	export interface DirectoryProps extends EntryProps {
		/** Renders the directory folded; directories render open by default. */
		collapsed?: boolean;
	}

	/** Native `<li>` attributes; `aria-label` says what it stands for, such as "More files". */
	export interface MoreProps extends Omit<TagProps<"li">, "children"> {}

	/** What a list shares with every directory it draws, so nested levels draw the same way. */
	export interface Context {
		render: (item: unknown, index: number) => RemixNode;
		childrenOf: ((item: unknown) => readonly unknown[] | undefined) | undefined;
	}
}

/**
 * Renders the tree's card: a `.Title` caption and the `.List` of entries, in a box that
 * scrolls sideways on its own when a deep path is wider than the page.
 *
 * @param handle Runtime handle carrying the host `<div>`'s props.
 * @returns The render function producing the tree's markup.
 * @example
 * <FileTree>
 * 	<FileTree.Title>my-app</FileTree.Title>
 * 	<FileTree.List aria-label="Project layout" items={entries} childrenOf={(entry) => entry.children}>
 * 		{(entry) => entry.children ? <FileTree.Directory key={entry.name} name={entry.name} /> : <FileTree.File key={entry.name} name={entry.name} highlight={entry.highlight}>{entry.comment}</FileTree.File>}
 * 	</FileTree.List>
 * </FileTree>
 */
export function FileTree(handle: Handle<FileTree.Props>) {
	return () => {
		let { mix, ...rest } = handle.props;

		return (
			<div
				{...rest}
				data-slot="file-tree"
				mix={mergeMix(
					[
						vstack({ gap: 2, align: "stretch" }),
						minIs(0),
						p(3, 4),
						rounded("lg"),
						bg("neutral.tint"),
						border({ color: "neutral.border", width: 1, style: "solid" }),
						overflowX("auto"),
						font("mono"),
						text("sm"),
					],
					mix,
				)}
			/>
		);
	};
}

/**
 * The top level of entries as a list, which keeps each entry's count and position available
 * to screen readers. Every item is drawn by the render function; a directory's entries,
 * read through `childrenOf`, are drawn by the same function one level in.
 *
 * @param handle Runtime handle carrying the list's props.
 * @returns The render function producing the list.
 * @template T The caller's own record for one entry.
 */
FileTree.List = function FileTreeList<T>(handle: Handle<FileTree.ListProps<T>, FileTree.Context>) {
	return () => {
		let { childrenOf, children, items, ...rest } = handle.props;
		handle.context.set({
			render: children as FileTree.Context["render"],
			childrenOf: childrenOf as FileTree.Context["childrenOf"],
		});
		return <Level {...rest} items={items} />;
	};
};

namespace Level {
	export interface Props extends Omit<TagProps<"ul">, "children"> {
		items: readonly unknown[];
	}
}

/** One level of the tree, each item drawn inside a {@link EntryScope} holding its entries. */
function Level(handle: Handle<Level.Props>) {
	return () => {
		let { items, mix, ...rest } = handle.props;
		let list = handle.context.get(FileTree.List) as FileTree.Context | undefined;
		if (!list) return null;
		let { childrenOf, render } = list;

		return (
			<ul
				{...rest}
				data-slot="file-tree-list"
				data-not-typeset=""
				mix={mergeMix([listStyle("none"), m(0), p(0), vstack({ gap: 0.5, align: "start" })], mix)}
			>
				{items.map((item, index) => {
					let node = render(item, index);
					return (
						<EntryScope key={itemKey(node, index)} entries={childrenOf?.(item) ?? []}>
							{node}
						</EntryScope>
					);
				})}
			</ul>
		);
	};
}

namespace EntryScope {
	export interface Props {
		entries: readonly unknown[];
		children?: RemixNode;
	}
}

/** Hands the directory drawn inside it the entries its item holds. */
function EntryScope(handle: Handle<EntryScope.Props, readonly unknown[]>) {
	return () => {
		handle.context.set(handle.props.entries);
		return <>{handle.props.children}</>;
	};
}

/**
 * The placeholder standing for entries the tree leaves out, drawn as an ellipsis; give it an
 * `aria-label` such as "More files".
 *
 * @param handle Runtime handle carrying the item's props.
 * @returns The render function producing the placeholder.
 */
FileTree.More = function FileTreeMore(handle: Handle<FileTree.MoreProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<li {...rest} data-slot="file-tree-more" mix={mergeMix([m(0), fg("neutral.muted")], mix)}>
				<span mix={[hstack({ gap: 2, align: "center" })]}>
					<EllipsisIcon size={16} aria-hidden="true" />
				</span>
			</li>
		);
	};
};

/**
 * A file row: the icon for its type, its name and the comment given as children.
 *
 * @param handle Runtime handle carrying the entry's props.
 * @returns The render function producing the file's row.
 */
FileTree.File = function FileTreeFile(handle: Handle<FileTree.EntryProps>) {
	return () => {
		let { children, highlight, mix, name, ...rest } = handle.props;
		let Glyph = fileIcon(name);

		return (
			<li {...rest} data-slot="file-tree-file" mix={mergeMix([m(0)], mix)}>
				<Row name={name} highlight={highlight} comment={children} directory={false}>
					<Glyph size={16} aria-hidden="true" />
				</Row>
			</li>
		);
	};
};

/**
 * A directory whose row toggles a native `<details>` holding its entries, drawn by the
 * list's render function one level in. Its icon swaps between closed and open folders.
 *
 * @param handle Runtime handle carrying the entry's props.
 * @returns The render function producing the directory.
 */
FileTree.Directory = function FileTreeDirectory(handle: Handle<FileTree.DirectoryProps>) {
	return () => {
		let { children, collapsed, highlight, mix, name, ...rest } = handle.props;
		let entries = (handle.context.get(EntryScope) as readonly unknown[] | undefined) ?? [];

		return (
			<li {...rest} data-slot="file-tree-directory" mix={mergeMix([m(0), minIs(0)], mix)}>
				<details open={!collapsed}>
					<summary
						mix={[
							listStyle("none"),
							cursor("pointer"),
							rounded("sm"),
							when("&::-webkit-details-marker", raw({ display: "none" })),
							focusVisible(
								raw({ outline: "2px solid var(--ui-brand-ring)", outlineOffset: "1px" }),
							),
						]}
					>
						<Row name={name} highlight={highlight} comment={children} directory>
							<span
								data-slot="file-tree-folder-closed"
								mix={[inlineFlex(), when(OPEN_ROW, hidden())]}
							>
								<FolderIcon size={16} aria-hidden="true" />
							</span>
							<span
								data-slot="file-tree-folder-open"
								mix={[hidden(), when(OPEN_ROW, inlineFlex())]}
							>
								<FolderOpenIcon size={16} aria-hidden="true" />
							</span>
						</Row>
					</summary>
					<div
						mix={[
							mis(2),
							pis(4),
							raw({ paddingBlockStart: "0.125rem" }),
							borderEdge("inline-start", { color: "neutral.border", width: 1, style: "solid" }),
						]}
					>
						<Level items={entries} />
					</div>
				</details>
			</li>
		);
	};
};

namespace Row {
	export interface Props {
		name: string;
		highlight?: boolean;
		comment?: RemixNode;
		directory: boolean;
		/** The entry's icon. */
		children: RemixNode;
	}
}

/** Draws one entry's icon, name (as a pill when highlighted) and comment on one line. */
function Row(handle: Handle<Row.Props>) {
	return () => {
		let { children, comment, directory, highlight, name } = handle.props;
		let hasComment = comment !== undefined && comment !== null && comment !== "";

		return (
			<span
				data-slot="file-tree-row"
				mix={[inlineFlex(), hstack({ gap: 2, align: "center" }), nowrap()]}
			>
				<span
					data-slot="file-tree-icon"
					mix={[inlineFlex(), shrink(0), fg(directory ? "brand" : "neutral.muted")]}
				>
					{children}
				</span>
				<span
					data-slot="file-tree-name"
					data-highlight={highlight ? "" : undefined}
					mix={
						highlight
							? [
									pi(1.5),
									rounded("full"),
									bg("brand.tint"),
									fg("brand.emphasis"),
									weight("semibold"),
								]
							: [fg("neutral.emphasis")]
					}
				>
					{name}
				</span>
				{hasComment ? (
					<span data-slot="file-tree-comment" mix={[fg("neutral.muted")]}>
						{comment}
					</span>
				) : null}
			</span>
		);
	};
}

/**
 * The caption above the tree, muted, naming the project or directory the tree shows.
 *
 * @param handle Runtime handle carrying the paragraph's props.
 * @returns The render function producing the caption.
 */
FileTree.Title = function FileTreeTitle(handle: Handle<FileTree.TitleProps>) {
	return () => {
		let { mix, ...rest } = handle.props;
		return (
			<p {...rest} data-slot="file-tree-title" mix={mergeMix([m(0), fg("neutral.muted")], mix)} />
		);
	};
};
