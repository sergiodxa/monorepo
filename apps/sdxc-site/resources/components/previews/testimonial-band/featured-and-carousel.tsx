/**
 * Live example for a `TestimonialBand` that leads with one featured quote carrying a hard
 * number, then runs the other quotes in a snapping carousel, each linking its story.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { LandingHeader, TestimonialBand } from "@sdxc/ui/landing";

import { Wordmark } from "~/resources/components/demo-media";

/** The carousel's quotes, as speaker, role, initials and quote. */
const QUOTES = [
	[
		"Ben Okafor",
		"SRE, Voltage",
		"BO",
		"Two regions have to agree before anyone is paged. That alone fixed our nights.",
	],
	[
		"Cai Lindqvist",
		"CTO, Layerline",
		"CL",
		"The status page loads while our app is down, which is the whole point.",
	],
	[
		"Dee Marsh",
		"Support lead, Fernway",
		"DM",
		"Support reads incidents without touching the alerting.",
	],
	[
		"Eli Park",
		"Platform, Quadrant",
		"EP",
		"Cron heartbeats caught a backup job that had been silent for a week.",
	],
] as const;

/** The source the page shows, matching the markup below. */
const CODE = `<TestimonialBand layout="carousel">
	<LandingHeader>
		<LandingHeader.Title>Teams that sleep through the night</LandingHeader.Title>
	</LandingHeader>
	<TestimonialBand.Quote variant="featured">
		<TestimonialBand.Logo>
			<img src={northwind} alt="Northwind" />
		</TestimonialBand.Logo>
		<TestimonialBand.Text>
			Alert noise fell <strong>by 83% in the first month</strong>, and nobody has been paged for a false positive since.
		</TestimonialBand.Text>
		<TestimonialBand.Caption>
			<TestimonialBand.Avatar>AR</TestimonialBand.Avatar>
			<TestimonialBand.Name>Ana Ruiz</TestimonialBand.Name>
			<TestimonialBand.JobTitle>VP Engineering, Northwind</TestimonialBand.JobTitle>
		</TestimonialBand.Caption>
		<TestimonialBand.Link href="/customers/northwind">Read the story</TestimonialBand.Link>
	</TestimonialBand.Quote>
	<TestimonialBand.Quotes>
		<TestimonialBand.Quote>…</TestimonialBand.Quote>
		…
	</TestimonialBand.Quotes>
</TestimonialBand>`;

/** What the preview registry reads: the title, the source to show, and the band to draw. */
export default {
	title: "Featured quote and carousel",
	code: CODE,
	flush: true,
	viewports: true,
	render: () => (
		<TestimonialBand layout="carousel">
			<LandingHeader>
				<LandingHeader.Title>Teams that sleep through the night</LandingHeader.Title>
			</LandingHeader>
			<TestimonialBand.Quote variant="featured">
				<TestimonialBand.Logo>
					<Wordmark name="Northwind" glyph="ring" />
				</TestimonialBand.Logo>
				<TestimonialBand.Text>
					Alert noise fell <strong>by 83% in the first month</strong>, and nobody has been paged for
					a false positive since.
				</TestimonialBand.Text>
				<TestimonialBand.Caption>
					<TestimonialBand.Avatar>AR</TestimonialBand.Avatar>
					<TestimonialBand.Name>Ana Ruiz</TestimonialBand.Name>
					<TestimonialBand.JobTitle>VP Engineering, Northwind</TestimonialBand.JobTitle>
				</TestimonialBand.Caption>
				<TestimonialBand.Link href="#northwind">Read the story</TestimonialBand.Link>
			</TestimonialBand.Quote>
			<TestimonialBand.Quotes>
				{QUOTES.map(([name, jobTitle, initials, quote]) => (
					<TestimonialBand.Quote key={name}>
						<TestimonialBand.Text>{quote}</TestimonialBand.Text>
						<TestimonialBand.Caption>
							<TestimonialBand.Avatar>{initials}</TestimonialBand.Avatar>
							<TestimonialBand.Name>{name}</TestimonialBand.Name>
							<TestimonialBand.JobTitle>{jobTitle}</TestimonialBand.JobTitle>
						</TestimonialBand.Caption>
						<TestimonialBand.Link href="#story">Read the story</TestimonialBand.Link>
					</TestimonialBand.Quote>
				))}
			</TestimonialBand.Quotes>
		</TestimonialBand>
	),
};
