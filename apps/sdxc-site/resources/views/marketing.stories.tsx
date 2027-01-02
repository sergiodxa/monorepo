/**
 * The site's written pages whole, as their Markdown files say them, and the home page one band at
 * a time so a change to a band is seen without the others.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { Handle } from "remix/component";

import { unwrap } from "@sdxc/result";

import { readContent } from "~/app/services/content";
import { readPolicy } from "~/app/services/policy";
import { STORY_SEARCH_FRAMES, StoryBlock, StoryPage, storySponsors } from "~/app/test/stories";
import { LANDING_COMPONENTS } from "~/resources/components/landing";
import ReleasePin from "~/resources/components/release-pin";
import RuntimeShowcase from "~/resources/components/runtime-showcase";
import SiteHeader from "~/resources/components/site-header";
import { CurrentSponsors, PastSponsors } from "~/resources/components/sponsor-roster";
import Sponsors from "~/resources/components/sponsors";
import homeSource from "~/resources/content/home.md?raw";
import maintenanceSource from "~/resources/content/maintenance.md?raw";
import mcpSource from "~/resources/content/mcp.md?raw";
import philosophySource from "~/resources/content/philosophy.md?raw";
import securitySource from "~/resources/content/security.md?raw";
import sponsorsSource from "~/resources/content/sponsors.md?raw";
import MarketingView from "~/resources/views/marketing";
import routes from "~/routes/web";

/** The tags of the home page, with a release and a few sponsors behind them. */
const HOME_COMPONENTS = {
	...LANDING_COMPONENTS,
	"current-sponsors": function CurrentSponsorsTag() {
		return () => <Sponsors sponsors={storySponsors(3)} />;
	},
	"latest-release": function LatestReleaseTag() {
		return () => (
			<ReleasePin
				release={{
					version: "2026.12.30",
					publishedAt: "2026-12-30T09:00:00Z",
					href: "https://example.com/releases/2026.12.30",
					notes: "",
				}}
			/>
		);
	},
	"runtime-showcase": RuntimeShowcase,
};

namespace HomeBand {
	export interface Props {
		/** The band's place in the home page's Markdown, counted from its top. */
		at: number;
	}
}

/** One band of the home page by itself, read out of the page's own Markdown. */
function HomeBand(handle: Handle<HomeBand.Props>) {
	return () => {
		let document = unwrap(readContent(homeSource));
		let bands = document.children.filter((node) => node.type === "tag");

		return (
			<StoryBlock>
				<MarketingView
					document={{ ...document, children: bands.slice(handle.props.at, handle.props.at + 1) }}
					components={HOME_COMPONENTS}
				/>
			</StoryBlock>
		);
	};
}

export const frames = STORY_SEARCH_FRAMES;

export default {
	home: () => (
		<StoryPage>
			<SiteHeader activePath={routes.home.href()} />
			<MarketingView document={unwrap(readContent(homeSource))} components={HOME_COMPONENTS} />
		</StoryPage>
	),
	homeHero: () => <HomeBand at={0} />,
	homeStats: () => <HomeBand at={1} />,
	homeThesis: () => <HomeBand at={2} />,
	homeTheSet: () => <HomeBand at={3} />,
	homePrinciples: () => <HomeBand at={4} />,
	homePackages: () => <HomeBand at={5} />,
	homeDetour: () => <HomeBand at={6} />,
	homeInstall: () => <HomeBand at={7} />,
	homeSponsors: () => <HomeBand at={8} />,
	homeStart: () => <HomeBand at={9} />,
	philosophy: () => (
		<StoryPage>
			<SiteHeader activePath={routes.philosophy.href()} />
			<MarketingView
				document={unwrap(readContent(philosophySource))}
				components={{
					...LANDING_COMPONENTS,
					"current-sponsors": function PhilosophySponsors() {
						return () => <Sponsors sponsors={storySponsors(3)} />;
					},
				}}
			/>
		</StoryPage>
	),
	sponsors: () => {
		let people = storySponsors(5);
		return (
			<StoryPage>
				<SiteHeader activePath={routes.sponsors.href()} />
				<MarketingView
					document={unwrap(readContent(sponsorsSource))}
					components={{
						...LANDING_COMPONENTS,
						"current-sponsors": function SponsorsPageRoster() {
							return () => (
								<CurrentSponsors roster={{ current: people.slice(0, 3), past: people.slice(3) }} />
							);
						},
					}}
				>
					<PastSponsors sponsors={people.slice(3)} />
				</MarketingView>
			</StoryPage>
		);
	},
	sponsorsNone: () => (
		<StoryPage>
			<SiteHeader activePath={routes.sponsors.href()} />
			<MarketingView
				document={unwrap(readContent(sponsorsSource))}
				components={{
					...LANDING_COMPONENTS,
					"current-sponsors": function EmptySponsorsPageRoster() {
						return () => <CurrentSponsors roster={{ current: [], past: [] }} />;
					},
				}}
			>
				<PastSponsors sponsors={[]} />
			</MarketingView>
		</StoryPage>
	),
	mcp: () => (
		<StoryPage>
			<SiteHeader activePath={routes.mcp.href()} />
			<MarketingView document={unwrap(readContent(mcpSource))} components={LANDING_COMPONENTS} />
		</StoryPage>
	),
	security: () => (
		<StoryPage>
			<SiteHeader activePath={routes.security.href()} />
			<MarketingView
				document={unwrap(readPolicy(securitySource)).document}
				components={LANDING_COMPONENTS}
			/>
		</StoryPage>
	),
	maintenance: () => (
		<StoryPage>
			<SiteHeader activePath={routes.maintenance.href()} />
			<MarketingView
				document={unwrap(readPolicy(maintenanceSource)).document}
				components={LANDING_COMPONENTS}
			/>
		</StoryPage>
	),
} satisfies Stories;
