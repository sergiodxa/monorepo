/**
 * Files in their folders: a repository that opens, walks with the arrow keys and selects, a pull
 * request's changed files with a filter, and a folder with nothing in it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry } from "@remix-run/component";
import { FileBracesIcon, FileCodeIcon, FolderIcon } from "@sdxc/icons";
import { vstack } from "@sdxc/u/layout";
import { is, maxIs } from "@sdxc/u/size";

import { Text } from "../components/text.js";
import { whileLive } from "../mixins/index.js";

import { SelectionModel } from "./behaviors/selection-model.js";
import { treeKeys } from "./mixins/tree-keys.js";
import { Tree } from "./tree.js";

/** Every row of the repository, in the order the arrow keys walk them. */
const KEYS = [
	"packages",
	"packages/ui",
	"packages/ui/components",
	"packages/ui/components/tree.tsx",
	"packages/ui/components/table.tsx",
	"packages/ui/mixins",
	"packages/ui/mixins/tree-keys.ts",
	"packages/ui/package.json",
	"packages/result",
	"packages/result/index.ts",
];

/** One changed file as a pull request lists it. */
interface ChangedFile {
	path: string;
	status: Tree.LeafStatus;
	additions?: number;
	deletions?: number;
}

/** What a screen reader hears for each status letter. */
const STATUS_LABELS: Record<Tree.LeafStatus, string> = {
	added: "Added",
	modified: "Modified",
	deleted: "Deleted",
	renamed: "Renamed",
};

/** The pull request's files under `src/lexer`. */
const LEXER: ChangedFile[] = [
	{ path: "src/lexer/chars.ts", status: "modified", additions: 7, deletions: 2 },
	{ path: "src/lexer/identifier.ts", status: "modified", additions: 18, deletions: 4 },
	{ path: "src/lexer/legacy-ascii.ts", status: "deleted", deletions: 61 },
	{ path: "src/lexer/unicode.ts", status: "added", additions: 96 },
];

/** The pull request's tests. */
const TESTS: ChangedFile[] = [
	{ path: "test/lexer/identifier.test.ts", status: "modified", additions: 42, deletions: 3 },
	{ path: "test/lexer/unicode.test.ts", status: "renamed", additions: 5, deletions: 5 },
];

/** What a folder row needs. */
interface FolderProps {
	path: string;
	name: string;
	open?: boolean;
	children: RemixNode;
}

/** A folder's row and what it holds. */
function Folder(handle: Handle<FolderProps>) {
	return () => (
		<Tree.Item id={handle.props.path.replaceAll("/", "-")} open={handle.props.open}>
			<Tree.ItemContent
				data-tree-item={handle.props.path}
				aria-expanded={handle.props.open ? "true" : "false"}
			>
				<Tree.ExpandButton />
				<FolderIcon size={16} aria-hidden="true" />
				{handle.props.name}
			</Tree.ItemContent>
			{handle.props.children}
		</Tree.Item>
	);
}

/** A file's row, named by the last part of its path. */
function File(handle: Handle<{ path: string }>) {
	return () => {
		let { path } = handle.props;
		return (
			<Tree.Item id={path.replaceAll(/[/.]/g, "-")}>
				<Tree.ItemContent data-tree-item={path}>
					{path.endsWith(".json") ? (
						<FileBracesIcon size={16} aria-hidden="true" />
					) : (
						<FileCodeIcon size={16} aria-hidden="true" />
					)}
					{path.split("/").at(-1)}
				</Tree.ItemContent>
			</Tree.Item>
		);
	};
}

/** A changed file's row, linking to its diff. */
function ChangedLeaf(handle: Handle<{ file: ChangedFile }>) {
	return () => {
		let { file } = handle.props;
		return (
			<Tree.Leaf
				href={`/acme/delta/pull/412/files?file=${encodeURIComponent(file.path)}`}
				name={file.path.split("/").at(-1) ?? file.path}
				path={file.path}
				current={file.path === "src/lexer/identifier.ts"}
				status={file.status}
				statusLabel={STATUS_LABELS[file.status]}
				additions={file.additions}
				deletions={file.deletions}
			/>
		);
	};
}

/** The repository, whose rows Enter selects. */
export const Repository = clientEntry(import.meta.url, function Repository(handle: Handle) {
	let model = new SelectionModel({
		mode: "multiple",
		keys: KEYS,
		selectedKeys: ["packages/ui/package.json"],
	});

	whileLive(handle, (selection: SelectionModel, signal) => {
		selection.addEventListener("change", () => void handle.update(), { signal });
	})(model);

	return () => (
		<div mix={[vstack({ gap: 2, align: "stretch" }), is("full"), maxIs("24rem")]}>
			<Tree aria-label="Repository files" aria-multiselectable="true" mix={treeKeys(model)}>
				<Folder path="packages" name="packages" open>
					<Folder path="packages/ui" name="ui" open>
						<Folder path="packages/ui/components" name="components">
							<File path="packages/ui/components/tree.tsx" />
							<File path="packages/ui/components/table.tsx" />
						</Folder>
						<Folder path="packages/ui/mixins" name="mixins">
							<File path="packages/ui/mixins/tree-keys.ts" />
						</Folder>
						<File path="packages/ui/package.json" />
					</Folder>
					<Folder path="packages/result" name="result">
						<File path="packages/result/index.ts" />
					</Folder>
				</Folder>
			</Tree>
			<Text>{model.size === 0 ? "Nothing selected" : `${model.size} selected`}</Text>
		</div>
	);
});

export default {
	repository: () => <Repository />,
	changedFiles: () => (
		<div mix={[vstack({ gap: 2, align: "stretch" }), is("full"), maxIs("24rem")]}>
			<Tree.Filter
				tree="changed-files"
				label="Filter changed files"
				placeholder="Filter changed files…"
				action="?"
			/>
			<Tree id="changed-files" aria-label="Changed files">
				<Tree.Navigation labels={{ group: "Changed files" }} />
				<Folder path="src" name="src" open>
					<Folder path="src/lexer" name="lexer" open>
						{LEXER.map((file) => (
							<ChangedLeaf key={file.path} file={file} />
						))}
					</Folder>
				</Folder>
				<Folder path="test/lexer" name="test/lexer" open>
					{TESTS.map((file) => (
						<ChangedLeaf key={file.path} file={file} />
					))}
				</Folder>
			</Tree>
		</div>
	),
	empty: () => (
		<Tree aria-label="Files" data-empty mix={is("20rem")}>
			No files in this folder yet.
		</Tree>
	),
} satisfies Stories;
