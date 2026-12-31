/**
 * Stories of a story's characters page: three characters, one without a portrait and with a long
 * name, and a story nobody speaks in yet.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { renderPage } from "~/app/test/stories";
import { CAST_PAGE } from "~/app/test/story-fiction";
import { StoryCastView } from "~/resources/views/stories/cast";

export default {
	usual: () => renderPage(StoryCastView, CAST_PAGE),
	nobody: () => renderPage(StoryCastView, { ...CAST_PAGE, cast: [] }),
} satisfies Stories;
