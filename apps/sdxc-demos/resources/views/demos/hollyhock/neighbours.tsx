/**
 * Notes from the people who live around the bakery, the band where Hollyhock's page lets others
 * speak for it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { LandingHeader, TestimonialBand } from "@sdxc/ui/landing";

import { renderNearView } from "~/resources/views/demos/near-view";

/** What neighbours say: the first leads large, the rest fill the row in order. */
const NOTES = [
	{
		name: "Dolores Okafor",
		where: "Two doors down, since 2009",
		initials: "DO",
		hue: 30,
		quote: (
			<>
				I set my alarm by the smell. When Rosa's first loaves come out at seven, the whole street
				knows it, and <strong>I'm always third in the queue</strong>.
			</>
		),
	},
	{
		name: "Ben Whitlock",
		where: "Comes in on his wheelchair most mornings",
		initials: "BW",
		hue: 210,
		quote: (
			<>
				The front door opens on its own and there's a table I fit under.{" "}
				<strong>Small things, but nobody else on Alder has them.</strong>
			</>
		),
	},
	{
		name: "Priya and Sam",
		where: "Ordered their wedding cake here",
		initials: "PS",
		hue: 340,
		quote: <>Three tiers of lemon and raspberry. Guests still ask where it came from.</>,
	},
	{
		name: "Mr. Alvarez",
		where: "Retired teacher, Pine Street",
		initials: "MA",
		hue: 140,
		quote: (
			<>
				I order a rye for Saturday every Thursday. <strong>It has never once sold out on me</strong>
				.
			</>
		),
	},
	{
		name: "Hana Kim",
		where: "Runs the bookshop on 3rd",
		initials: "HK",
		hue: 260,
		quote: <>The cardamom buns are the reason my Tuesday shift starts happy.</>,
	},
	{
		name: "The Garcia family",
		where: "Sunday regulars with a dog called Biscuit",
		initials: "GF",
		hue: 70,
		quote: <>Biscuit gets a water bowl and a scratch behind the ears. We get morning buns.</>,
	},
] as const;

/**
 * A neighbour's initials on a pastel disc in their own hue, with deep ink of the same hue so
 * the letters stay legible.
 *
 * @param handle Runtime handle carrying the initials and hue.
 * @returns The render function producing the disc.
 */
function NeighbourAvatar(handle: Handle<{ initials: string; hue: number }>) {
	return () => (
		<span
			mix={[
				raw({
					display: "grid",
					placeItems: "center",
					inlineSize: "100%",
					blockSize: "100%",
					fontWeight: "800",
					color: `oklch(0.33 0.09 ${handle.props.hue})`,
					backgroundColor: `oklch(0.88 0.07 ${handle.props.hue})`,
				}),
			]}
		>
			{handle.props.initials}
		</span>
	);
}

/**
 * The neighbours band: the warmest note set large, then five more in a row that scrolls
 * sideways.
 *
 * @returns The render function producing the band.
 */
export function Neighbours() {
	let [lead, ...rest] = NOTES;
	return () => (
		<TestimonialBand id="neighbours" mix={[renderNearView(674, 785)]} layout="carousel">
			<LandingHeader>
				<LandingHeader.Eyebrow>From the neighbourhood</LandingHeader.Eyebrow>
				<LandingHeader.Title>What the street says about us</LandingHeader.Title>
				<LandingHeader.Description>
					Notes left on the board by the till, copied out with permission.
				</LandingHeader.Description>
			</LandingHeader>
			<TestimonialBand.Quote variant="featured">
				<TestimonialBand.Text>{lead.quote}</TestimonialBand.Text>
				<TestimonialBand.Caption>
					<TestimonialBand.Avatar>
						<NeighbourAvatar initials={lead.initials} hue={lead.hue} />
					</TestimonialBand.Avatar>
					<TestimonialBand.Name>{lead.name}</TestimonialBand.Name>
					<TestimonialBand.JobTitle>{lead.where}</TestimonialBand.JobTitle>
				</TestimonialBand.Caption>
			</TestimonialBand.Quote>
			<TestimonialBand.Quotes aria-label="More notes from neighbours">
				{rest.map((note) => (
					<TestimonialBand.Quote key={note.name}>
						<TestimonialBand.Text>{note.quote}</TestimonialBand.Text>
						<TestimonialBand.Caption>
							<TestimonialBand.Avatar>
								<NeighbourAvatar initials={note.initials} hue={note.hue} />
							</TestimonialBand.Avatar>
							<TestimonialBand.Name>{note.name}</TestimonialBand.Name>
							<TestimonialBand.JobTitle>{note.where}</TestimonialBand.JobTitle>
						</TestimonialBand.Caption>
					</TestimonialBand.Quote>
				))}
			</TestimonialBand.Quotes>
		</TestimonialBand>
	);
}
