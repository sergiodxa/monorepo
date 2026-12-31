/**
 * The now page in each of its languages, with the content the site publishes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { nowPageFor } from "~/app/services/now-page";
import { renderPage } from "~/app/test/stories";
import { NowView } from "~/resources/views/now";

export default {
	english: () => renderPage(NowView, { page: nowPageFor("en") }),
	spanish: () => renderPage(NowView, { page: nowPageFor("es-AR") }),
} satisfies Stories;
