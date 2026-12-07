/**
 * The system-wide hotkeys the app binds while it runs. The desktop initializer answers each
 * press from this catalog, and Quick Note brings the notes forward from any app.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as hotkeys from "@sdxc/desktop/macos/hotkeys";

export default hotkeys.define({
	quickNote: { shortcut: "ctrl+option+cmd+n" },
});
