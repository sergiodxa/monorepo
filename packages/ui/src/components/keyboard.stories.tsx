/**
 * Keys named on their own and as the combinations of a shortcuts panel, on an Apple keyboard and on
 * any other.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { fg } from "@sdxc/u/color";
import { hstack, vstack } from "@sdxc/u/layout";
import { maxIs } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";

import { keyComboGlyphs } from "../utils/index.js";

import { Header } from "./header.js";
import { Keyboard } from "./keyboard.js";
import { Separator } from "./separator.js";

/** The panel's groups, with each shortcut written as a combination any keyboard has. */
const GROUPS = [
	{
		name: "Navigation",
		shortcuts: [
			{ action: "Open the command menu", combo: "mod+k" },
			{ action: "Go to the inbox", combo: "g+i" },
		],
	},
	{
		name: "Editing",
		shortcuts: [
			{ action: "Save the draft", combo: "mod+s" },
			{ action: "Undo the last change", combo: "mod+shift+z" },
			{ action: "Dismiss the editor", combo: "esc" },
		],
	},
];

/** The shortcuts panel, with each key named as the reader's keyboard prints it. */
function ShortcutsPanel(handle: Handle<{ apple: boolean }>) {
	return () => (
		<div mix={[vstack({ gap: 4, align: "stretch" }), maxIs("22rem")]}>
			{GROUPS.map((group, index) => (
				<section key={group.name} mix={vstack({ gap: 2, align: "stretch" })}>
					{index > 0 ? <Separator /> : null}
					<Header>{group.name}</Header>
					{group.shortcuts.map((shortcut) => (
						<div
							key={shortcut.combo}
							mix={hstack({ gap: 4, align: "baseline", justify: "between" })}
						>
							<span mix={[text("sm"), fg("neutral.emphasis")]}>{shortcut.action}</span>
							<span mix={hstack({ gap: 1, align: "baseline" })}>
								{keyComboGlyphs(shortcut.combo, handle.props.apple).map((key) => (
									<Keyboard key={key}>{key}</Keyboard>
								))}
							</span>
						</div>
					))}
				</section>
			))}
		</div>
	);
}

export default {
	inText: () => (
		<span mix={text("sm")}>
			Press <Keyboard>?</Keyboard> anywhere to see every shortcut.
		</span>
	),
	appleKeyboard: () => <ShortcutsPanel apple />,
	otherKeyboard: () => <ShortcutsPanel apple={false} />,
} satisfies Stories;
