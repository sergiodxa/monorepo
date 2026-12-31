/**
 * The home page: before anything is published, with one entry of every kind, and with an entry
 * whose words run long and one readers cannot open yet.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { FeedViewModel } from "~/app/http/view-models/feed";
import { renderPage } from "~/app/test/stories";
import { ACTIVITY, UNUSUAL } from "~/app/test/story-activity";
import { FeedView } from "~/resources/views/feed";

export default {
	everyKind: () => renderPage(FeedView, FeedViewModel.index(ACTIVITY)),
	longAndUnpublished: () => renderPage(FeedView, FeedViewModel.index(UNUSUAL)),
	empty: () => renderPage(FeedView, FeedViewModel.index([])),
} satisfies Stories;
