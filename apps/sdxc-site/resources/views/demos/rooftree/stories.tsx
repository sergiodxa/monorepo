/**
 * What households say about Rooftree, right after the tour, so the claims it made are repeated by
 * people who live with the app.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { raw } from "@sdxc/u/general";
import { LandingHeader, TestimonialBand } from "@sdxc/ui/landing";

import { renderNearView } from "~/resources/views/demos/near-view";

/** What households say: the first leads large, the rest fill the carousel in order. */
const STORIES = [
	{
		name: "Priya Raman",
		jobTitle: "Parent of three, Leeds",
		avatar: "PR",
		hue: 38,
		quote: (
			<>
				We used to send <strong>forty messages a week</strong> about milk. Now we send none, and
				nobody buys a second bag.
			</>
		),
	},
	{
		name: "Tomás Herrera",
		jobTitle: "Shares a flat with four",
		avatar: "TH",
		hue: 235,
		quote: (
			<>
				The rota ended the bathroom argument. It just says whose week it is and{" "}
				<strong>everyone accepts the app</strong>.
			</>
		),
	},
	{
		name: "Hannah Brooks",
		jobTitle: "Cares for her father",
		avatar: "HB",
		hue: 160,
		quote: (
			<>
				My brother lives two hours away and still sees the pharmacy list.{" "}
				<strong>We finally split the load</strong> without keeping score.
			</>
		),
	},
	{
		name: "Kofi Mensah",
		jobTitle: "Android in an iPhone family",
		avatar: "KM",
		hue: 92,
		quote: (
			<>
				Every shared-list app I tried left me out. This one works the same on my phone as on theirs.
			</>
		),
	},
	{
		name: "Elif Demir",
		jobTitle: "Plans dinners for six",
		avatar: "ED",
		hue: 0,
		quote: (
			<>
				I plan Sunday night, tap once, and the list is done.{" "}
				<strong>That tap saves me an hour</strong> every week.
			</>
		),
	},
	{
		name: "Sam Whitaker",
		jobTitle: "Dad and occasional cook",
		avatar: "SW",
		hue: 292,
		quote: <>The evening summary is the only notification I haven't turned off.</>,
	},
] as const;

/**
 * A speaker's initials on a pastel disc in their own hue, filling the band's avatar circle,
 * with deep ink of the same hue so the letters clear 6:1.
 *
 * @param handle Runtime handle carrying the initials and hue.
 * @returns The render function producing the disc.
 */
function StoryAvatar(handle: Handle<{ initials: string; hue: number }>) {
	return () => (
		<span
			mix={[
				raw({
					display: "grid",
					placeItems: "center",
					inlineSize: "100%",
					blockSize: "100%",
					fontWeight: "700",
					color: `oklch(0.33 0.1 ${handle.props.hue})`,
					backgroundColor: `oklch(0.87 0.085 ${handle.props.hue})`,
				}),
			]}
		>
			{handle.props.initials}
		</span>
	);
}

/**
 * The testimonials band: the strongest story set large on the inverted card, then the
 * other five in a row that scrolls and snaps sideways, the way a store's reviews read;
 * the row's cards take a lift shallow enough that the scrolling track never clips it.
 *
 * @returns The render function producing the band.
 */
export function Stories() {
	let [lead, ...rest] = STORIES;
	return () => (
		<TestimonialBand id="stories" mix={[renderNearView(670)]} tone="tinted" layout="carousel">
			<LandingHeader>
				<LandingHeader.Eyebrow>Households</LandingHeader.Eyebrow>
				<LandingHeader.Title>Fewer messages about milk</LandingHeader.Title>
				<LandingHeader.Description>
					What people told us after their first month of sharing one list.
				</LandingHeader.Description>
			</LandingHeader>
			<TestimonialBand.Quote variant="featured">
				<TestimonialBand.Text>{lead.quote}</TestimonialBand.Text>
				<TestimonialBand.Caption>
					<TestimonialBand.Avatar>
						<StoryAvatar initials={lead.avatar} hue={lead.hue} />
					</TestimonialBand.Avatar>
					<TestimonialBand.Name>{lead.name}</TestimonialBand.Name>
					<TestimonialBand.JobTitle>{lead.jobTitle}</TestimonialBand.JobTitle>
				</TestimonialBand.Caption>
			</TestimonialBand.Quote>
			<TestimonialBand.Quotes
				aria-label="More household stories"
				mix={[
					raw({
						"--ui-shadow-surface":
							"0 0 0 1px oklch(0.3 0.1 290 / 0.06), 0 1px 2px oklch(0.3 0.1 290 / 0.08)",
					}),
				]}
			>
				{rest.map((story) => (
					<TestimonialBand.Quote key={story.name}>
						<TestimonialBand.Text>{story.quote}</TestimonialBand.Text>
						<TestimonialBand.Caption>
							<TestimonialBand.Avatar>
								<StoryAvatar initials={story.avatar} hue={story.hue} />
							</TestimonialBand.Avatar>
							<TestimonialBand.Name>{story.name}</TestimonialBand.Name>
							<TestimonialBand.JobTitle>{story.jobTitle}</TestimonialBand.JobTitle>
						</TestimonialBand.Caption>
					</TestimonialBand.Quote>
				))}
			</TestimonialBand.Quotes>
		</TestimonialBand>
	);
}
