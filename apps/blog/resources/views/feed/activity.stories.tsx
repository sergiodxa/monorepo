/**
 * The home page's list of activity: one entry of every kind, entries that test a row, and nothing
 * published yet.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { FeedViewModel } from "~/app/http/view-models/feed";
import { ACTIVITY, UNUSUAL } from "~/app/test/story-activity";
import { Activity } from "~/resources/views/feed/activity";

export default {
	everyKind: () => <Activity activity={FeedViewModel.index(ACTIVITY).activity} />,
	longAndUnpublished: () => <Activity activity={FeedViewModel.index(UNUSUAL).activity} />,
	empty: () => <Activity activity={[]} />,
} satisfies Stories;
