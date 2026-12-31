/**
 * What customers say: six quotes of uneven length in columns, and one featured quote over a
 * carousel of the rest.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "@remix-run/component";
import type { Stories } from "@sdxc/stories";

import { HeadingScope } from "../components/heading-scope.js";
import { StoryPage } from "../test/story-page.js";
import { Wordmark } from "../test/wordmark.js";

import { LandingHeader } from "./landing-header.js";
import { TestimonialBand } from "./testimonial-band.js";

/** One quote and who said it. */
interface Quote {
	name: string;
	jobTitle: string;
	initials: string;
	quote: RemixNode;
}

/** Quotes of one line up to a paragraph, in reading order. */
const QUOTES: Quote[] = [
	{
		name: "Priya Natarajan",
		jobTitle: "Staff SRE, Ledgerline",
		initials: "PN",
		quote: (
			<>
				We used to learn about outages from support tickets. Now the Slack alert lands{" "}
				<strong>before the first customer notices</strong>, and the status page updates itself.
			</>
		),
	},
	{
		name: "Marcus Webb",
		jobTitle: "CTO, Fernwood",
		initials: "MW",
		quote: "Setup took five minutes. I pasted our health check URLs and was done.",
	},
	{
		name: "Lucía Ortega",
		jobTitle: "Engineering manager, Tidepool",
		initials: "LO",
		quote: (
			<>
				The thirty-second checks caught a certificate that expired at 3am on a Sunday. Escalation
				woke the right person, the fix shipped in twelve minutes, and the monthly SLA report still
				came out at <strong>99.98%</strong>. That report is now the first thing our enterprise
				customers ask for.
			</>
		),
	},
	{
		name: "Daniel Kim",
		jobTitle: "Founder, Brightdesk",
		initials: "DK",
		quote: "Our status page on our own domain made us look like a much bigger company than we are.",
	},
	{
		name: "Hannah Becker",
		jobTitle: "Platform lead, Northwind Freight",
		initials: "HB",
		quote: (
			<>
				Six regions means we finally see when it is <strong>only Singapore</strong> that is slow,
				instead of guessing from one probe in Virginia.
			</>
		),
	},
	{
		name: "Omar Haddad",
		jobTitle: "Solo developer",
		initials: "OH",
		quote:
			"The free plan covers all my side projects. When one of them started making money, upgrading took one click.",
	},
];

/** Short quotes for the carousel. */
const SHORT_QUOTES: Quote[] = [
	{
		name: "Ben Okafor",
		jobTitle: "SRE, Voltage",
		initials: "BO",
		quote: "Two regions have to agree before anyone is paged. That alone fixed our nights.",
	},
	{
		name: "Cai Lindqvist",
		jobTitle: "CTO, Layerline",
		initials: "CL",
		quote: "The status page loads while our app is down, which is the whole point.",
	},
	{
		name: "Dee Marsh",
		jobTitle: "Support lead, Fernway",
		initials: "DM",
		quote: "Support reads incidents without touching the alerting.",
	},
	{
		name: "Eli Park",
		jobTitle: "Platform, Quadrant",
		initials: "EP",
		quote: "Cron heartbeats caught a backup job that had been silent for a week.",
	},
];

export default {
	columns: () => (
		<StoryPage>
			<HeadingScope>
				<TestimonialBand>
					<LandingHeader>
						<LandingHeader.Eyebrow>Testimonials</LandingHeader.Eyebrow>
						<LandingHeader.Title>On-call teams sleep better</LandingHeader.Title>
						<LandingHeader.Description>
							Thousands of teams watch their endpoints with us. Here is what a few of them say.
						</LandingHeader.Description>
					</LandingHeader>
					<TestimonialBand.Quotes>
						{QUOTES.map((quote) => (
							<TestimonialBand.Quote key={quote.name}>
								<TestimonialBand.Text>{quote.quote}</TestimonialBand.Text>
								<TestimonialBand.Caption>
									<TestimonialBand.Avatar>{quote.initials}</TestimonialBand.Avatar>
									<TestimonialBand.Name>{quote.name}</TestimonialBand.Name>
									<TestimonialBand.JobTitle>{quote.jobTitle}</TestimonialBand.JobTitle>
								</TestimonialBand.Caption>
							</TestimonialBand.Quote>
						))}
					</TestimonialBand.Quotes>
				</TestimonialBand>
			</HeadingScope>
		</StoryPage>
	),
	featuredAndCarousel: () => (
		<StoryPage>
			<HeadingScope>
				<TestimonialBand layout="carousel">
					<LandingHeader>
						<LandingHeader.Title>Teams that sleep through the night</LandingHeader.Title>
					</LandingHeader>
					<TestimonialBand.Quote variant="featured">
						<TestimonialBand.Logo>
							<Wordmark name="Northwind" glyph="ring" width={123} />
						</TestimonialBand.Logo>
						<TestimonialBand.Text>
							Alert noise fell <strong>by 83% in the first month</strong>, and nobody has been paged
							for a false positive since.
						</TestimonialBand.Text>
						<TestimonialBand.Caption>
							<TestimonialBand.Avatar>AR</TestimonialBand.Avatar>
							<TestimonialBand.Name>Ana Ruiz</TestimonialBand.Name>
							<TestimonialBand.JobTitle>VP Engineering, Northwind</TestimonialBand.JobTitle>
						</TestimonialBand.Caption>
						<TestimonialBand.Link href="/customers/northwind">Read the story</TestimonialBand.Link>
					</TestimonialBand.Quote>
					<TestimonialBand.Quotes>
						{SHORT_QUOTES.map((quote) => (
							<TestimonialBand.Quote key={quote.name}>
								<TestimonialBand.Text>{quote.quote}</TestimonialBand.Text>
								<TestimonialBand.Caption>
									<TestimonialBand.Avatar>{quote.initials}</TestimonialBand.Avatar>
									<TestimonialBand.Name>{quote.name}</TestimonialBand.Name>
									<TestimonialBand.JobTitle>{quote.jobTitle}</TestimonialBand.JobTitle>
								</TestimonialBand.Caption>
								<TestimonialBand.Link href="/customers">Read the story</TestimonialBand.Link>
							</TestimonialBand.Quote>
						))}
					</TestimonialBand.Quotes>
				</TestimonialBand>
			</HeadingScope>
		</StoryPage>
	),
} satisfies Stories;
