/**
 * The list of every story, grouped by the folder its file is in, with a field that narrows it
 * while typing. An island, so the filter and the list's scroll outlive opening a story; before
 * its script loads the whole list is there as plain links.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { EntryComponent, Handle } from "@remix-run/component";

import { clientEntry, css, on } from "@remix-run/component";

import type { View } from "./view.js";

import { viewHref } from "./view.js";

/** One file as the list shows it. */
export type SidebarFile = {
	/** The file's path from the app's root, without its suffix. */
	id: string;
	/** Whether the file could not be loaded, which its own page explains. */
	failed: boolean;
	/** Names, in the file's order. */
	stories: string[];
};

/** What the page gives the island. */
export type SidebarProps = { files: SidebarFile[]; view: View };

/** The files in one folder, under the folder's path. */
interface Folder {
	path: string;
	files: Array<{ file: SidebarFile; name: string }>;
}

/** Groups files by folder, keeping both in the order they came. */
function byFolder(files: readonly SidebarFile[]): Folder[] {
	let folders = new Map<string, Folder>();
	for (let file of files) {
		let slash = file.id.lastIndexOf("/");
		let path = slash === -1 ? "" : file.id.slice(0, slash);
		let folder = folders.get(path) ?? { path, files: [] };
		folder.files.push({ file, name: file.id.slice(slash + 1) });
		folders.set(path, folder);
	}
	return [...folders.values()];
}

/** Looks of one row, shared by files and the stories under them. */
const ROW = css({
	display: "flex",
	justifyContent: "space-between",
	gap: "8px",
	padding: "4px 8px",
	borderRadius: "5px",
	color: "inherit",
	textDecoration: "none",
	overflowWrap: "anywhere",
	"&:hover": { background: "var(--hover)" },
	'&[aria-current="page"]': { background: "var(--accent)", color: "var(--on-accent)" },
});

const LIST = css({ listStyle: "none", margin: 0, padding: 0 });

/**
 * Lists the files. The open file shows its stories, and while filtering, so does every file
 * with a story that matches.
 */
export const Sidebar: EntryComponent<SidebarProps> = clientEntry(
	import.meta.url,
	function Sidebar(handle: Handle<SidebarProps>) {
		let filter = "";

		/** The file with the stories that match, or `null` when nothing in it does. */
		function narrow(file: SidebarFile): SidebarFile | null {
			let words = filter.toLowerCase().split(/\s+/).filter(Boolean);
			let matches = (text: string) => words.every((word) => text.toLowerCase().includes(word));
			if (matches(file.id)) return file;
			let stories = file.stories.filter((story) => matches(`${file.id}/${story}`));
			return stories.length > 0 ? { ...file, stories } : null;
		}

		return () => {
			let { files, view } = handle.props;
			let shown = files.map(narrow).filter((file) => file !== null);

			return (
				<nav aria-label="Stories">
					<input
						type="search"
						aria-label="Filter stories"
						placeholder="Filter stories"
						autoComplete="off"
						mix={[
							css({
								position: "sticky",
								top: 0,
								zIndex: 1,
								boxSizing: "border-box",
								inlineSize: "100%",
								padding: "6px 8px",
								font: "inherit",
								color: "inherit",
								background: "var(--surface)",
								border: "1px solid var(--line)",
								borderRadius: "6px",
							}),
							on("input", (event) => {
								filter = event.currentTarget.value;
								void handle.update();
							}),
						]}
					/>
					{shown.length === 0 && filter !== "" && (
						<p mix={css({ margin: "16px 8px", color: "var(--muted)" })}>No story matches.</p>
					)}
					{byFolder(shown).map((folder) => (
						<section key={folder.path}>
							<h2
								mix={css({
									margin: "16px 8px 4px",
									font: "inherit",
									fontSize: "12px",
									color: "var(--muted)",
									overflowWrap: "anywhere",
								})}
							>
								{folder.path || "."}
							</h2>
							<ul mix={LIST}>
								{folder.files.map(({ file, name }) => {
									let isOpen = view.story === file.id || view.story?.startsWith(`${file.id}/`);
									return (
										<li key={file.id}>
											<a
												href={viewHref({
													...view,
													story: [file.id, ...file.stories.slice(0, 1)].join("/"),
												})}
												aria-current={view.story === file.id ? "page" : undefined}
												mix={ROW}
											>
												{name}
												{file.failed ? (
													<span mix={css({ color: "var(--failed)" })}>failed</span>
												) : (
													<span
														aria-hidden="true"
														mix={css({ color: "var(--muted)", fontVariantNumeric: "tabular-nums" })}
													>
														{file.stories.length}
													</span>
												)}
											</a>
											{(isOpen || filter !== "") && file.stories.length > 0 && (
												<ul mix={[LIST, css({ marginInlineStart: "12px" })]}>
													{file.stories.map((story) => {
														let id = `${file.id}/${story}`;
														return (
															<li key={story}>
																<a
																	href={viewHref({ ...view, story: id })}
																	aria-current={view.story === id ? "page" : undefined}
																	mix={ROW}
																>
																	{story}
																</a>
															</li>
														);
													})}
												</ul>
											)}
										</li>
									);
								})}
							</ul>
						</section>
					))}
				</nav>
			);
		};
	},
);
