/**
 * A file row whose menu opens where the pointer right-clicks, with groups, a checked item and a
 * submenu.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { clientEntry } from "@remix-run/component";
import {
	ChevronRightIcon,
	CopyIcon,
	DownloadIcon,
	FileTextIcon,
	PencilIcon,
	TrashIcon,
} from "@sdxc/icons";
import { border, fg } from "@sdxc/u/color";
import { rounded } from "@sdxc/u/effects";
import { grow, hstack, vstack } from "@sdxc/u/layout";
import { is, maxIs, p } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";

import { Item } from "../components/item.js";
import { menuKeys } from "../mixins/index.js";

import { ContextMenu } from "./context-menu.js";
import { contextMenu } from "./mixins/context-menu.js";

/** A file row whose right-click menu opens at the pointer, hydrated so the gesture lands. */
export const FileRow = clientEntry(import.meta.url, function FileRow() {
	return () => (
		<div mix={[vstack({ gap: 2, align: "stretch" }), is("100%"), maxIs("28rem")]}>
			<p mix={[text("sm"), fg("neutral")]}>
				Right-click a row, or focus it and press the Context Menu key.
			</p>

			<ContextMenu.Trigger
				tabIndex={0}
				aria-label="q3-board-review.pdf, press the Context Menu key for actions"
				mix={[rounded("lg"), border({ color: "neutral", width: 1 }), p(1), contextMenu("row-menu")]}
			>
				<Item>
					<Item.Media>
						<FileTextIcon size={18} aria-hidden="true" />
					</Item.Media>
					<Item.Content>
						<Item.Title>q3-board-review.pdf</Item.Title>
						<Item.Description>2.4 MB · edited by Ana Souza · yesterday</Item.Description>
					</Item.Content>
				</Item>
			</ContextMenu.Trigger>

			<ContextMenu id="row-menu" aria-label="File actions" mix={[menuKeys()]}>
				<ContextMenu.Group aria-labelledby="row-menu-file">
					<ContextMenu.Label id="row-menu-file">File</ContextMenu.Label>
					<ContextMenu.Item mix={[hstack({ gap: 2, align: "center" })]}>
						<PencilIcon size={16} aria-hidden="true" />
						Rename
						<ContextMenu.Shortcut>F2</ContextMenu.Shortcut>
					</ContextMenu.Item>
					<ContextMenu.Item mix={[hstack({ gap: 2, align: "center" })]}>
						<CopyIcon size={16} aria-hidden="true" />
						Duplicate
						<ContextMenu.Shortcut>⌘D</ContextMenu.Shortcut>
					</ContextMenu.Item>
					<ContextMenu.Item href="#download" mix={[hstack({ gap: 2, align: "center" })]}>
						<DownloadIcon size={16} aria-hidden="true" />
						Download
					</ContextMenu.Item>
				</ContextMenu.Group>

				<ContextMenu.Group aria-labelledby="row-menu-share">
					<ContextMenu.Label id="row-menu-share">Share</ContextMenu.Label>
					<ContextMenu.SubTrigger commandfor="row-menu-share-surface" command="toggle-popover">
						<span mix={[grow()]}>Send a copy</span>
						<ChevronRightIcon data-slot="icon" size={16} aria-hidden="true" />
					</ContextMenu.SubTrigger>
					<ContextMenu.CheckboxItem aria-selected="true">
						Anyone with the link
					</ContextMenu.CheckboxItem>
				</ContextMenu.Group>

				<ContextMenu.Separator />

				<ContextMenu.Item danger mix={[hstack({ gap: 2, align: "center" })]}>
					<TrashIcon size={16} aria-hidden="true" />
					<span mix={[weight("medium")]}>Move to trash</span>
					<ContextMenu.Shortcut>⌫</ContextMenu.Shortcut>
				</ContextMenu.Item>
			</ContextMenu>

			<ContextMenu.SubContent
				id="row-menu-share-surface"
				aria-label="Send a copy"
				mix={[menuKeys()]}
			>
				<ContextMenu.Item>Email</ContextMenu.Item>
				<ContextMenu.Item>Slack</ContextMenu.Item>
				<ContextMenu.Item>Copy link</ContextMenu.Item>
			</ContextMenu.SubContent>
		</div>
	);
});

export default {
	fileRow: () => <FileRow />,
} satisfies Stories;
