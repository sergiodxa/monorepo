/**
 * A help center's front page with its search, topics and every kind of card, and the popular
 * articles again with a picture on each.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { is, m } from "@sdxc/u/size";

import { HeadingScope } from "../components/heading-scope.js";
import { SearchField } from "../components/search-field.js";
import { storyPhoto } from "../test/story-page.js";

import { DocsHub } from "./docs-hub.js";

/** The chips under the search. */
const TOPICS = [
	{ title: "SMS alerts", href: "/docs/alerts/sms" },
	{ title: "Check intervals", href: "/docs/monitors/intervals" },
	{ title: "Custom domains", href: "/docs/status-pages/domains" },
	{ title: "Invite your team", href: "/docs/teams/invite" },
];

/** The two pages a newcomer starts from. */
const START = [
	{
		eyebrow: "Quickstart",
		title: "Add your first monitor",
		href: "/docs/quickstart",
		description: "Paste a URL and get paged the first time it stops answering.",
		cta: "Read the guide",
	},
	{
		eyebrow: "API",
		title: "Create monitors from code",
		href: "/docs/api/overview",
		description: "Get a token, then create, pause and delete monitors over HTTP.",
		cta: "Read the overview",
	},
];

/** Every section with its page count. */
const SECTIONS = [
	{
		title: "Monitors",
		href: "/docs/monitors",
		description: "What gets checked, from where, and how often.",
		count: "9 pages",
	},
	{
		title: "Alerts",
		href: "/docs/alerts",
		description: "Who gets paged, on which channel, and when.",
		count: "6 pages",
	},
	{
		title: "Status pages",
		href: "/docs/status-pages",
		description: "Tell customers what is happening.",
		count: "4 pages",
	},
	{
		title: "Fix a problem",
		href: "/docs/troubleshooting",
		description: "Alerts while your site is up, missing emails.",
		count: "7 pages",
	},
];

/** The articles readers open most, each with the hue of its picture. */
const POPULAR = [
	{
		title: "I'm getting alerts but my site is up",
		href: "/docs/troubleshooting/false-alerts",
		hue: 20,
	},
	{ title: "Send alerts to Slack", href: "/docs/alerts/slack", hue: 270 },
	{ title: "Change how often a monitor runs", href: "/docs/monitors/intervals", hue: 190 },
];

export default {
	helpCenter: () => (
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
	),
	popularWithPictures: () => (
		<HeadingScope level={2}>
			<DocsHub>
				<DocsHub.Block kind="popular">
					<DocsHub.BlockTitle>Popular articles</DocsHub.BlockTitle>
					<DocsHub.List>
						{POPULAR.map((item) => (
							<DocsHub.Card key={item.href} href={item.href}>
								<DocsHub.CardImage>
									<img src={storyPhoto(item.hue, 1200, 675)} alt="" mix={[is("full"), m(0)]} />
								</DocsHub.CardImage>
								<DocsHub.CardTitle>{item.title}</DocsHub.CardTitle>
							</DocsHub.Card>
						))}
					</DocsHub.List>
				</DocsHub.Block>
			</DocsHub>
		</HeadingScope>
	),
} satisfies Stories;
