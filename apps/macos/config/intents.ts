/**
 * The App Intents Shortcuts, Siri and Spotlight run. The app config builds the Shortcuts
 * actions from this catalog, and the desktop initializer answers each from the same one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as intents from "@sdxc/desktop/macos/intents";

import labels from "./labels";

export default intents.define({
	"add-note": {
		title: labels.t("native.intents.addNote"),
		description: labels.t("native.intents.addNoteDescription"),
		parameters: { text: { title: labels.t("native.intents.text"), type: "string" } },
		phrases: [labels.t("native.intents.addNotePhrase")],
		symbol: "note.text.badge.plus",
	},
});
