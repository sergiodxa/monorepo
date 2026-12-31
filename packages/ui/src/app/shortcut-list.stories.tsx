/**
 * What a keyboard-shortcuts panel lists, printed for an Apple keyboard and for a PC's, where the
 * modifiers are words.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { is, maxIs } from "@sdxc/u/size";

import { keyComboGlyphs } from "../utils/key-combo.js";

import { ShortcutList } from "./shortcut-list.js";

/** The bindings the panel lists, from one key to three. */
const SHORTCUTS = [
	{ action: "Open search", combo: "mod+k" },
	{ action: "Save the draft", combo: "mod+s" },
	{ action: "Move the paragraph to the start of the document", combo: "mod+shift+u" },
	{ action: "Show keyboard shortcuts", combo: "?" },
];

/** The panel's list, with the caps of one kind of keyboard. */
function Shortcuts(handle: Handle<{ apple: boolean }>) {
	return () => (
		<ShortcutList mix={[is("full"), maxIs("20rem")]}>
			{SHORTCUTS.map((shortcut) => (
				<ShortcutList.Item key={shortcut.combo}>
					<ShortcutList.Action>{shortcut.action}</ShortcutList.Action>
					<ShortcutList.Keys>
						{keyComboGlyphs(shortcut.combo, handle.props.apple).map((key) => (
							<ShortcutList.Key key={key}>{key}</ShortcutList.Key>
						))}
					</ShortcutList.Keys>
				</ShortcutList.Item>
			))}
		</ShortcutList>
	);
}

export default {
	appleKeyboard: () => <Shortcuts apple />,
	pcKeyboard: () => <Shortcuts apple={false} />,
} satisfies Stories;
