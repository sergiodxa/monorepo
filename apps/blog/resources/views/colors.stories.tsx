/**
 * The palette reference, which draws every color token the site has.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { renderPage } from "~/app/test/stories";
import { ColorsView } from "~/resources/views/colors";

export default {
	allTokens: () => renderPage(ColorsView, {}),
} satisfies Stories;
