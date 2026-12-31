/**
 * The package inventory of the showcase: the chart of how deep each application goes, and the card
 * of one that runs and one whose source is all there is.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import type { ShowcaseEntry } from "~/app/services/showcase";

import { StoryBlock } from "~/app/test/stories";
import { ShowcaseCard, ShowcaseDepth } from "~/resources/components/showcase";

/** Three applications, one of them with a long name and no address. */
const APPLICATIONS: ShowcaseEntry[] = [
	{
		directory: "uptime",
		title: "uptime",
		summary: "Uptime monitoring with a status page for every customer.",
		study: "Each tenant's checks run in a Durable Object of its own.",
		packageCount: 62,
		href: "https://example.com",
		sourceHref: "https://example.com/source/uptime",
	},
	{
		directory: "reader",
		title: "reader",
		summary: "A feed reader.",
		study: "Feeds are fetched by a queue and read from the edge.",
		packageCount: 41,
		href: "https://example.com",
		sourceHref: "https://example.com/source/reader",
	},
	{
		directory: "a-rather-long-application-name",
		title: "a-rather-long-application-name",
		summary: "An application whose summary runs over more than one line of the card it is set in.",
		study: "Only its source is published, so its card has one link less.",
		packageCount: 9,
		href: null,
		sourceHref: "https://example.com/source/long",
	},
];

export default {
	depth: () => (
		<StoryBlock>
			<ShowcaseDepth applications={APPLICATIONS} published={167} />
		</StoryBlock>
	),
	cards: () => (
		<StoryBlock>
			{APPLICATIONS.map((application) => (
				<ShowcaseCard key={application.directory} application={application} />
			))}
		</StoryBlock>
	),
} satisfies Stories;
