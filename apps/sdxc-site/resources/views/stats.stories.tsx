/**
 * The stats page: the whole collection, one package in focus, a refresh still running and a
 * package nobody has installed yet.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import type { PackageStats } from "~/app/services/npm-stats";

import { collectionDaily, summarizePackage } from "~/app/services/npm-stats";
import {
	STORY_ADOPTION,
	STORY_EVENTS,
	STORY_GITHUB,
	STORY_NEW_PACKAGE,
	STORY_NPM,
	storyPackage,
} from "~/app/test/stats-stories";
import AdoptionSection from "~/resources/components/stats/adoption-section";
import GitHubSection from "~/resources/components/stats/github-section";
import SiteEventsSection from "~/resources/components/stats/site-events-section";
import StatsPage from "~/resources/views/stats";

/** The page with one package in focus. */
function focused(stats: PackageStats) {
	return (
		<StatsPage
			snapshot={STORY_NPM}
			rows={STORY_NPM.packages.map(summarizePackage)}
			collection={collectionDaily(STORY_NPM)}
			focus={summarizePackage(stats)}
			query={{ range: "30", sort: "week", package: stats.directory }}
			current={5}
			published={5}
		/>
	);
}

export default {
	collection: () => (
		<StatsPage
			snapshot={STORY_NPM}
			rows={STORY_NPM.packages.map(summarizePackage)}
			collection={collectionDaily(STORY_NPM)}
			focus={null}
			query={{ range: "90", sort: "week", package: null }}
			current={5}
			published={5}
			sections={
				<>
					<AdoptionSection snapshot={STORY_ADOPTION} />
					<GitHubSection snapshot={STORY_GITHUB} />
					<SiteEventsSection events={STORY_EVENTS} />
				</>
			}
		/>
	),
	refreshRunning: () => (
		<StatsPage
			snapshot={STORY_NPM}
			rows={STORY_NPM.packages.map(summarizePackage)}
			collection={collectionDaily(STORY_NPM)}
			focus={null}
			query={{ range: "30", sort: "name", package: null }}
			current={3}
			published={94}
		/>
	),
	onePackage: () => focused(storyPackage("result", 900)),
	newPackage: () => focused(STORY_NEW_PACKAGE),
} satisfies Stories;
