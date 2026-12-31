/**
 * The names of the controls a help page asks a reader to click, inside a sentence and as a path of
 * several.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { m } from "@sdxc/u/size";

import { UiLabel, UiPath } from "./ui-label.js";

export default {
	inSentence: () => (
		<p mix={m(0)}>
			Open the monitor, click <UiLabel>Pause checks</UiLabel>, then confirm with{" "}
			<UiLabel>Pause</UiLabel>.
		</p>
	),
	path: () => (
		<p mix={m(0)}>
			Go to{" "}
			<UiPath>
				<UiLabel>Settings</UiLabel>
				<UiLabel>Notifications</UiLabel>
				<UiLabel>Escalation policies</UiLabel>
			</UiPath>{" "}
			and add the person to call next.
		</p>
	),
} satisfies Stories;
