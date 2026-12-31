/**
 * An editor's strip of controls in four clusters, whose toggles flip and whose menu opens, and the
 * same idea standing as a column.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle, RemixNode } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { clientEntry } from "@remix-run/component";
import {
	BoldIcon,
	CodeIcon,
	EllipsisIcon,
	ItalicIcon,
	Link2Icon,
	ListIcon,
	ListOrderedIcon,
	TrashIcon,
	UnderlineIcon,
} from "@sdxc/icons";
import { is } from "@sdxc/u/size";

import { Button } from "../components/button.js";
import { Menu } from "../components/menu.js";
import { Select } from "../components/select.js";
import { Separator } from "../components/separator.js";
import { ToggleButton } from "../components/toggle-button.js";
import { menuKeys, pressToggle } from "../mixins/index.js";

import { Toolbar } from "./toolbar.js";

/** One formatting toggle, drawn as its icon and named by its label. */
function FormatToggle(handle: Handle<{ label: string; pressed?: boolean; children: RemixNode }>) {
	return () => (
		<ToggleButton
			aria-pressed={handle.props.pressed ? "true" : "false"}
			aria-label={handle.props.label}
			variant="ghost"
			size="sm"
			mix={pressToggle()}
		>
			{handle.props.children}
		</ToggleButton>
	);
}

/** The editor's toolbar, live so its toggles flip and its menu answers the arrow keys. */
export const Formatting = clientEntry(import.meta.url, function Formatting(_handle: Handle) {
	return () => (
		<Toolbar aria-label="Formatting">
			<Select aria-label="Block type" mix={is("9rem")}>
				<Select.Option value="p">Paragraph</Select.Option>
				<Select.Option value="h2">Heading 2</Select.Option>
				<Select.Option value="quote">Quote</Select.Option>
			</Select>
			<Separator aria-orientation="vertical" />
			<FormatToggle label="Bold" pressed>
				<BoldIcon />
			</FormatToggle>
			<FormatToggle label="Italic">
				<ItalicIcon />
			</FormatToggle>
			<FormatToggle label="Underline">
				<UnderlineIcon />
			</FormatToggle>
			<Separator aria-orientation="vertical" />
			<FormatToggle label="Inline code">
				<CodeIcon />
			</FormatToggle>
			<FormatToggle label="Numbered list">
				<ListOrderedIcon />
			</FormatToggle>
			<FormatToggle label="Bulleted list">
				<ListIcon />
			</FormatToggle>
			<Separator aria-orientation="vertical" />
			<Button
				commandfor="toolbar-more"
				command="toggle-popover"
				variant="ghost"
				size="sm"
				aria-label="More formatting"
			>
				<EllipsisIcon />
			</Button>
			<Menu id="toolbar-more" aria-label="More formatting" mix={menuKeys()}>
				<Menu.Item>
					<Link2Icon aria-hidden="true" />
					Insert link
				</Menu.Item>
				<Menu.Separator />
				<Menu.Item danger>
					<TrashIcon aria-hidden="true" />
					Clear formatting
				</Menu.Item>
			</Menu>
		</Toolbar>
	);
});

export default {
	formatting: () => <Formatting />,
	vertical: () => (
		<Toolbar aria-label="Text style" aria-orientation="vertical" mix={is("fit-content")}>
			<Button variant="ghost" aria-label="Bold">
				<BoldIcon />
			</Button>
			<Button variant="ghost" aria-label="Italic">
				<ItalicIcon />
			</Button>
			<Button variant="ghost" aria-label="Underline">
				<UnderlineIcon />
			</Button>
		</Toolbar>
	),
} satisfies Stories;
