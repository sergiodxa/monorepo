/**
 * Downloads per day: a usual range, a package with one day of history and one nobody has
 * downloaded.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_DAYS, storySeries } from "~/app/test/stats-stories";
import DownloadChart from "~/resources/components/download-chart";

export default {
	usual: () => <DownloadChart label="@sdxc/result" days={STORY_DAYS} daily={storySeries(1200)} />,
	nothingYet: () => (
		<DownloadChart label="@sdxc/result" days={STORY_DAYS} daily={STORY_DAYS.map(() => 0)} />
	),
} satisfies Stories;
