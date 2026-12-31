/**
 * The uses page in each of its languages, with the list the site publishes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { usesFor } from "~/app/services/uses";
import { renderPage } from "~/app/test/stories";
import { UsesView } from "~/resources/views/uses";

export default {
	english: () => renderPage(UsesView, { page: usesFor("en") }),
	spanish: () => renderPage(UsesView, { page: usesFor("es-AR") }),
} satisfies Stories;
