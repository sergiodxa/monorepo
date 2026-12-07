/**
 * The widgets Notes offers in the widget gallery. The app config builds the extension from
 * this catalog, and the server fills each widget from the same one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as widgets from "@sdxc/desktop/macos/widgets";

export default widgets.define({
	recent: {
		title: "Recent notes",
		description: "Your latest notes.",
		families: ["small", "medium"],
	},
});
