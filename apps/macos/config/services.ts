/**
 * The entries Notes adds to every app's Services menu. The app config builds the menu from
 * this catalog, and the desktop initializer maps a handler to each entry from the same one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as services from "@sdxc/desktop/macos/services";

import labels from "./labels";

export default services.define({
	"save-as-note": { label: labels.t("native.services.saveAsNote"), sendTypes: ["text"] },
});
