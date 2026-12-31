/**
 * An editor's menu bar, one tab stop with arrows between its menus, and one entry disabled.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { clientEntry } from "@remix-run/component";
import { grow } from "@sdxc/u/layout";

import { Keyboard } from "../components/keyboard.js";
import { Menu } from "../components/menu.js";
import { menuKeys } from "../mixins/index.js";

import { Menubar } from "./menubar.js";
import { menubarKeys } from "./mixins/menubar-keys.js";

/** An editor's menu bar, hydrated so the row is one tab stop with arrows between triggers. */
export const EditorMenubar = clientEntry(import.meta.url, function EditorMenubar() {
	return () => (
		<Menubar aria-label="Editor" mix={[menubarKeys()]}>
			<Menubar.Trigger commandfor="menubar-file">File</Menubar.Trigger>
			<Menu id="menubar-file" aria-label="File" mix={[menuKeys()]}>
				<Menu.Item>
					<span mix={[grow()]}>New document</span>
					<Keyboard>⌘N</Keyboard>
				</Menu.Item>
				<Menu.Item>
					<span mix={[grow()]}>Open…</span>
					<Keyboard>⌘O</Keyboard>
				</Menu.Item>
				<Menu.Separator />
				<Menu.Item>
					<span mix={[grow()]}>Save</span>
					<Keyboard>⌘S</Keyboard>
				</Menu.Item>
				<Menu.Item disabled>
					<span mix={[grow()]}>Save as…</span>
				</Menu.Item>
			</Menu>

			<Menubar.Trigger commandfor="menubar-edit">Edit</Menubar.Trigger>
			<Menu id="menubar-edit" aria-label="Edit" mix={[menuKeys()]}>
				<Menu.Item>
					<span mix={[grow()]}>Undo</span>
					<Keyboard>⌘Z</Keyboard>
				</Menu.Item>
				<Menu.Item>
					<span mix={[grow()]}>Redo</span>
					<Keyboard>⇧⌘Z</Keyboard>
				</Menu.Item>
				<Menu.Separator />
				<Menu.Item>
					<span mix={[grow()]}>Find and replace</span>
					<Keyboard>⌘F</Keyboard>
				</Menu.Item>
			</Menu>

			<Menubar.Trigger commandfor="menubar-view">View</Menubar.Trigger>
			<Menu id="menubar-view" aria-label="View" mix={[menuKeys()]}>
				<Menu.Item aria-selected="true">Outline</Menu.Item>
				<Menu.Item>Preview</Menu.Item>
				<Menu.Item>Split</Menu.Item>
			</Menu>

			<Menubar.Trigger commandfor="menubar-insert">Insert</Menubar.Trigger>
			<Menu id="menubar-insert" aria-label="Insert" mix={[menuKeys()]}>
				<Menu.Item>Image</Menu.Item>
				<Menu.Item>Table</Menu.Item>
				<Menu.Item>Code block</Menu.Item>
			</Menu>

			<Menubar.Trigger commandfor="menubar-help">Help</Menubar.Trigger>
			<Menu id="menubar-help" aria-label="Help" mix={[menuKeys()]}>
				<Menu.Item href="/docs">Documentation</Menu.Item>
				<Menu.Item href="/docs/components">Component catalogue</Menu.Item>
				<Menu.Separator />
				<Menu.Item>Keyboard shortcuts</Menu.Item>
			</Menu>

			<Menubar.Trigger commandfor="menubar-history" aria-disabled="true">
				History
			</Menubar.Trigger>
			<Menu id="menubar-history" aria-label="History" mix={[menuKeys()]}>
				<Menu.Item>Version history</Menu.Item>
			</Menu>
		</Menubar>
	);
});

export default {
	editor: () => <EditorMenubar />,
	open: () => (
		<div data-story-press="button">
			<EditorMenubar />
		</div>
	),
} satisfies Stories;
