/**
 * The App Intents Shortcuts, Siri and Spotlight run. The app config builds the Shortcuts
 * actions from this catalog, and the desktop initializer answers each from the same one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as intents from "@sdxc/desktop/macos/intents";

export default intents.define({
	"add-note": {
		title: "Add Note",
		description: "Saves the text as the newest note.",
		parameters: { text: { title: "Text", type: "string" } },
		phrases: ["Add a note in {app}"],
		symbol: "note.text.badge.plus",
	},
});
