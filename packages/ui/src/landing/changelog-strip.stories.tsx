/**
 * Recent releases on one hairline under a band header: a full row of four, and the two a young
 * product has.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { HeadingScope } from "../components/heading-scope.js";
import { StoryPage } from "../test/story-page.js";

import { ChangelogStrip } from "./changelog-strip.js";
import { LandingSection } from "./landing-section.js";

/** Releases the strip lists, newest first. */
const RELEASES = [
	{
		dateTime: "2026-10-28",
		date: "Oct 28, 2026",
		title: "Status pages on your own domain",
		body: "Point status.yourcompany.com at Beacon and we provision the certificate, no DNS tickets.",
		href: "/changelog/status-domains",
	},
	{
		dateTime: "2026-10-14",
		date: "Oct 14, 2026",
		title: "Two-region confirmation",
		body: "A failure pages someone only after a second region sees it, so a flaky probe stays quiet.",
		href: "/changelog/two-region",
	},
	{
		dateTime: "2026-09-30",
		date: "Sep 30, 2026",
		title: "Escalations in Slack",
		body: "Unacknowledged alerts move to the next person on the rotation, right in the channel.",
		href: "/changelog/slack-escalation",
	},
	{
		dateTime: "2026-09-16",
		date: "Sep 16, 2026",
		title: "Maintenance windows",
		body: "Schedule planned downtime once; probes pause and the status page explains why.",
		href: "/changelog/maintenance",
	},
] as const;

export default {
	fourReleases: () => (
		<StoryPage>
			<HeadingScope>
				<LandingSection>
					<ChangelogStrip>
						<ChangelogStrip.Header>
							<ChangelogStrip.Title>Changelog</ChangelogStrip.Title>
							<a href="/changelog">View all →</a>
						</ChangelogStrip.Header>
						<ChangelogStrip.List>
							{RELEASES.map((release) => (
								<ChangelogStrip.Entry key={release.dateTime}>
									<ChangelogStrip.Link href={release.href}>
										<ChangelogStrip.Date dateTime={release.dateTime}>
											{release.date}
										</ChangelogStrip.Date>
										<ChangelogStrip.EntryTitle>{release.title}</ChangelogStrip.EntryTitle>
										<ChangelogStrip.Summary>{release.body}</ChangelogStrip.Summary>
									</ChangelogStrip.Link>
								</ChangelogStrip.Entry>
							))}
						</ChangelogStrip.List>
					</ChangelogStrip>
				</LandingSection>
			</HeadingScope>
		</StoryPage>
	),
	twoReleases: () => (
		<StoryPage>
			<HeadingScope>
				<LandingSection>
					<ChangelogStrip>
						<ChangelogStrip.Header>
							<ChangelogStrip.Title>Changelog</ChangelogStrip.Title>
							<a href="/changelog">View all →</a>
						</ChangelogStrip.Header>
						<ChangelogStrip.List>
							{RELEASES.slice(0, 2).map((release) => (
								<ChangelogStrip.Entry key={release.dateTime}>
									<ChangelogStrip.Link href={release.href}>
										<ChangelogStrip.Date dateTime={release.dateTime}>
											{release.date}
										</ChangelogStrip.Date>
										<ChangelogStrip.EntryTitle>{release.title}</ChangelogStrip.EntryTitle>
										<ChangelogStrip.Summary>{release.body}</ChangelogStrip.Summary>
									</ChangelogStrip.Link>
								</ChangelogStrip.Entry>
							))}
						</ChangelogStrip.List>
					</ChangelogStrip>
				</LandingSection>
			</HeadingScope>
		</StoryPage>
	),
} satisfies Stories;
