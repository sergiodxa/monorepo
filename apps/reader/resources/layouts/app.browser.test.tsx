/**
 * Holds the sidebar's rail to its own width: every feed's mark stays inside it, the ones filed in a
 * folder included.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RenderResult } from "remix/component/test";

import { AppShell } from "@sdxc/ui/app/app-shell";
import { render } from "remix/component/test";
import { afterEach, expect, test, vi } from "vitest";
import { page } from "vitest/browser";

import "@sdxc/ui/reset.css";
import "~/resources/css/colors.css";
import "@sdxc/ui/theme.css";

vi.doMock("~/resources/layouts/document", () => ({ default: () => () => null }));

const { SidebarFeeds } = await import("~/resources/layouts/app");

let mounted: RenderResult | undefined;

afterEach(() => {
	mounted?.cleanup();
	mounted = undefined;
});

/** Mounts a sidebar holding one folder with one feed, and returns the two rows. */
function mountSidebar(collapsed: boolean) {
	let count = { unreadCount: 0, unreadLabel: null };
	mounted = render(
		<AppShell id="app" collapsed={collapsed}>
			<AppShell.Sidebar aria-label="Sections">
				<AppShell.Nav aria-label="Sections">
					<SidebarFeeds
						searches={[]}
						searchesLabel="Saved searches"
						pinned={null}
						quiet={null}
						feeds={[]}
						foldersLabel="Folders"
						folders={[
							{
								id: "news",
								title: "News",
								href: "/folders/news",
								feeds: [{ id: "harbor", title: "Harbor Daily", imageUrl: null, ...count }],
								...count,
							},
						]}
						label="Feeds"
						listLabel="Followed feeds"
						currentPath="/reading"
					/>
				</AppShell.Nav>
			</AppShell.Sidebar>
			<AppShell.Content>
				<AppShell.Topbar menuLabel="Show" collapseLabel="Collapse" />
			</AppShell.Content>
		</AppShell>,
	);
	return [...mounted.container.querySelectorAll('[data-slot="app-shell-icon"]')].map((icon) =>
		icon.getBoundingClientRect(),
	);
}

test("lines up a filed feed's mark with its folder's in the rail", async () => {
	await page.viewport(1280, 800);
	let [folder, feed] = mountSidebar(true);

	expect(feed?.left).toBeCloseTo(folder?.left ?? 0, 0);
});

test("indents a filed feed under its folder in the open sidebar", async () => {
	await page.viewport(1280, 800);
	let [folder, feed] = mountSidebar(false);

	expect((feed?.left ?? 0) - (folder?.left ?? 0)).toBeCloseTo(18, 0);
});
