/**
 * What Keel's customers say, one story in full and the rest as short quotes, before the page asks
 * for a decision.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { LandingHeader, TestimonialBand } from "@sdxc/ui/landing";

import { CustomerMark } from "~/resources/views/demos/keel/marks";
import { renderNearView } from "~/resources/views/demos/near-view";

/** The four testimonials under the featured one, two by two: name, job title, initials and quote. */
const QUOTES = [
	{
		name: "Tomás Ibarra",
		jobTitle: "Staff Engineer, Parcelbase",
		initials: "TI",
		quote: (
			<>
				Our homegrown billing service was three cron jobs and a prayer. We replaced it with one
				event call per request and <strong>deleted 14,000 lines</strong>.
			</>
		),
	},
	{
		name: "Hannah Lindqvist",
		jobTitle: "VP Revenue, Sundial",
		initials: "HL",
		quote: (
			<>
				Moving from seats to usage pricing used to be a quarter-long project. We ran both models
				side by side for a month and <strong>switched with a toggle</strong>.
			</>
		),
	},
	{
		name: "Kenji Watanabe",
		jobTitle: "CTO, Hatchway",
		initials: "KW",
		quote: (
			<>
				The sandbox replays real traffic against a draft plan. We priced our new tier off{" "}
				<strong>actual data</strong>, not a spreadsheet guess.
			</>
		),
	},
	{
		name: "Priya Raman",
		jobTitle: "Billing Operations, Tessera",
		initials: "PR",
		quote: (
			<>
				Recovery emails go out on each customer's payday. Failed payments dropped by a third, and{" "}
				<strong>nobody on my team chases cards</strong> anymore.
			</>
		),
	},
] as const;

/**
 * The customers band: one featured story with its mark and a link, then four short
 * quotes in two columns, so every row is full at every width.
 *
 * @returns The render function producing the band.
 */
export function TestimonialSection() {
	return () => (
		<TestimonialBand id="customers" mix={[renderNearView(990, 1545)]} tone="tinted" columns={2}>
			<LandingHeader>
				<LandingHeader.Eyebrow>05 / Customers</LandingHeader.Eyebrow>
				<LandingHeader.Title>Finance and engineering agree</LandingHeader.Title>
				<LandingHeader.Description>
					Teams that bill for usage moved off homegrown billing, and nobody asked to go back.
				</LandingHeader.Description>
			</LandingHeader>
			<TestimonialBand.Quote variant="featured">
				<TestimonialBand.Logo>
					<CustomerMark name="Orbitkit" glyph="orbit" />
				</TestimonialBand.Logo>
				<TestimonialBand.Text>
					We closed October in two days instead of nine. Every invoice line links back to the
					requests behind it, so <strong>audit questions take minutes</strong> now.
				</TestimonialBand.Text>
				<TestimonialBand.Caption>
					<TestimonialBand.Avatar>AO</TestimonialBand.Avatar>
					<TestimonialBand.Name>Amara Okafor</TestimonialBand.Name>
					<TestimonialBand.JobTitle>Head of Finance, Orbitkit</TestimonialBand.JobTitle>
				</TestimonialBand.Caption>
				<TestimonialBand.Link href="#customers">Read the Orbitkit story</TestimonialBand.Link>
			</TestimonialBand.Quote>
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
	);
}
