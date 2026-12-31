/**
 * The apps showcase in each of its languages, with every app's looping preview.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { appsFor } from "~/app/services/apps-page";
import { renderPage } from "~/app/test/stories";
import { AppsView } from "~/resources/views/apps";

export default {
	english: () => renderPage(AppsView, { page: appsFor("en") }),
	spanish: () => renderPage(AppsView, { page: appsFor("es-AR") }),
} satisfies Stories;
