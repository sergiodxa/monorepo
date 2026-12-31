/**
 * One package's size, upgrades and CDN hits over time, and what stands there before any of them is
 * known.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { summarizePackage } from "~/app/services/npm-stats";
import { STORY_DAYS, STORY_NEW_PACKAGE, storyPackage, storySeries } from "~/app/test/stats-stories";
import PackageTrends from "~/resources/components/package-trends";

export default {
	known: () => (
		<PackageTrends
			summary={summarizePackage(storyPackage("result", 900))}
			days={STORY_DAYS}
			jsdelivr={storySeries(225)}
		/>
	),
	oneRelease: () => (
		<PackageTrends
			summary={summarizePackage({
				...storyPackage("result", 900),
				sizes: [{ version: "2026.12.19", publishedAt: "2026-12-19", unpackedSize: 96_000 }],
				upgrades: [{ day: "2026-12-20", latest: "2026.12.19", share: 1 }],
			})}
			days={STORY_DAYS}
			jsdelivr={storySeries(225)}
		/>
	),
	nothingYet: () => (
		<PackageTrends
			summary={summarizePackage(STORY_NEW_PACKAGE)}
			days={STORY_DAYS}
			jsdelivr={STORY_DAYS.map(() => 0)}
		/>
	),
} satisfies Stories;
