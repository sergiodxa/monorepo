/**
 * A project's files with a folded directory, a gap and the file the page is about, and a small tree
 * under a caption.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { FileTree } from "./file-tree.js";

/** A file or directory; `"…"` stands for entries left out. */
type Entry =
	| "…"
	| {
			name: string;
			comment?: string;
			highlight?: boolean;
			collapsed?: boolean;
			children?: Entry[];
	  };

/** An app's top folders. */
const PROJECT: Entry[] = [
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

/** The three files a guide adds, each with what it holds. */
const JOB: Entry[] = [
	{ name: "index.ts", comment: "names every job and the data it takes" },
	{ name: "send-digest.ts", comment: "what the job does", highlight: true },
	{ name: "send-digest.test.ts", comment: "runs it with a fake mailer" },
];

/** Props accepted by {@link Layout}. */
interface LayoutProps {
	label: string;
	title?: string;
	entries: readonly Entry[];
}

/** The entries, with every one holding `children` drawn as a directory and `"…"` as a gap. */
function Layout(handle: Handle<LayoutProps>) {
	return () => {
		let { label, title, entries } = handle.props;
		return (
			<FileTree>
				{title ? <FileTree.Title>{title}</FileTree.Title> : null}
				<FileTree.List
					aria-label={label}
					items={entries}
					childrenOf={(entry) => (entry === "…" ? undefined : entry.children)}
				>
					{(entry, index) => {
						if (entry === "…") {
							return <FileTree.More key={`more-${index}`} aria-label="More files" />;
						}
						if (entry.children) {
							return (
								<FileTree.Directory
									key={entry.name}
									name={entry.name}
									collapsed={entry.collapsed}
								/>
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
	};
}

export default {
	project: () => <Layout label="Project layout" entries={PROJECT} />,
	captioned: () => <Layout label="Files of the digest job" title="app/jobs" entries={JOB} />,
} satisfies Stories;
