/**
 * Live preview for `TestimonialBand`: six quotes of varied length from uptime customers,
 * packed into masonry columns with initials avatars. A band is a page-width surface, so it
 * meets the frame's edges.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RemixNode } from "remix/component";

import { HeadingScope } from "@sdxc/ui";
import { LandingHeader, TestimonialBand } from "@sdxc/ui/landing";

/** The source the page shows, matching the markup below. */
const CODE = `<TestimonialBand>
	<LandingHeader>
		<LandingHeader.Eyebrow>Testimonials</LandingHeader.Eyebrow>
		<LandingHeader.Title>On-call teams sleep better</LandingHeader.Title>
		<LandingHeader.Description>
			Thousands of teams watch their endpoints with us. Here is what a few of them say.
		</LandingHeader.Description>
	</LandingHeader>
	<TestimonialBand.Quotes>
		<TestimonialBand.Quote>
			<TestimonialBand.Text>
				We used to learn about outages from support tickets. Now the Slack alert lands <strong>before the first customer notices</strong>, and the status page updates itself.
			</TestimonialBand.Text>
			<TestimonialBand.Caption>
				<TestimonialBand.Avatar>PN</TestimonialBand.Avatar>
				<TestimonialBand.Name>Priya Natarajan</TestimonialBand.Name>
				<TestimonialBand.JobTitle>Staff SRE, Ledgerline</TestimonialBand.JobTitle>
			</TestimonialBand.Caption>
		</TestimonialBand.Quote>
		<TestimonialBand.Quote>
			<TestimonialBand.Text>
				Setup took five minutes. I pasted our health check URLs and was done.
			</TestimonialBand.Text>
			<TestimonialBand.Caption>
				<TestimonialBand.Avatar>MW</TestimonialBand.Avatar>
				<TestimonialBand.Name>Marcus Webb</TestimonialBand.Name>
				<TestimonialBand.JobTitle>CTO, Fernwood</TestimonialBand.JobTitle>
			</TestimonialBand.Caption>
		</TestimonialBand.Quote>
		…
	</TestimonialBand.Quotes>
</TestimonialBand>`;

/** One quote as its speaker, their role, their initials and what they said. */
interface Quote {
	name: string;
	jobTitle: string;
	initials: string;
	quote: RemixNode;
}

/** The six quotes, in reading order. */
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

/** What the preview registry reads: the source to show, and the markup to draw. */
export default {
	code: CODE,
	viewports: true,
	render: () => (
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
	),
};
