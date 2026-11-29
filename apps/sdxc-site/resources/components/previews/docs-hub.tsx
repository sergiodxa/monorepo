/**
 * Live preview for `DocsHub`: the home of a product's help docs, opening on a search and
 * four topic chips, then the two pages a newcomer starts from, the sections with their page
 * counts, and the articles readers open most.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { is } from "@sdxc/u/size";
import { HeadingScope, SearchField } from "@sdxc/ui";
import { DocsHub } from "@sdxc/ui/docs";

/** The source the page shows, matching the markup below. */
const CODE = `<DocsHub>
	<DocsHub.Header>
		<DocsHub.Intro>
			<DocsHub.Eyebrow>Help center</DocsHub.Eyebrow>
			<DocsHub.Title>How can we help?</DocsHub.Title>
			<DocsHub.Lead>Watch your sites, page the right person, and keep customers posted.</DocsHub.Lead>
		</DocsHub.Intro>
		<DocsHub.Search>
			<SearchField aria-label="Search the docs">
				<SearchField.Input name="q" placeholder="Search the docs" />
			</SearchField>
		</DocsHub.Search>
		<DocsHub.Topics aria-label="Popular topics">
			<DocsHub.Topic href="/docs/alerts/sms">SMS alerts</DocsHub.Topic>
		</DocsHub.Topics>
	</DocsHub.Header>
	<DocsHub.Block kind="start">
		<DocsHub.BlockTitle>Start here</DocsHub.BlockTitle>
		<DocsHub.List>
			<DocsHub.Card href="/docs/quickstart">
				<DocsHub.CardEyebrow>Quickstart</DocsHub.CardEyebrow>
				<DocsHub.CardTitle>Add your first monitor</DocsHub.CardTitle>
				<DocsHub.CardDescription>
					Paste a URL and get paged the first time it stops answering.
				</DocsHub.CardDescription>
				<DocsHub.CardCta>Read the guide</DocsHub.CardCta>
			</DocsHub.Card>
		</DocsHub.List>
	</DocsHub.Block>
	<DocsHub.Block kind="sections">
		<DocsHub.BlockTitle>Browse by topic</DocsHub.BlockTitle>
		<DocsHub.List>
			<DocsHub.Card href="/docs/monitors">
				<DocsHub.CardTitle>Monitors</DocsHub.CardTitle>
				<DocsHub.CardDescription>What gets checked, from where, and how often.</DocsHub.CardDescription>
				<DocsHub.CardCount>9 pages</DocsHub.CardCount>
			</DocsHub.Card>
		</DocsHub.List>
	</DocsHub.Block>
	<DocsHub.Block kind="popular">
		<DocsHub.BlockTitle>Popular articles</DocsHub.BlockTitle>
		<DocsHub.List>
			<DocsHub.Card href="/docs/alerts/slack">
				<DocsHub.CardTitle>Send alerts to Slack</DocsHub.CardTitle>
			</DocsHub.Card>
		</DocsHub.List>
	</DocsHub.Block>
</DocsHub>`;

/** The chips under the search. */
const TOPICS = [
	{ title: "SMS alerts", href: "/examples/docs/alerts/sms" },
	{ title: "Check intervals", href: "/examples/docs/monitors/intervals" },
	{ title: "Custom domains", href: "/examples/docs/status-pages/domains" },
	{ title: "Invite your team", href: "/examples/docs/teams/invite" },
];

/** The two pages a newcomer starts from. */
const START = [
	{
		eyebrow: "Quickstart",
		title: "Add your first monitor",
		href: "/examples/docs/quickstart",
		description: "Paste a URL and get paged the first time it stops answering.",
		cta: "Read the guide",
	},
	{
		eyebrow: "API",
		title: "Create monitors from code",
		href: "/examples/docs/api/overview",
		description: "Get a token, then create, pause and delete monitors over HTTP.",
		cta: "Read the overview",
	},
];

/** Every section with its page count. */
const SECTIONS = [
	{
		title: "Monitors",
		href: "/examples/docs/monitors",
		description: "What gets checked, from where, and how often.",
		count: "9 pages",
	},
	{
		title: "Alerts",
		href: "/examples/docs/alerts",
		description: "Who gets paged, on which channel, and when.",
		count: "6 pages",
	},
	{
		title: "Status pages",
		href: "/examples/docs/status-pages",
		description: "Tell customers what is happening.",
		count: "4 pages",
	},
	{
		title: "Fix a problem",
		href: "/examples/docs/troubleshooting",
		description: "Alerts while your site is up, missing emails.",
		count: "7 pages",
	},
];

/** The articles readers open most. */
const POPULAR = [
	{
		title: "I'm getting alerts but my site is up",
		href: "/examples/docs/troubleshooting/false-alerts",
	},
	{ title: "Send alerts to Slack", href: "/examples/docs/alerts/slack" },
	{ title: "Change how often a monitor runs", href: "/examples/docs/monitors/intervals" },
];

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	render: () => (
		<div mix={[is("full")]}>
			<HeadingScope>
				<DocsHub>
					<DocsHub.Header>
						<DocsHub.Intro>
							<DocsHub.Eyebrow>Help center</DocsHub.Eyebrow>
							<DocsHub.Title>How can we help?</DocsHub.Title>
							<DocsHub.Lead>
								Watch your sites, page the right person, and keep customers posted.
							</DocsHub.Lead>
						</DocsHub.Intro>
						<DocsHub.Search>
							<SearchField aria-label="Search the docs">
								<SearchField.Input name="q" placeholder="Search the docs" />
							</SearchField>
						</DocsHub.Search>
						<DocsHub.Topics aria-label="Popular topics">
							{TOPICS.map((topic) => (
								<DocsHub.Topic key={topic.href} href={topic.href}>
									{topic.title}
								</DocsHub.Topic>
							))}
						</DocsHub.Topics>
					</DocsHub.Header>
					<DocsHub.Block kind="start">
						<DocsHub.BlockTitle>Start here</DocsHub.BlockTitle>
						<DocsHub.List>
							{START.map((item) => (
								<DocsHub.Card key={item.href} href={item.href}>
									<DocsHub.CardEyebrow>{item.eyebrow}</DocsHub.CardEyebrow>
									<DocsHub.CardTitle>{item.title}</DocsHub.CardTitle>
									<DocsHub.CardDescription>{item.description}</DocsHub.CardDescription>
									<DocsHub.CardCta>{item.cta}</DocsHub.CardCta>
								</DocsHub.Card>
							))}
						</DocsHub.List>
					</DocsHub.Block>
					<DocsHub.Block kind="sections">
						<DocsHub.BlockTitle>Browse by topic</DocsHub.BlockTitle>
						<DocsHub.List>
							{SECTIONS.map((section) => (
								<DocsHub.Card key={section.href} href={section.href}>
									<DocsHub.CardTitle>{section.title}</DocsHub.CardTitle>
									<DocsHub.CardDescription>{section.description}</DocsHub.CardDescription>
									<DocsHub.CardCount>{section.count}</DocsHub.CardCount>
								</DocsHub.Card>
							))}
						</DocsHub.List>
					</DocsHub.Block>
					<DocsHub.Block kind="popular">
						<DocsHub.BlockTitle>Popular articles</DocsHub.BlockTitle>
						<DocsHub.List>
							{POPULAR.map((item) => (
								<DocsHub.Card key={item.href} href={item.href}>
									<DocsHub.CardTitle>{item.title}</DocsHub.CardTitle>
								</DocsHub.Card>
							))}
						</DocsHub.List>
					</DocsHub.Block>
				</DocsHub>
			</HeadingScope>
		</div>
	),
};
