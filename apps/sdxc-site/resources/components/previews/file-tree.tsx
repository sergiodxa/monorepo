/**
 * Live preview for `FileTree`: an app's layout with the routes file the page is about
 * highlighted, short comments, a folded directory and a placeholder for files left out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { is } from "@sdxc/u/size";
import { FileTree } from "@sdxc/ui/docs";

/** A file or directory as the app records it; `"…"` stands for entries left out. */
type Entry =
	| "…"
	| {
			name: string;
			comment?: string;
			highlight?: boolean;
			collapsed?: boolean;
			children?: Entry[];
	  };

/** The tree both the source and the markup draw. */
const NODES: Entry[] = [
	{
		name: "app",
		children: [
			{ name: "http", children: [{ name: "controllers", children: [{ name: "home.tsx" }, "…"] }] },
			{ name: "jobs", collapsed: true, children: [{ name: "send-digest.ts" }] },
		],
	},
	{
		name: "routes",
		children: [{ name: "web.ts", highlight: true, comment: "every URL the app serves" }],
	},
	{ name: "database", children: [{ name: "seed.ts" }] },
	{ name: "package.json" },
	{ name: "README.md" },
];

/** The source the page shows, matching the markup below. */
const CODE = `<FileTree>
	<FileTree.List
		aria-label="Project layout"
		items={entries}
		childrenOf={(entry) => (entry === "…" ? undefined : entry.children)}
	>
		{(entry, index) => {
			if (entry === "…") return <FileTree.More key={\`more-\${index}\`} aria-label="More files" />;
			if (entry.children) {
				return <FileTree.Directory key={entry.name} name={entry.name} collapsed={entry.collapsed} />;
			}
			return (
				<FileTree.File key={entry.name} name={entry.name} highlight={entry.highlight}>
					{entry.comment}
				</FileTree.File>
			);
		}}
	</FileTree.List>
</FileTree>`;

/** The layout, every entry with `children` drawn as a directory and `"…"` as a gap. */
function Layout(handle: Handle<{ entries: readonly Entry[] }>) {
	return () => (
		<FileTree>
			<FileTree.List
				aria-label="Project layout"
				items={handle.props.entries}
				childrenOf={(entry) => (entry === "…" ? undefined : entry.children)}
			>
				{(entry, index) => {
					if (entry === "…") return <FileTree.More key={`more-${index}`} aria-label="More files" />;
					if (entry.children) {
						return (
							<FileTree.Directory key={entry.name} name={entry.name} collapsed={entry.collapsed} />
						);
					}
					return (
						<FileTree.File key={entry.name} name={entry.name} highlight={entry.highlight}>
							{entry.comment}
						</FileTree.File>
					);
				}}
			</FileTree.List>
		</FileTree>
	);
}

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div mix={[is("full")]}>
			<Layout entries={NODES} />
		</div>
	),
};
